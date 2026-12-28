"use client";

/**
 * 🪙 L'ÉCRAN D'ACHAT (`docs/univers/album.md` § 22, maquette https://claude.ai/artifact/KCmuqgVv4QWt88dAaM6YEE, validée le 28 décembre
 * 2026) : son premier film à 2 €, puis des crédits par 5 ou par 10 €. En plein écran : le choix, ce qu'il faut dire avant de payer, Stripe.
 */
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { codeDansTexte, codeLisible } from "@/lib/direct/mini-clikme";
import { PACKS, PREMIER_FILM, enCredits, enEuros, enFilms, type Duree, type Pack, type StyleScene } from "@/lib/direct/mini-film";
import { Trace } from "./ecrans";

export type Accord = "majeur" | "parent";
/** Ce qu'il allait demander : il le retrouve en revenant de la page de paiement. */
export type AvantDePayer = { idee: string; secondes: Duree } | { style: StyleScene };
export type Caisse = {
  /** vers la page de paiement */ payer: (credits: number, accord: Accord, avant: AvantDePayer) => Promise<unknown>;
  /** 🎁 un code du propriétaire ; `true` : ses crédits sont là */ offrir: (code: string) => Promise<boolean>;
  /** leurs deux Mini-moi, sur la Lune */ vitrine: ReactNode;
};

const CLE = "pm-avant-de-payer";
/** (dans cet onglet seulement, et une heure : la page de paiement s'ouvre à la place de la conversation) */
const UNE_HEURE = 3_600_000;
export type Reprise = { ami: string; avant: AvantDePayer; messages?: string[] };
export const garderAvantDePayer = (r: Reprise) => {
  try {
    window.sessionStorage.setItem(CLE, JSON.stringify({ ...r, le: Date.now() }));
  } catch {
    /* (sans mémoire : il redira son idée) */
  }
};
/** Une seule fois, et seulement dans la même conversation. */
export function reprendreAvantDePayer(ami: string): Reprise | null {
  try {
    const r = JSON.parse(window.sessionStorage.getItem(CLE) ?? "null") as (Reprise & { le: number }) | null;
    if (r?.ami !== ami) return null;
    window.sessionStorage.removeItem(CLE);
    return Date.now() - r.le < UNE_HEURE ? r : null;
  } catch {
    return null;
  }
}

const films = (credits: number) => `${enFilms(credits).films} films`;
const DETAILS: Record<Pack, string> = {
  20: "20 crédits : 2 films de 8 secondes, et 4 crédits d’avance. Sans date limite.",
  40: "40 crédits : 5 films de 8 secondes. Sans date limite.",
};

export function AcheterDesCredits({ quoi, prenom, premier, secondes, avant, retour, payer, offrir, vitrine }: Caisse & { quoi: "film" | "scene"; prenom: string; /** il n'a encore rien acheté */ premier: boolean; /** la durée qu'il a choisie */ secondes: Duree; avant: AvantDePayer; retour: () => void }) {
  // (un film de 15 secondes ne tient pas dans le premier film à 2 €)
  const aDeux = premier && secondes <= PREMIER_FILM;
  const [ecran, setEcran] = useState<"premier" | "choix" | "code" | "payer">(aDeux ? "premier" : "choix");
  const [credits, setCredits] = useState<number>(aDeux ? PREMIER_FILM : PACKS[0]);
  const [age, setAge] = useState<Accord | null>(null);
  const [parent, setParent] = useState(false);
  // (⚖️ CGV § 6 : sans cette case, il garderait 14 jours pour se rétracter même après un film tourné)
  const [renonce, setRenonce] = useState(false);
  const [part, setPart] = useState(false);
  const [code, setCode] = useState("");
  const entier = codeDansTexte(code);
  const un = credits === PREMIER_FILM;
  const scene = quoi === "scene";
  const bon = renonce && (age === "majeur" || (age === "parent" && parent));
  const versPayer = () => {
    setRenonce(false);
    setEcran("payer");
  };
  const arriere = () => {
    if (ecran === "payer") return setEcran(un ? "premier" : "choix");
    if (ecran === "code") return setEcran("choix");
    if (ecran === "choix" && aDeux) return setEcran("premier");
    retour();
  };
  useEffect(() => {
    const touche = (e: KeyboardEvent) => e.key === "Escape" && retour();
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [retour]);
  const dedans =
    ecran === "premier" ? (
      <>
        <div className="vitrine">{vitrine}</div>
        <div className="corps">
          <h1>{scene ? `Ta première scène avec ${prenom}, 2\u00a0€` : `Ton premier film avec ${prenom}, 2\u00a0€`}</h1>
          <p>{scene ? "8 secondes, avec vos vrais mots. Vos deux Mini-moi les rejouent." : "8 secondes, avec le son. Tu écris l’idée, vos deux Mini-moi la jouent."}</p>
          <div className="pm-pousse" />
          <button type="button" className="pm-btn" onClick={() => (setCredits(PREMIER_FILM), versPayer())} data-premier-film>
            {scene ? "Tourner cette scène pour 2\u00a0€" : "Tourner ce film pour 2\u00a0€"}
          </button>
          <button type="button" className="lien" onClick={() => (setCredits(PACKS[0]), setEcran("choix"))} data-autres-prix>
            Voir les autres prix
          </button>
        </div>
      </>
    ) : ecran === "choix" ? (
      <div className="corps">
        <button type="button" className="lien code" onClick={() => setEcran("code")} data-j-ai-un-code>
          J’ai un code
        </button>
        <h1>{premier ? "Combien de films ?" : "Encore des films ?"}</h1>
        <div className="tuiles" role="group" aria-label="Combien de crédits">
          {PACKS.map((x) => (
            <button key={x} type="button" aria-pressed={credits === x} onClick={() => setCredits(x)} data-pack={x}>
              <b>{enEuros(x)}</b>
              <strong>{films(x)}</strong>
              <small>{enFilms(x).reste ? `et ${enCredits(enFilms(x).reste)} d’avance` : `${enCredits(x)}, sans date limite`}</small>
            </button>
          ))}
        </div>
        <div className="pm-pousse" />
        <button type="button" className="pm-btn" onClick={versPayer} data-continuer>
          Continuer avec {enEuros(credits)}
        </button>
        <small>1 crédit, c’est 1 seconde de film. Un film dure 8 ou 15 secondes.</small>
      </div>
    ) : ecran === "code" ? (
      <form
        className="corps"
        onSubmit={(e) => {
          e.preventDefault();
          // (le ciel qu'il choisissait, dessous, est aussi un formulaire : il ne doit pas partir avec)
          e.stopPropagation();
          if (!entier || part) return;
          setPart(true);
          void offrir(entier).then((oui) => (oui ? retour() : setPart(false)));
        }}
      >
        <h1>Ton code</h1>
        <p>Colle-le ici, ou tout le message que tu as reçu.</p>
        <input
          className="pm-champ"
          value={code}
          aria-label="Mon code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          onChange={(e) => {
            // (il colle souvent tout le message reçu : on n'en garde que le code)
            const t = e.target.value;
            const trouve = t.trim().length > 9 ? codeDansTexte(t) : "";
            setCode(trouve ? codeLisible(trouve) : t.toUpperCase().slice(0, 40));
          }}
          data-code-credits
        />
        <div className="pm-pousse" />
        <button type="submit" className="pm-btn" disabled={part || !entier} data-utiliser-code>
          Utiliser mon code
        </button>
      </form>
    ) : (
      <div className="corps">
        <h1>{un ? (scene ? "Ta première scène, 2\u00a0€" : "Ton premier film, 2\u00a0€") : `${enEuros(credits)} de crédits`}</h1>
        <p>{un ? `8 secondes, avec ${prenom}.` : DETAILS[credits as Pack]}</p>
        <div className="age" role="group" aria-label="Ton âge">
          <b>Ton âge</b>
          <button type="button" aria-pressed={age === "majeur"} onClick={() => setAge("majeur")} data-accord="majeur">
            18 ans ou plus
          </button>
          <button type="button" aria-pressed={age === "parent"} onClick={() => setAge("parent")} data-accord="parent">
            15 à 17 ans
          </button>
        </div>
        {age === "parent" ? (
          <label className="pm-case">
            <input type="checkbox" checked={parent} onChange={(e) => setParent(e.target.checked)} data-un-parent />
            <span>Un de mes parents est d’accord pour cet achat.</span>
          </label>
        ) : null}
        <label className="pm-case">
          <input type="checkbox" checked={renonce} onChange={(e) => setRenonce(e.target.checked)} data-renonce-credits />
          <span>Je les veux tout de suite : un crédit qui a servi ne peut plus être remboursé.</span>
        </label>
        <div className="pm-pousse" />
        <button
          type="button"
          className="pm-btn"
          disabled={part || !bon}
          onClick={() => {
            if (!age || !bon) return;
            setPart(true);
            void payer(credits, age, avant).finally(() => setPart(false));
          }}
          data-payer-credits
        >
          Payer {enEuros(credits)}
        </button>
        <small>Pas servis&nbsp;? Remboursés pendant 14 jours. Paiement par carte chez Stripe, TVA comprise.</small>
      </div>
    );
  // (hors du panneau en verre : son flou garderait cet écran à l'intérieur)
  return createPortal(
    <div className={`pm-dessus pm-achat ${ecran}`} role="dialog" aria-modal="true" aria-label={scene ? "Payer ta scène" : "Acheter des films"} data-acheter-credits={ecran}>
      <button type="button" className="pm-fermer gauche" onClick={arriere} aria-label="Retour" data-retour-film>
        <Trace t="retour" />
      </button>
      {dedans}
    </div>,
    document.querySelector(".pm") ?? document.body,
  );
}

export const STYLES_ACHAT = `
.pm-dessus.pm-achat{background:#160d1f;overflow-y:auto}
.pm-achat .vitrine{flex:1 0 220px;display:flex;flex-direction:column;overflow:hidden}
.pm-achat .corps{flex:1 0 auto;width:100%;max-width:460px;margin:0 auto;display:flex;flex-direction:column;gap:14px;padding:calc(74px + env(safe-area-inset-top)) 20px calc(20px + env(safe-area-inset-bottom))}
.pm-achat.premier .corps{flex:none;padding-top:22px}
.pm-achat h1{margin:0;font:800 30px/1.1 var(--pm-texte),sans-serif;text-align:left;text-wrap:balance}
.pm-achat p{margin:0;font-size:16px;line-height:1.4;color:#dccfe6}
.pm-achat .corps>small{font-size:14px;line-height:1.4;text-align:center;color:#dccfe6;text-wrap:balance}
.pm-achat .pm-btn{background:#d11a72}
.pm-achat .lien{min-height:44px;padding:0 8px;border:0;background:none;color:#ffe27a;font:700 16px var(--pm-texte),sans-serif;text-decoration:underline;text-underline-offset:4px;cursor:pointer}
.pm-achat .lien.code{position:absolute;z-index:6;right:12px;top:calc(13px + env(safe-area-inset-top))}
.pm-achat .tuiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:8px}
.pm-achat .tuiles button{min-height:132px;padding:16px 14px;border:3px solid #ffffff24;border-radius:22px;background:#2c1b3a;color:#fff;text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:5px;font-family:var(--pm-texte),sans-serif}
.pm-achat .tuiles [aria-pressed=true]{border-color:#ffe27a}
.pm-achat .tuiles b{font-size:32px;line-height:1;font-weight:800;color:#ffe27a}
.pm-achat .tuiles strong{margin-top:6px;font-size:19px;font-weight:800}
.pm-achat .tuiles small{font-size:14px;line-height:1.3;font-weight:600;color:#f0e2f5}
.pm-achat .age{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:6px}
.pm-achat .age b{grid-column:1/-1;font-weight:800}
.pm-achat .age button{min-height:56px;padding:0 12px;border:2px solid #8a6aa3;border-radius:18px;background:#2c1b3a;color:#fff;font:800 16px var(--pm-texte),sans-serif;cursor:pointer}
.pm-achat .age [aria-pressed=true]{background:#5a3a74;border-color:#ffe27a}
.pm-achat .pm-case{margin:0;font-size:16px;line-height:1.4;align-items:flex-start}
.pm-achat .pm-champ{margin:0;height:56px;font-size:20px}
@media (min-width:900px){.pm-achat .corps{flex:0 0 auto;margin:auto;padding-bottom:40px}.pm-achat.premier .corps{margin:0 auto}.pm-achat .corps>.pm-pousse{flex:none;height:14px}}
`;
