"use client";

/**
 * 🏠 MA MAISON AU FORMAT PHOTO (lot PC11 ; `docs/univers/figurines-photo.md` § 12, écran 16 de la maquette validée).
 *
 * En haut de Ma maison, derrière l'interrupteur `?photos=1` : moi assis sur ma photo du moment (ma dernière photo commentée,
 * avec ma phrase), puis mes tuiles. Chaque tuile mène à ce qui existe déjà ; ce qui n'existe pas encore le dit (« bientôt »).
 * Le reste de Ma maison est en dessous, rien n'est effacé.
 */
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { PHRASES_MAISON as M, type Acteur } from "@/lib/direct/photo-commentee";
import { PHRASES_DOUBLE } from "@/lib/direct/mon-double";
import { FigurineAuBord } from "./fil-photos";
import { RegleSceneChoix } from "./ami-en-scene";
import { MonDouble } from "../mon-double";
import { MesDuels } from "../mes-duels";
import { MesMomentsForts } from "../moments-forts";
import { EtagereChezMoi } from "../etagere";
import { LigneReglagePartage } from "./reglage-partage";
import { useDebloque } from "../premiers-pas";
import { MEMOIRE_MAISON, lireMemoire } from "../memoire-locale";

type Moment = { photo: string | null; texte: string; moi: Acteur };

/** Aller à une partie de Ma maison (plus bas dans la page) ; sans elle, rien. */
const allerA = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

/** Mon Mini-moi du jour est-il prêt ? (`maison.double.pret` de `/api/direct/ma-piece`, la mémoire d'abord) */
function useDoublePret(actif: boolean): [boolean | null, () => void] {
  const [pret, setPret] = useState<boolean | null>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!actif) return;
    let fini = false;
    const deja = lireMemoire<{ double?: { pret?: boolean } }>(MEMOIRE_MAISON);
    if (deja?.double) void Promise.resolve().then(() => !fini && setPret((x) => x ?? Boolean(deja.double?.pret)));
    fetch("/api/direct/ma-piece", { cache: "no-store" })
      .then((r) => (r.ok ? r.json().catch(() => ({})) : {}))
      .then((j: { maison?: { double?: { pret?: boolean } } }) => !fini && setPret(Boolean(j.maison?.double?.pret)))
      .catch(() => undefined);
    return () => {
      fini = true;
    };
  }, [actif, n]);
  return [pret, () => setN((x) => x + 1)];
}

/** Une feuille par-dessus Ma maison (mes moments forts, mes « Qui a raison ? ») : un titre, ✕, ce qu'elle montre. */
function Feuille({ titre, onFermer, children }: { titre: string; onFermer: () => void; children: ReactNode }) {
  useEffect(() => {
    const echap = (e: KeyboardEvent) => e.key === "Escape" && onFermer();
    window.addEventListener("keydown", echap);
    return () => window.removeEventListener("keydown", echap);
  }, [onFermer]);
  return createPortal(
    <div className="mpm-voile" onClick={onFermer}>
      <section className="mpm-feuille" role="dialog" aria-modal="true" aria-label={titre} onClick={(e) => e.stopPropagation()}>
        <header>
          <b>{titre}</b>
          <button type="button" className="mpm-fermer" aria-label={M.fermer} onClick={onFermer}>
            ✕
          </button>
        </header>
        <div className="mpm-feuille-corps">{children}</div>
      </section>
    </div>,
    document.body,
  );
}

/**
 * (`seule` : 🐞 l'audit du 18 décembre 2026, B17 — Ma maison sur un seul écran, sans la pièce : ma photo du moment,
 * « ✨ Mon Mini-moi du jour », les tuiles, mon étagère, le réglage replié ; mes moments forts et mes « Qui a raison ? »
 * s'ouvrent en feuille. `complet` : la photo et les tuiles, au 3e jour avec Figurines ; avant, le Mini-moi et l'étagère.)
 */
export function MaPhotoDuMoment({ actif, seule = false, complet = true }: { actif: boolean; seule?: boolean; complet?: boolean }) {
  const [moment, setMoment] = useState<Moment | null>(null);
  const [feuille, setFeuille] = useState<"moments" | "duels" | null>(null);
  const [double, setDouble] = useState(false);
  const voitDouble = useDebloque("maFigurine");
  const [doublePret, relireDouble] = useDoublePret(actif && seule && voitDouble);
  // (🐞 l'audit du 18 décembre 2026, B16 : la tuile « Ange et Démon » seulement quand ils sont faits — sinon, une impasse)
  const [angeDemon, setAngeDemon] = useState(false);
  useEffect(() => {
    if (!actif || !complet) return;
    let fini = false;
    fetch("/api/direct/photo-commentee?moment=1", { cache: "no-store" })
      .then((r) => r.json().catch(() => ({})))
      .then((j: { moment?: Moment; angeDemon?: boolean }) => {
        if (fini) return;
        if (j.moment) setMoment(j.moment);
        setAngeDemon(j.angeDemon === true);
      })
      .catch(() => undefined);
    return () => {
      fini = true;
    };
  }, [actif, complet]);

  const tuiles: { e: string; nom: string; aide: string; href?: string; vers?: string }[] = [
    { e: "🎭", nom: M.scenes, aide: M.scenesAide, href: "/collection#figurines" },
    { e: "😂", nom: M.attitudes, aide: M.attitudesAide, href: "/collection/boutique" },
    { e: "⭐", nom: M.moments, aide: M.momentsAide, vers: "mes-moments-forts" },
    { e: "⚖️", nom: M.duels, aide: M.duelsAide, vers: "mes-duels" },
    // (🐞 audit du 18 déc. 2026, B10 : « 📌 Nos souvenirs — Bientôt » retiré tant qu'il n'est pas prêt)
    ...(angeDemon ? [{ e: "😇😈", nom: M.angeDemon, aide: M.angeDemonAide, href: "/collection?creer=ange-demon#figurines" }] : []),
  ];

  const ouvrir = (vers: string) => (seule ? setFeuille(vers === "mes-duels" ? "duels" : "moments") : allerA(vers));
  const photo = (
      <div className="mpm-photo">
        {moment?.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="mpm-img" src={moment.photo} alt={M.titre} />
        ) : (
          <a className="mpm-sans" href="/collection?creer=photo#figurines">
            {M.sansPhoto}
          </a>
        )}
        {moment?.texte && <p className="dpc-bulle moi mpm-bulle">{moment.texte}</p>}
        {moment && <FigurineAuBord f={moment.moi} cote="gauche" largeur="34%" />}
        <a className="mpm-changer" href="/collection?creer=photo#figurines">
          {M.changer}
        </a>
      </div>
  );
  const tuilesVues = (
      <div className="mpm-tuiles">
        {tuiles.map((t) =>
          t.href ? (
            <a key={t.nom} className="mpm-tuile" href={t.href}>
              <span aria-hidden="true">{t.e}</span>
              <b>{t.nom}</b>
              <small>{t.aide}</small>
            </a>
          ) : (
            <button key={t.nom} type="button" className="mpm-tuile" disabled={!t.vers} onClick={() => t.vers && ouvrir(t.vers)}>
              <span aria-hidden="true">{t.e}</span>
              <b>{t.nom}</b>
              <small>{t.aide}</small>
            </button>
          ),
        )}
      </div>
  );
  if (!seule)
    return (
      <section className="mpm" aria-label={M.titre}>
        {photo}
        {tuilesVues}
        <RegleSceneChoix />
      </section>
    );
  return (
    <section className="mpm mpm-seule" aria-label={M.titre}>
      {complet && photo}
      {voitDouble && (
        <button type="button" className="mpm-double" data-geste="ma-figurine" data-pret={doublePret ? "1" : "0"} onClick={() => setDouble(true)}>
          {doublePret === false && (
            <i className="mpm-double-pastille" data-pastille-double>
              ● {PHRASES_DOUBLE.aPreparer}
            </i>
          )}
          ✨ {M.miniMoiDuJour}
        </button>
      )}
      {complet && tuilesVues}
      <EtagereChezMoi actif={actif} />
      {complet && <RegleSceneChoix replie />}
      {complet && <LigneReglagePartage actif={actif} />}
      {feuille === "moments" && (
        <Feuille titre={M.moments} onFermer={() => setFeuille(null)}>
          <MesMomentsForts vide={<p className="mpm-vide">{M.momentsVide}</p>} />
        </Feuille>
      )}
      {feuille === "duels" && (
        <Feuille titre={M.duels} onFermer={() => setFeuille(null)}>
          <MesDuels vide={<p className="mpm-vide">{M.duelsVide}</p>} />
        </Feuille>
      )}
      {double &&
        createPortal(
          <MonDouble
            onFermer={() => {
              setDouble(false);
              relireDouble();
            }}
            onChange={relireDouble}
          />,
          document.body,
        )}
    </section>
  );
}

export const STYLES_MA_PHOTO_DU_MOMENT = `
.mpm{display:flex;flex-direction:column;gap:12px;margin:0 0 16px}
.mpm-photo{position:relative;border-radius:18px;margin-bottom:calc(34% * 16 / 9 * .28);background:linear-gradient(160deg,#3a2418,#1c1411 60%,#2a1830);min-height:120px}
.mpm-img{display:block;width:100%;aspect-ratio:4 / 3;object-fit:cover;border-radius:18px}
.mpm-sans{display:flex;align-items:center;justify-content:center;aspect-ratio:4 / 3;padding:0 20%;text-align:center;color:#fff4e6;font-weight:700;text-decoration:none}
.mpm-bulle{left:auto;right:4%;bottom:46%}
.mpm-changer{position:absolute;top:10px;right:10px;min-height:36px;display:flex;align-items:center;padding:0 12px;border-radius:999px;background:rgba(18,12,9,.75);color:#fff4e6;font-size:13px;font-weight:800;text-decoration:none}
.mpm-tuiles{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.mpm-tuile{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-height:88px;padding:10px 12px;border:1px solid rgba(255,196,140,.14);border-radius:16px;background:#1c1411;color:#fff4e6;text-align:left;text-decoration:none;font:inherit}
.mpm-tuile span{font-size:20px}
.mpm-tuile b{font-size:14.5px}
.mpm-tuile small{font-size:12px;color:#cdb8a4;line-height:1.25}
.mpm-tuile:disabled{opacity:.55}
.mpm-seule{gap:14px}
.mpm-seule .mpm-photo{margin-bottom:calc(34% * 16 / 9 * .28 - 6px)}
.mpm-double{position:relative;display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:58px;border:0;border-radius:999px;background:linear-gradient(135deg,#ff4fb0,#ff2e9a 60%);color:#fff;font:inherit;font-weight:800;font-size:19px;letter-spacing:-.02em;box-shadow:0 10px 28px rgba(255,46,154,.32);cursor:pointer;-webkit-tap-highlight-color:transparent}
.mpm-double:active{transform:scale(.97)}
.mpm-double-pastille{position:absolute;top:-9px;right:16px;padding:3px 9px;border-radius:999px;background:#f5a23a;color:#2a1500;font-style:normal;font-weight:800;font-size:11.5px;letter-spacing:0}
.mpm-seule .et-chez{margin:0}
.mpm-voile{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center;background:rgba(10,6,4,.6)}
.mpm-feuille{display:flex;flex-direction:column;width:100%;max-width:520px;max-height:86vh;padding:14px 14px calc(16px + env(safe-area-inset-bottom));box-sizing:border-box;border-radius:22px 22px 0 0;background:#140d0b;color:#fff4e6;overflow:hidden}
.mpm-feuille header{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 2px 6px}
.mpm-feuille header b{font-size:18px;font-weight:800}
.mpm-fermer{width:44px;height:44px;border:0;border-radius:50%;background:#2a1d18;color:#fff4e6;font:inherit;font-size:16px;cursor:pointer}
.mpm-feuille-corps{overflow-y:auto;-webkit-overflow-scrolling:touch}
.mpm-feuille-corps .mdu,.mpm-feuille-corps .mf-etagere{margin-top:0}
.mpm-vide{margin:10px 2px 18px;color:#cdb8a4;font-size:14px;line-height:1.4}
`;
