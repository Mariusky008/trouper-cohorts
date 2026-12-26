"use client";

/**
 * 🔔 « PRÉVIENS-MOI » (`docs/univers/album.md` § 19) : juste après son premier message, un seul bouton. Sur iPhone, d'abord ClikMe sur
 * l'écran d'accueil (Apple l'exige) : il choisit l'e-mail, ou on montre les gestes (§ 32).
 */
import { useState, type ReactNode } from "react";
import type { RoleMini } from "@/lib/direct/mini-clikme";
import type { ViePublique } from "@/lib/direct/mini-vivant";
import { SceneMoi } from "./[jeton]/moi-vivant";
import { EmailEtCode } from "./compte";
import { EcranMini, Trace } from "./ecrans";
import { BLOQUEE, allumer, couper, direPlusTard, useAProposer, useNotif, type Demandeur } from "./notif";

/** Où est « Partager » dans son navigateur : au milieu, en bas (Safari jusqu'à iOS 18) ; derrière ··· (depuis iOS 26) ; ailleurs. */
type Navigateur = "ancien" | "neuf" | "autre";
const navigateur = (): Navigateur => {
  const ua = navigator.userAgent;
  if (!/iPhone|iPod/.test(ua) || /CriOS|FxiOS|EdgiOS|OPT\//.test(ua)) return "autre";
  return Number(/Version\/(\d+)/.exec(ua)?.[1] ?? 0) >= 26 ? "neuf" : "ancien";
};
const GESTE: Record<Navigateur, ReactNode> = {
  ancien: (
    <>
      Touche ce bouton,
      <br />
      tout en bas
    </>
  ),
  neuf: (
    <>
      Touche les trois points,
      <br />
      en bas à droite
    </>
  ),
  autre: (
    <>
      Touche <Trace t="partager" taille={30} />
      <br />à côté de l’adresse
    </>
  ),
};
const SUIVANT: Record<Navigateur, Navigateur> = { ancien: "neuf", neuf: "autre", autre: "ancien" };
type Appel = (action: string, plus?: Record<string, unknown>, mot?: string) => Promise<{ autre?: string } | null>;

/**
 * Sur iPhone, une seule chose à faire : une flèche vers le vrai bouton de Safari. La suite reste écrite en haut, telle qu'il la verra : la
 * feuille de l'iPhone s'ouvre par-dessus le bas de la page. (pas de menu dessous : la flèche doit tomber juste au-dessus du bouton)
 */
function PoserSurLIphone({ moi, retour }: { moi: Lui; retour: () => void }) {
  const [ou, setOu] = useState(navigateur);
  const puis = <span>puis</span>;
  return (
    <EcranMini plein decor={moi.role} tchat="message grand seul geste sans-nav" retour={retour}>
      <StylesPrevenir />
      <div className="pm-ensuite pm-verre">
        <b>Ensuite, tu verras :</b>
        <div>
          {ou === "neuf" ? (
            <>
              <i>
                <Trace t="partager" taille={19} />
                Partager
              </i>
              {puis}
            </>
          ) : null}
          <i>
            Sur l’écran d’accueil
            <Trace t="accueil" taille={19} />
          </i>
          {puis}
          <i className="bleu">Ajouter</i>
        </div>
        <p>Puis ouvre ClikMe avec sa nouvelle icône.</p>
      </div>
      <SceneMoi {...moi} dit="" hauteur={132} titre={<h1>{""}</h1>} />
      <div className="pm-geste" data-previens="iphone" data-navigateur={ou}>
        <p>{GESTE[ou]}</p>
        <span className={`fleche ${ou}`} aria-hidden="true">
          <Trace t="bas" taille={54} />
        </span>
        <button type="button" className="pm-lien" onClick={() => setOu(SUIVANT[ou])} data-pas-la>
          Je ne le vois pas
        </button>
      </div>
    </EcranMini>
  );
}

type Lui = { role: RoleMini; image: string; vie?: ViePublique };
export function Previens({ jeton, email, moi, appel, erreur, attente, nav, cote, fini }: { jeton: string; email: string; moi: Lui; appel: Appel; erreur: string; attente: string; nav: ReactNode; cote: ReactNode; fini: () => void }) {
  const etat = useNotif(jeton);
  const [choix, setChoix] = useState<"" | "email" | "iphone">("");
  const [pris, setPris] = useState(false);
  const [rate, setRate] = useState("");
  const [enCours, setEnCours] = useState(false);
  const aInstaller = etat === "a-installer";
  const ici = etat === "a-demander" || etat === "coupee" || etat === "allumee";
  const mail = choix === "email" || !(aInstaller || ici);
  if (aInstaller && choix === "iphone") return <PoserSurLIphone moi={moi} retour={() => setChoix("")} />;
  const plusTard = () => {
    direPlusTard();
    fini();
  };
  return (
    <EcranMini nav={nav} cote={cote} plein decor={moi.role} tchat="message grand" erreur={erreur || rate} attente={attente}>
      <StylesPrevenir />
      <SceneMoi {...moi} dit={mail ? "Je t’écris dès qu’on te répond !" : "Je te préviens dès qu’on t’écrit !"} hauteur={aInstaller || mail ? 160 : 190} titre={<h1>{""}</h1>} />
      <div className="pm-message" data-previens={mail ? "email" : aInstaller ? "choix" : "ici"}>
        {mail ? (
          <>
            <EmailEtCode
              depart=""
              mot="Rien reçu ? Regarde dans les indésirables."
              bouton="Préviens-moi"
              envoyer={async (m) => Boolean(await appel("code", { email: m }, "Le code part…"))}
              valider={async (m, code) => {
                const j = await appel("poser-email", { email: m, code }, "Un instant…");
                setPris(Boolean(j?.autre));
                if (!j || j.autre) return false;
                plusTard();
                return true;
              }}
            />
            {pris ? (
              <p className="pm-erreur" role="alert">
                Cet e-mail garde déjà un autre Mini-moi. Mets-en un autre.
              </p>
            ) : null}
          </>
        ) : aInstaller ? (
          <>
            <h2 style={{ fontSize: 22, textAlign: "center" }}>On te prévient comment ?</h2>
            {email ? null : (
              <button type="button" className="pm-voie jaune" onClick={() => setChoix("email")} data-plutot-email>
                <Trace t="mail" taille={28} />
                <span>
                  <b>Par e-mail</b>
                  Le plus simple : ton adresse, puis un code
                </span>
              </button>
            )}
            <button type="button" className={email ? "pm-voie jaune" : "pm-voie pm-verre"} onClick={() => setChoix("iphone")} data-sur-l-iphone>
              <Trace t="cloche" taille={28} />
              <span>
                <b>Sur mon {/iPad|Macintosh/.test(navigator.userAgent) ? "iPad" : "iPhone"}</b>
                On te montre, un geste à la fois
              </span>
            </button>
          </>
        ) : (
          <button
            type="button"
            className="pm-btn"
            disabled={enCours}
            onClick={() => {
              setRate("");
              setEnCours(true);
              void allumer({ jeton }).then((x) => {
                setEnCours(false);
                setRate(x);
                if (!x) fini();
              });
            }}
            data-allumer-notif
          >
            Préviens-moi
          </button>
        )}
        {ici && !mail && !email ? (
          <button type="button" className="pm-lien" onClick={() => setChoix("email")} data-plutot-email>
            Plutôt par e-mail
          </button>
        ) : null}
        <button type="button" className="pm-lien" onClick={plusTard} data-plus-tard>
          Plus tard
        </button>
      </div>
    </EcranMini>
  );
}

const StylesPrevenir = () => (
  <style href="pm-prevenir" precedence="default">
    {STYLES}
  </style>
);
const STYLES = `
.pm-voie{width:100%;min-height:72px;border:0;border-radius:22px;padding:11px 16px;display:flex;align-items:center;gap:14px;text-align:left;color:#fff;cursor:pointer;font:600 15px/1.3 var(--pm-texte),sans-serif}
.pm-voie.pm-verre{border:1px solid #ffffff2e}.pm-voie.jaune{background:#ffe27a;color:#1c1026}
.pm-voie b{display:block;font-weight:800;font-size:18px;line-height:1.25}.pm-voie svg{flex:none}
.pm-c.geste{height:100dvh;min-height:0;padding-bottom:0;overflow:hidden}
.pm-c.pm-c.geste .pm-bord{flex:1;min-height:0;padding-top:0;margin-bottom:0}
.pm-c.geste .pm-pousse{min-height:0}
.pm-ensuite{position:absolute;z-index:6;left:14px;right:14px;top:calc(56px + env(safe-area-inset-top));border-radius:20px;padding:10px 12px 11px;color:#fff;font-size:15px}
.pm-ensuite>div{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:7px 0}
.pm-ensuite p{margin:0}
.pm-ensuite i{height:38px;border-radius:10px;padding:0 10px;display:inline-flex;align-items:center;gap:8px;background:#fff;color:#111;font:500 15px -apple-system,system-ui,sans-serif;white-space:nowrap}
.pm-ensuite i.bleu{color:#007aff;font-weight:600}
.pm-geste{position:relative;z-index:4;flex:none;height:206px;padding-top:44px;display:flex;flex-direction:column;align-items:center;color:#fff}
.pm-geste p{margin:0;font:800 24px/1.15 var(--pm-texte),sans-serif;text-align:center;text-shadow:0 2px 10px #000,0 0 3px #000}
.pm-geste p svg{vertical-align:-5px;margin-left:4px}
.pm-geste .fleche{position:absolute;bottom:calc(6px + env(safe-area-inset-bottom));left:50%;margin-left:-27px;height:54px;color:#ffe27a;filter:drop-shadow(0 3px 5px #000a);animation:pm-montre 1s ease-in-out infinite}
.pm-geste .fleche svg{stroke-width:3}
.pm-geste .fleche.neuf{left:auto;right:-4px}.pm-geste .fleche.autre{display:none}
.pm-geste .pm-lien{position:absolute;right:0;bottom:calc(8px + env(safe-area-inset-bottom));width:96px;margin:0;font-size:14px;line-height:1.2;text-shadow:0 1px 5px #000}
.pm-geste .neuf~.pm-lien{right:auto;left:0;width:auto}
@keyframes pm-montre{50%{transform:translateY(8px)}}
@media (max-height:620px){.pm-c.geste .pm-pose{zoom:.62}.pm-geste{height:174px;padding-top:28px}.pm-geste p{font-size:21px}}
@media (prefers-reduced-motion:reduce){.pm-geste .fleche{animation:none}}
`;

/** La même demande, en une ligne discrète : dans ses conversations. `ouvrir` : l'écran entier, quand un toucher ne suffit pas. */
export function LignePrevenir({ qui, mot, email = false, ouvrir }: { qui: Demandeur; mot: string; email?: boolean; /** (sans lui : l'ami sans compte, seulement si un toucher suffit) */ ouvrir?: () => void }) {
  const id = "jeton" in qui ? qui.jeton : qui.lettre;
  const etat = useNotif(id);
  const propose = useAProposer(id, ouvrir ? email : true);
  const [rate, setRate] = useState("");
  if (!propose || (!ouvrir && etat !== "a-demander")) return null;
  return (
    <div className="pm-previens pm-verre" data-ligne-previens>
      <Trace t="cloche" taille={20} />
      <span role={rate ? "alert" : undefined}>{rate || mot}</span>
      <button type="button" onClick={() => (etat === "a-demander" ? void allumer(qui).then(setRate) : ouvrir?.())} data-oui-previens>
        Oui
      </button>
      <button type="button" className="x" onClick={direPlusTard} aria-label="Plus tard" data-non-previens>
        <Trace t="croix" taille={18} />
      </button>
    </div>
  );
}

/** L'interrupteur, dans « Mon compte ». */
export function RegleNotif({ jeton, ouvrir }: { jeton: string; ouvrir: () => void }) {
  const etat = useNotif(jeton);
  const [rate, setRate] = useState("");
  if (etat === "jamais") return null;
  const oui = etat === "allumee";
  return (
    <button type="button" className="pm-regle" role="switch" aria-checked={oui} onClick={() => (etat === "a-installer" ? ouvrir() : oui ? void couper(jeton) : etat === "refusee" ? setRate(BLOQUEE) : void allumer({ jeton }).then(setRate))} data-regle-notif style={{ marginTop: 22 }}>
      <span style={{ flex: 1 }}>
        <b>Me prévenir sur ce téléphone</b>
        <small>{!oui && rate ? rate : "Dès qu’on m’écrit"}</small>
      </span>
      <span className="pm-inter">
        <i />
      </span>
    </button>
  );
}
