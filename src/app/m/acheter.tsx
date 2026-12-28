"use client";

/**
 * 🪙 L'ÉCRAN D'ACHAT (`docs/univers/album.md` § 22, maquette https://claude.ai/artifact/KCmuqgVv4QWt88dAaM6YEE, validée le 28 décembre
 * 2026, refaite en crédits le même jour, § 22 ter) : son premier film à 2 €, puis des crédits par 5 ou par 10 €, ou un abonnement (§ 22 bis, éteint pour l'instant). En plein écran : le choix, ce qu'il faut dire avant de payer, Stripe.
 */
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CREDITS_MINI, codeDansTexte, codeLisible } from "@/lib/direct/mini-clikme";
import { FORMULES, PACKS, PREMIER_FILM, creditsDuFilm, enCredits, enEuros, enFilms, filmsEnMots, formuleDe, packPour, prixFormule, type CleFormule, type Qualite, type StyleScene } from "@/lib/direct/mini-film";
import { Trace } from "./ecrans";

export type Accord = "majeur" | "parent";
/** Ce qu'il allait demander : il le retrouve en revenant de la page de paiement. */
export type AvantDePayer = { qualite: Qualite } & ({ idee: string } | { style: StyleScene });
export type Caisse = {
  /** vers la page de paiement */ payer: (quoi: number | CleFormule, accord: Accord, avant: AvantDePayer) => Promise<unknown>;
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

/** Ce qu'il peut faire avec : des films, ou des Mini-moi. */
const aQuoi = (credits: number) => {
  const minis = Math.floor(credits / CREDITS_MINI);
  return `${enFilms(credits).films} films, ou ${minis > 1 ? minis : "un"} Mini-moi de plus`;
};
const detail = (credits: number) => `${enCredits(credits)} : ${filmsEnMots(credits)}. Sans date limite.`;

/** 🪙 `solde` : ce qu'il a déjà. L'écran dit ce qui lui manque, et choisit le plus petit achat qui suffit. */
export function AcheterDesCredits({ quoi, prenom = "", premier = false, solde, ilFaut, abonnement, retour, payer, offrir, vitrine, erreur = "" }: { quoi: "film" | "scene" | /** 🔓 dans la boutique */ "mini"; prenom?: string; /** il n'a encore rien acheté : son premier film est à 2 € */ premier?: boolean; solde: number; /** le prix de ce qu'il veut */ ilFaut: number; /** 📅 il peut s’abonner */ abonnement: boolean; retour: () => void; payer: (quoi: number | CleFormule, accord: Accord) => Promise<unknown>; offrir: Caisse["offrir"]; /** (avec le premier film) */ vitrine?: ReactNode; /** les mots du refus, quand rien d'autre ne les montre */ erreur?: string }) {
  const manque = Math.max(0, ilFaut - solde);
  // (la haute qualité ne tient pas dans le premier film à 2 €)
  const aDeux = premier && ilFaut <= PREMIER_FILM;
  const restera = enCredits(PREMIER_FILM - creditsDuFilm("normale"));
  const [ecran, setEcran] = useState<"premier" | "choix" | "code" | "payer">(aDeux ? "premier" : "choix");
  const dAbord = packPour(manque);
  const [achat, setAchat] = useState<number | CleFormule>(aDeux ? PREMIER_FILM : dAbord);
  const formule = typeof achat === "string" ? formuleDe(achat) : null;
  const credits = typeof achat === "number" ? achat : 0;
  const prix = formule ? `${prixFormule(formule)} par mois` : enEuros(credits);
  const aura = solde + (formule?.credits ?? credits);
  const [age, setAge] = useState<Accord | null>(null);
  const [parent, setParent] = useState(false);
  // (⚖️ CGV § 7 : sans cette case, il garderait 14 jours pour se rétracter même après un film tourné)
  const [renonce, setRenonce] = useState(false);
  const [part, setPart] = useState(false);
  const [code, setCode] = useState("");
  const entier = codeDansTexte(code);
  const un = credits === PREMIER_FILM;
  const scene = quoi === "scene";
  const bon = renonce && (age === "majeur" || (age === "parent" && parent && !formule));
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
          <p>{scene ? "8 secondes en qualité normale, avec vos vrais mots." : "8 secondes en qualité normale, avec le son."} Il te restera {restera} pour la suite.</p>
          <div className="pm-pousse" />
          <button type="button" className="pm-btn" onClick={() => (setAchat(PREMIER_FILM), versPayer())} data-premier-film>
            {scene ? "Tourner cette scène pour 2\u00a0€" : "Tourner ce film pour 2\u00a0€"}
          </button>
          <button type="button" className="lien" onClick={() => (setAchat(dAbord), setEcran("choix"))} data-autres-prix>
            Voir les autres prix
          </button>
        </div>
      </>
    ) : ecran === "choix" ? (
      <div className="corps">
        <button type="button" className="lien code" onClick={() => setEcran("code")} data-j-ai-un-code>
          J’ai un code
        </button>
        <h1>{manque ? `Il te manque ${enCredits(manque)}` : "Avoir des crédits"}</h1>
        <h2>Une fois</h2>
        <div className="tuiles" role="group" aria-label="Combien de crédits">
          {PACKS.map((x) => (
            <button key={x} type="button" aria-pressed={achat === x} onClick={() => setAchat(x)} data-pack={x}>
              <b>{enCredits(x)}</b>
              <strong>{enEuros(x)}</strong>
              <small>{aQuoi(x)}</small>
            </button>
          ))}
        </div>
        {abonnement ? (
          <>
            <h2>Chaque mois, avec le Mini-moi du mois en plus</h2>
            <div className="tuiles abo" role="group" aria-label="Quel abonnement">
              {FORMULES.map((x) => (
                <button key={x.cle} type="button" aria-pressed={achat === x.cle} onClick={() => setAchat(x.cle)} data-formule={x.cle}>
                  <b>{enCredits(x.credits)}</b>
                  <strong>{prixFormule(x)} par mois</strong>
                  <small>et le Mini-moi du mois, qui vaut {enEuros(CREDITS_MINI)}</small>
                </button>
              ))}
            </div>
          </>
        ) : null}
        <div className="pm-pousse" />
        <p role="status" className="aura" data-aura={aura}>
          {aura < ilFaut ? `Il t’en manquerait encore ${ilFaut - aura}.` : `Tu auras ${enCredits(aura)}.`}
        </p>
        <button type="button" className="pm-btn" onClick={versPayer} data-continuer>
          {formule ? `M’abonner pour ${prix}` : `Continuer avec ${prix}`}
        </button>
        <small>1 crédit vaut {enEuros(1)}. Tes crédits n’ont pas de date limite.{abonnement ? " L’abonnement s’arrête quand tu veux." : ""}</small>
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
        <h1>{un ? (scene ? "Ta première scène, 2\u00a0€" : "Ton premier film, 2\u00a0€") : formule ? prix : `${prix} de crédits`}</h1>
        <p>{un ? `8 secondes en qualité normale, avec ${prenom}.` : formule ? `${filmsEnMots(formule.credits)}, et le nouveau Mini-moi, chaque mois.` : detail(credits)}</p>
        <div className="age" role="group" aria-label="Ton âge">
          <b>Ton âge</b>
          <button type="button" aria-pressed={age === "majeur"} onClick={() => setAge("majeur")} data-accord="majeur">
            18 ans ou plus
          </button>
          <button type="button" aria-pressed={age === "parent"} onClick={() => setAge("parent")} data-accord="parent">
            15 à 17 ans
          </button>
        </div>
        {age === "parent" && formule ? (
          <div className="majeurs" data-abonnement-majeurs>
            <p>L’abonnement s’ouvre à 18 ans. Avec l’accord d’un parent, tu peux prendre des crédits.</p>
            <button type="button" className="lien" onClick={() => setAchat(PACKS[0])} data-prendre-credits>
              Prendre {enEuros(PACKS[0])} de crédits
            </button>
          </div>
        ) : age === "parent" ? (
          <label className="pm-case">
            <input type="checkbox" checked={parent} onChange={(e) => setParent(e.target.checked)} data-un-parent />
            <span>Un de mes parents est d’accord pour cet achat.</span>
          </label>
        ) : null}
        <label className="pm-case">
          <input type="checkbox" checked={renonce} onChange={(e) => setRenonce(e.target.checked)} data-renonce-credits />
          <span>Je les veux tout de suite : dès qu’un crédit sert, je perds mon délai de 14 jours pour changer d’avis, et il n’est plus remboursé.</span>
        </label>
        {formule ? <p>Le même montant est pris chaque mois, jusqu’à ce que tu arrêtes. Un e-mail te prévient trois jours avant.</p> : null}
        <div className="pm-pousse" />
        <button
          type="button"
          className="pm-btn"
          disabled={part || !bon}
          onClick={() => {
            if (!age || !bon) return;
            setPart(true);
            void payer(achat, age).finally(() => setPart(false));
          }}
          data-payer-credits
        >
          Payer {prix}
        </button>
        <small>Pas servis&nbsp;? Remboursés pendant 14 jours. Paiement par carte chez Stripe, TVA comprise.</small>
      </div>
    );
  // (hors du panneau en verre : son flou garderait cet écran à l'intérieur)
  return createPortal(
    <div className={`pm-dessus pm-achat ${ecran}`} role="dialog" aria-modal="true" aria-label={scene ? "Payer ta scène" : "Avoir des crédits"} data-acheter-credits={ecran}>
      <button type="button" className="pm-fermer gauche" onClick={arriere} aria-label="Retour" data-retour-film>
        <Trace t="retour" />
      </button>
      {erreur ? (
        <p className="refus" role="alert">
          {erreur}
        </p>
      ) : null}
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
.pm-achat .tuiles button{min-height:124px;padding:16px 14px;border:3px solid #ffffff24;border-radius:22px;background:#2c1b3a;color:#fff;text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:5px;font-family:var(--pm-texte),sans-serif}
.pm-achat .tuiles [aria-pressed=true]{border-color:#ffe27a}
.pm-achat .tuiles b{font-size:22px;line-height:1.15;font-weight:800;color:#ffe27a}
.pm-achat .tuiles strong{font-size:16px;font-weight:800}
.pm-achat .tuiles small{font-size:14px;line-height:1.3;font-weight:600;color:#f0e2f5}
.pm-achat .tuiles.abo{margin-top:0}
.pm-achat .tuiles.abo button{background:#4a1f52}
.pm-achat h2{margin:4px 0 -8px;font:800 18px/1.2 var(--pm-texte),sans-serif;text-align:left}
.pm-achat .aura{text-align:center;font-weight:700}
.pm-achat .refus{position:absolute;z-index:7;left:16px;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));padding:14px 16px;border-radius:16px;background:#7a1740;color:#fff;font-weight:700;text-align:center}
.pm-achat .majeurs{border-radius:18px;background:#2c1b3a;padding:16px;display:flex;flex-direction:column;gap:6px;align-items:flex-start}
.pm-achat .majeurs p{color:#fff}
.pm-achat .majeurs .lien{padding:0}
.pm-achat .age{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:6px}
.pm-achat .age b{grid-column:1/-1;font-weight:800}
.pm-achat .age button{min-height:56px;padding:0 12px;border:2px solid #8a6aa3;border-radius:18px;background:#2c1b3a;color:#fff;font:800 16px var(--pm-texte),sans-serif;cursor:pointer}
.pm-achat .age [aria-pressed=true]{background:#5a3a74;border-color:#ffe27a}
.pm-achat .pm-case{margin:0;font-size:16px;line-height:1.4;align-items:flex-start}
.pm-achat .pm-champ{margin:0;height:56px;font-size:20px}
@media (min-width:900px){.pm-achat .corps{flex:0 0 auto;margin:auto;padding-bottom:40px}.pm-achat.premier .corps{margin:0 auto}.pm-achat .corps>.pm-pousse{flex:none;height:14px}}
`;
