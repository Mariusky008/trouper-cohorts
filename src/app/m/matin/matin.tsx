"use client";

/**
 * 🌅 LA SURPRISE DU MATIN, À L'ÉCRAN (`docs/univers/album.md` § 31, maquette https://claude.ai/artifact/7h6mz5PdU48CEH8cADPKuv) : à sa
 * première ouverture du jour, plein écran, avant tout le reste ; il la passe quand il veut. Il l'envoie à un ami avec un mot ou sa vraie
 * voix ; sinon elle l'attend jusqu'au soir en haut de « Messages ». L'effet : `moteur.ts` et les six à côté.
 */
import { Gochi_Hand } from "next/font/google";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Matin as MatinEnvoye, MatinPublic } from "@/lib/direct/mini-matin";
import { jourParis } from "@/lib/jour-paris";
import { Trace, garderIci, lireIci } from "../ecrans";
import { Tete } from "../messagerie";
import type { Partie } from "./moteur";
import type { Chez, Immeuble } from "./outils";
import { Sons } from "./sons";
import { UN_MOT_MS } from "./temps";

const main = Gochi_Hand({ subsets: ["latin"], weight: "400", variable: "--pm-main", display: "swap" });
/** Le dernier jour où ce téléphone l'a jouée. */
export const MATIN_VU = "clikme-matin-vu";
export const vuAujourdhui = () => lireIci(MATIN_VU) === jourParis();
export const garderVu = () => garderIci(MATIN_VU, jourParis());
const calme = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let webgl: boolean | null = null;
/** Ce téléphone sait-il la jouer ? */
export const saitJouer = (): boolean => {
  if (webgl === null) {
    const g = document.createElement("canvas").getContext("webgl2");
    webgl = Boolean(g);
    g?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return webgl;
};
/** Elle s'ouvre toute seule, une fois par jour ; jamais chez qui a demandé moins de mouvement (sa ligne l'attend). */
export const doitSeJouer = () => !vuAujourdhui() && !calme() && saitJouer();

type Message = { mots?: string; voix?: string };
export type Bouton = { nom: string; cle: string; faire: () => void };
/** (au-delà, on n'attend plus : on passe à la suite) */
const CHARGE_MAX_MS = 15_000;

/** Elle se joue. `boutons` : quand elle a tout montré (le premier en rose). */
export function Matin({ matin, msg, chezQui, prise, assis, salut, fermer, boutons, children }: { matin: MatinPublic; /** 🏢 à qui est la fenêtre du dessus */ chezQui?: Chez; /** 🏢 il peut lui parler dès qu'elle se joue */ prise?: (p: Partial<Immeuble>) => void; /** celle d'un ami : ce qu'il dit */ msg?: Message; /** son Mini-moi à lui, sur sa page « Messages » (sinon le premier qui joue) */ assis?: string; /** pendant qu'elle arrive */ salut: string; fermer: () => void; boutons: Bouton[]; /** ce qui s'ouvre par-dessus, à la fin */ children?: ReactNode }) {
  const boite = useRef<HTMLDivElement | null>(null);
  const toile = useRef<HTMLDivElement | null>(null);
  const blanc = useRef<HTMLDivElement | null>(null);
  const partie = useRef<Partie | null>(null);
  const [etat, setEtat] = useState<"arrive" | "joue" | "fini">("arrive");
  const [bulle, setBulle] = useState<{ mots: string; bas: boolean; la: boolean; y?: number }>({ mots: "", bas: false, la: false });
  /** un mot à la fois, en grand (`n` : combien sont passés) */
  const [grand, setGrand] = useState<{ mots: string[]; n: number } | null>(null);
  const [muet, setMuet] = useState(false);
  // (les adresses signées changent d'un appel à l'autre : elle ne recommence pas)
  const [fixe] = useState({ matin, msg, chezQui, prise, assis: assis ?? matin.acteurs[0].image });
  const sortir = useRef(fermer);
  useEffect(() => {
    sortir.current = fermer;
  }, [fermer]);
  useEffect(() => {
    const touche = (e: KeyboardEvent) => e.key === "Escape" && sortir.current();
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, []);
  useEffect(() => {
    let parti = false;
    const chez = boite.current!;
    const canvas = document.createElement("canvas");
    // (une toile neuve à chaque fois : une fois rendue au téléphone, elle ne resservirait pas)
    toile.current!.append(canvas);
    const trop = window.setTimeout(() => !partie.current && sortir.current(), CHARGE_MAX_MS);
    const style = getComputedStyle(chez);
    const lettre = (v: string) => style.getPropertyValue(v) || "sans-serif";
    const m = fixe.msg;
    void import("./moteur")
      .then(({ jouer }) =>
        parti
          ? null
          : jouer({
              canvas,
              chez,
              matin: fixe.matin,
              msg: m ?? null,
              chezQui: fixe.chezQui,
              assis: fixe.assis,
              lettres: { bd: lettre("--pm-bd"), texte: lettre("--pm-texte"), titre: lettre("--pm-titre"), main: lettre("--pm-main") },
              calme: calme(),
              eclair: (v) => blanc.current && (blanc.current.style.opacity = String(v)),
              // (appelée à chaque image : rien ne change, rien ne se redessine)
              bulle: (mots, bas = false, y) => setBulle((x) => (mots ? (x.la && x.mots === mots && x.bas === bas ? x : { mots, bas, y, la: true }) : x.la ? { ...x, la: false } : x)),
              grand: (mots) => setGrand({ mots: mots.split(/\s+/), n: 0 }),
              fini: () => setEtat("fini"),
            }),
      )
      .then((p) => {
        if (!p) return;
        if (parti) return p.arreter();
        partie.current = p;
        fixe.prise?.(p.immeuble);
        setEtat("joue");
      })
      .catch((e) => {
        console.warn("[matin] ne se joue pas ici", e);
        if (!parti) sortir.current();
      });
    return () => {
      parti = true;
      window.clearTimeout(trop);
      partie.current?.arreter();
      partie.current = null;
      canvas.remove();
    };
  }, [fixe]);
  // (🏢 il tape son mot : la surprise se serre au-dessus du clavier, sinon l'iPhone la pousse hors de l'écran)
  useEffect(() => {
    const v = window.visualViewport;
    if (!v || !fixe.prise) return;
    const serrer = () => {
      const s = boite.current?.style;
      if (!s) return;
      const clavier = v.scale === 1 && window.innerHeight - v.height > 120;
      s.height = clavier ? `${v.height}px` : "";
      s.top = clavier ? `${v.offsetTop}px` : "";
    };
    v.addEventListener("resize", serrer);
    v.addEventListener("scroll", serrer);
    return () => {
      v.removeEventListener("resize", serrer);
      v.removeEventListener("scroll", serrer);
    };
  }, [fixe]);
  const mot = grand && grand.n < grand.mots.length ? grand.mots[grand.n] : null;
  useEffect(() => {
    if (!mot) return;
    const t = window.setTimeout(() => setGrand((x) => x && { ...x, n: x.n + 1 }), UN_MOT_MS);
    return () => window.clearTimeout(t);
  }, [mot, grand?.n]);
  const bas = useRef(false);
  return (
    <div className={`pm-dessus pm-mt ${main.variable}`} role="dialog" aria-modal="true" aria-label="La surprise du jour" data-matin={matin.matin} data-etat={etat} data-qui={matin.acteurs.map((a) => a.role + (a.clip ? "+" : "")).join(" ")}>
      <StylesDuMatin />
      <div className="ecran" ref={boite}>
        <div
          className="toile"
          ref={toile}
          onPointerDown={(e) => {
            Sons.ouvrir();
            bas.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            partie.current?.touche(e.nativeEvent);
          }}
          onPointerMove={(e) => bas.current && partie.current?.bouge(e.nativeEvent)}
          onPointerUp={() => {
            bas.current = false;
            partie.current?.lache();
          }}
          onPointerCancel={() => {
            bas.current = false;
            partie.current?.lache();
          }}
        />
        <div className="blanc" ref={blanc} />
        {etat === "arrive" ? (
          <p className="salut" role="status">
            {salut}
          </p>
        ) : null}
        <p className={`dit${bulle.la ? " la" : ""}${bulle.bas ? " bas" : ""}`} style={bulle.y === undefined ? undefined : { top: "auto", bottom: `${bulle.y * 100}%` }} data-dit>
          {bulle.mots}
        </p>
        {grand ? (
          <p className="grand" key={grand.n} data-seul={mot ? "" : undefined}>
            {mot ?? grand.mots.join(" ")}
          </p>
        ) : null}
        <button
          type="button"
          className="son"
          onClick={() => {
            Sons.ouvrir();
            Sons.couper(!muet);
            setMuet(!muet);
          }}
          aria-label={muet ? "Remettre le son" : "Couper le son"}
          aria-pressed={muet}
        >
          <Trace t="parle" />
          {muet ? <i /> : null}
        </button>
        <button type="button" className="passer" onClick={fermer} aria-label="Passer" data-passer-matin>
          <Trace t="croix" />
        </button>
        {etat === "fini" ? (
          (children ?? (
            <div className="fin">
              {boutons.map((b, i) => (
                <button key={b.cle} type="button" className={i ? "pm-btn b" : "pm-btn"} onClick={b.faire} data-matin-bouton={b.cle}>
                  {b.nom}
                </button>
              ))}
            </div>
          ))
        ) : null}
      </div>
    </div>
  );
}

/** Celle du jour, avec les siens. `amis` : à qui l'envoyer ; `nouvelAmi` : par un lien. */
export function MonMatin<A extends { id: string; prenom: string; image?: string }>({ matin, assis, prenom, amis, envoyer, nouvelAmi, fermer }: { matin: MatinPublic; assis: string; prenom: string; amis: A[]; envoyer: (a: A, m: MatinEnvoye) => void; nouvelAmi?: (m: MatinEnvoye) => void; fermer: () => void }) {
  const [qui, setQui] = useState(false);
  const elle = { matin: matin.matin, roles: matin.acteurs.map((a) => a.role) };
  const envoie = () => (amis.length ? setQui(true) : nouvelAmi?.(elle));
  return (
    <Matin matin={matin} assis={assis} salut={`Salut ${prenom}\u00a0!`} fermer={fermer} boutons={[...(amis.length || nouvelAmi ? [{ nom: "L’envoyer à un ami", cle: "envoyer", faire: envoie }] : []), { nom: "Continuer", cle: "continuer", faire: fermer }]}>
      {qui ? (
        <div className="a-qui pm-verre">
          <h2>À qui&nbsp;?</h2>
          <div>
            {amis.map((a) => (
              <button key={a.id} type="button" onClick={() => envoyer(a, elle)} data-matin-a={a.id}>
                <Tete image={a.image} taille={56} />
                <span>{a.prenom}</span>
              </button>
            ))}
            {nouvelAmi ? (
              <button type="button" onClick={() => nouvelAmi(elle)} data-matin-a="nouveau">
                <span className="pm-rond vide" style={{ width: 56, height: 56 }}>
                  <Trace t="plus" />
                </span>
                Un autre
              </button>
            ) : null}
          </div>
        </div>
      ) : undefined}
    </Matin>
  );
}

/** (tout en haut de « Messages », jusqu'au soir) */
export function LigneDuMatin({ matin, ouvrir }: { matin: MatinPublic; ouvrir: () => void }) {
  return (
    <button
      type="button"
      className="pm-mt-ligne"
      onClick={() => {
        Sons.ouvrir();
        ouvrir();
      }}
      data-ligne-matin
    >
      <StylesDuMatin />
      <Tete image={matin.acteurs[0].image} />
      <span className="mots">
        <b>La surprise du jour</b>
        <small>{vuAujourdhui() ? "Revois-la, envoie-la" : "Elle t’attend"}</small>
      </span>
      <span className="quand">{vuAujourdhui() ? null : <i aria-label="Nouveau" role="img" />}</span>
    </button>
  );
}
/** Dans la conversation : un toucher, et elle se joue. */
export function CarteMatin({ m, mot, voix, moi, voir }: { m: MatinPublic; mot?: string; voix?: boolean; moi: boolean; voir: () => void }) {
  return (
    <button
      type="button"
      className={moi ? "pm-mot pm-mt-carte moi" : "pm-mot pm-mt-carte"}
      onClick={() => {
        Sons.ouvrir();
        voir();
      }}
      aria-label={moi ? "Revoir ta surprise" : "Ouvrir la surprise"}
      data-piece="matin"
    >
      <StylesDuMatin />
      <span className={`image ${m.matin}`}>
        {m.acteurs.map((a, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={a.image} alt="" />
        ))}
      </span>
      {moi && mot ? <span className="mot">{mot}</span> : null}
      <b>
        <Trace t={voix ? "micro" : "lire"} taille={18} />
        {moi ? "Ta surprise" : "Une surprise pour toi"}
      </b>
    </button>
  );
}
/** Au-dessus du champ : elle attend son mot. */
export function MatinJoint({ image, oter }: { image: string; oter: () => void }) {
  return (
    <div className="pm-mt-joint pm-verre" data-matin-joint>
      <StylesDuMatin />
      <Tete image={image} taille={46} />
      <span>
        <b>La surprise du jour</b>
        Ton Mini-moi la donne avec ton mot
      </span>
      <button type="button" onClick={oter} aria-label="Enlever la surprise" data-oter-matin>
        <Trace t="croix" />
      </button>
    </div>
  );
}

export const StylesDuMatin = () => (
  <style>{`
.pm-dessus.pm-mt{background:#0b0714;z-index:30;touch-action:none;user-select:none;-webkit-user-select:none}
.pm-mt .ecran{position:relative;width:100%;height:100%;max-width:560px;margin:0 auto;overflow:hidden}
.pm-mt .toile,.pm-mt canvas,.pm-mt .blanc{position:absolute;inset:0;width:100%;height:100%;display:block}
.pm-mt .blanc{background:#fff;opacity:0;pointer-events:none;z-index:4}
.pm-mt .salut{position:absolute;inset:0;margin:0;display:grid;place-items:center;font:400 46px/1.1 var(--pm-bd),sans-serif;letter-spacing:.03em;animation:pm-attend 1.2s ease-in-out infinite alternate;pointer-events:none}
.pm-mt .dit{z-index:3;pointer-events:none;position:absolute;left:50%;top:calc(68px + env(safe-area-inset-top));translate:-50% 0;margin:0;font:400 30px/1.05 var(--pm-bd),sans-serif;letter-spacing:.03em;background:#ffe27a;color:#17131f;border:3px solid #17131f;border-radius:18px;padding:9px 18px 7px;width:max-content;max-width:76%;text-align:center;text-wrap:balance;opacity:0;transform:scale(.2);transition:.28s cubic-bezier(.2,1.7,.4,1)}
.pm-mt .dit[style]{font-size:25px;max-width:88%;padding:9px 15px 7px}
.pm-mt .dit.la{opacity:1;transform:none}
.pm-mt .dit:after{content:"";position:absolute;left:46%;bottom:-13px;border:solid transparent;border-width:13px 9px 0;border-top-color:#17131f}
.pm-mt .dit.bas{top:64%}
.pm-mt .dit.bas:after{bottom:auto;top:-13px;border-width:0 9px 13px;border-top-color:transparent;border-bottom-color:#17131f}
.pm-mt .grand{z-index:3;pointer-events:none;position:absolute;left:5%;right:5%;top:15%;margin:0;text-align:center;text-wrap:balance;font:400 clamp(38px,12vw,54px)/1 var(--pm-bd),sans-serif;color:#fff;text-shadow:0 4px 0 #17131f,0 0 34px #000a}
.pm-mt .grand[data-seul]{font-size:clamp(56px,19vw,84px);animation:pm-mt-mot .62s cubic-bezier(.2,.9,.3,1) both}
@keyframes pm-mt-mot{0%{opacity:0;transform:scale(.1)}35%,70%{opacity:1;transform:none}100%{opacity:0;transform:scale(2.6)}}
@keyframes pm-mt-monte{from{opacity:0;transform:translateY(20px)}}
.pm-mt .son,.pm-mt .passer{position:absolute;z-index:6;top:calc(12px + env(safe-area-inset-top));width:46px;height:46px;border:0;border-radius:50%;background:#160d1f8c;color:#fff;cursor:pointer;display:grid;place-items:center}
.pm-mt .son{left:12px}.pm-mt .passer{right:12px}
.pm-mt .son i{position:absolute;width:30px;height:3px;border-radius:2px;background:#fff;transform:rotate(45deg)}
.pm-mt .fin{z-index:5;position:absolute;left:16px;right:16px;bottom:calc(20px + env(safe-area-inset-bottom));display:flex;gap:10px;animation:pm-mt-monte .5s both}
.pm-mt .fin .pm-btn{flex:1.6;padding:12px 10px;font-size:17px}.pm-mt .fin .pm-btn.b{flex:1;min-height:56px}
.pm-mt .a-qui{z-index:5;position:absolute;left:12px;right:12px;bottom:calc(16px + env(safe-area-inset-bottom));border-radius:26px;padding:16px;animation:pm-mt-monte .35s both}
.pm-mt .a-qui>div{display:flex;gap:14px;overflow-x:auto;margin-top:12px;touch-action:pan-x}
.pm-mt .a-qui button{flex:none;width:72px;border:0;background:none;color:#fff;cursor:pointer;font:700 14px/1.2 var(--pm-texte),sans-serif;display:flex;flex-direction:column;align-items:center;gap:6px}
.pm-mt .a-qui span:last-child{max-width:72px;overflow:hidden;text-overflow:ellipsis}
.pm-mt .a-qui>div:first-child{margin-top:0}
.pm-mt-immeuble{z-index:5;position:absolute;left:0;right:0;bottom:0;padding:46px 16px calc(18px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:12px;background:linear-gradient(#08071000,#080710d9 38%);animation:pm-mt-monte .45s both}
.pm-mt-immeuble p{margin:0;font:700 15px/1.3 var(--pm-texte),sans-serif;color:#ffd9e6}
.pm-mt-immeuble .idees{display:flex;gap:8px;overflow-x:auto;margin:0 -16px;padding:0 16px;touch-action:pan-x;scrollbar-width:none}.pm-mt-immeuble .idees::-webkit-scrollbar{display:none}.pm-mt-immeuble .idees button{flex:none;white-space:nowrap}
.pm-mt-immeuble .ligne{display:flex;gap:10px;align-items:center}.pm-mt-immeuble input{flex:1;min-width:0;height:56px;border-radius:28px;padding:0 20px;color:#fff;font:700 17px var(--pm-texte),sans-serif;user-select:text;-webkit-user-select:text}.pm-mt-immeuble input::placeholder{color:#ffffffc8;opacity:1}
.pm-mt-immeuble .pm-btn{flex:none;width:auto;padding:0 24px;min-height:56px}.pm-mt-immeuble .rond{flex:none;width:56px;height:56px;border:0;border-radius:50%;background:#e0187c;color:#fff;cursor:pointer;display:grid;place-items:center}.pm-mt-immeuble .rond:disabled{opacity:.45}
.pm-mt-etat{z-index:5;position:absolute;left:16px;right:16px;bottom:calc(34px + env(safe-area-inset-bottom));margin:0;text-align:center;font:800 20px/1.2 var(--pm-texte),sans-serif;text-shadow:0 2px 10px #000}
.pm-lignes .pm-mt-ligne{background:linear-gradient(90deg,#ffb13b52,#e8278a4d)}
@media (max-width:899px){
.pm-que-telephone:has(.pm-mt-ligne){display:flex;flex-wrap:wrap}.pm-que-telephone:has(.pm-mt-ligne)>button{flex:1 0 100%}
.pm.pm .pm-que-telephone:has(.pm-mt-ligne)>:is(.pm-mt-ligne,[data-mon-gardien]){position:relative;flex:1 1 0;min-width:0;border-top:0;padding:5px 8px;gap:8px}.pm-que-telephone:has(.pm-mt-ligne)>:is(.pm-mt-ligne,[data-mon-gardien]) :is(small,.quand svg){display:none}
.pm-que-telephone:has(.pm-mt-ligne)>:is(.pm-mt-ligne,[data-mon-gardien]) b{font-size:15px;line-height:1.15;letter-spacing:-.01em}.pm-que-telephone .pm-mt-ligne .quand{position:absolute;top:10px;right:10px}
}
.pm-mot.pm-mt-carte{width:232px;padding:0;overflow:hidden;border:0;cursor:pointer;text-align:left;font-family:var(--pm-texte),sans-serif;display:block;flex:none}
.pm-mt-carte .image{position:relative;display:flex;justify-content:center;align-items:flex-end;height:150px;overflow:hidden;background:#1a1340 url(/mini/matin/ciel.jpg) 50% 60%/cover}
.pm-mt-carte .image.casse{background-image:url(/mini/matin/volcan.jpg)}.pm-mt-carte .image.buee{background-image:url(/mini/matin/rue.jpg)}.pm-mt-carte .image.geant{background-image:url(/mini/matin/ny.jpg)}.pm-mt-carte .image.photos{background-image:url(/mini/matin/theatre.jpg)}.pm-mt-carte .image.immeuble{background:url(/mini/matin/fenetres.jpg) 50% 100%/116px auto}.pm-mt-carte .image.etoiles{background:radial-gradient(#3a2470,#07061a)}
.pm-mt-carte .image img{height:140px;margin:0 -14px;min-width:0;object-fit:contain}
.pm-mt-carte .mot{display:block;padding:7px 13px 0}.pm-mt-carte b{display:flex;align-items:center;gap:7px;padding:7px 12px 9px;font-weight:800;font-size:15px}
.pm-mt-joint{margin-bottom:8px;display:flex;align-items:center;gap:10px;border-radius:20px;padding:7px 7px 7px 10px;text-align:left}
.pm-mt-joint>span:nth-of-type(2){flex:1;min-width:0;font:600 14px/1.25 var(--pm-texte),sans-serif}.pm-mt-joint b{display:block;font-size:15px}
.pm-mt-joint button{width:44px;height:44px;border:0;background:none;color:#fff;cursor:pointer;display:grid;place-items:center;flex:none}
`}</style>
);
