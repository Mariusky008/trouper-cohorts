"use client";

/**
 * 🍽️ « MES PROS » (`docs/univers/mes-pros.md`, maquette https://claude.ai/artifact/QpPV9S9UYJydrCHqEBWw6U) : à côté de « Mes amis », les
 * pros à qui il a dit oui. Un menu arrive sous sa cloche ; il la lève, choisit son heure. « Qui peut m'écrire ? » : un interrupteur par pro.
 */
import { useEffect, useRef, useState } from "react";
import { heureEnMots, heuresLibres, jusquA, menuDeQuand, type MesPros, type TableRecue } from "@/lib/direct/mes-pros";
import { Trace } from "../ecrans";
import { Tete } from "../messagerie";
import { LaCarte, MenuDebout, MenuEnGrand, SceneTable, type Dit } from "../table";
import type { Assis } from "./muret";

export const prosALire = (m: MesPros | null) => m?.tables.filter((t) => t.neuf).length ?? 0;
/** Sur le muret : ceux dont la cloche est encore fermée. */
export const prosAssis = (m: MesPros, ouvrir: (id: string) => void): Assis[] => m.tables.filter((t) => t.neuf).map((t) => ({ id: t.id, nom: t.commerce, mot: "Mon menu est prêt !", image: t.pro, faire: () => ouvrir(t.id) }));

export function OngletsMessages({ pros, neufs, changer }: { pros: boolean; neufs: number; changer: (pros: boolean) => void }) {
  return (
    <div className="pm-qui-ecrit pm-verre" role="group" aria-label="Qui m’écrit">
      <style href="pm-mes-pros" precedence="default">
        {STYLES}
      </style>
      <button type="button" aria-pressed={!pros} onClick={() => changer(false)} data-mes-amis>
        Mes amis
      </button>
      <button type="button" aria-pressed={pros} onClick={() => changer(true)} data-mes-pros>
        Mes pros
        {neufs ? <i aria-label={`${neufs} à voir`}>{neufs}</i> : null}
      </button>
    </div>
  );
}

const enBref = (t: TableRecue) => (t.heure ? `Ta table à ${heureEnMots(t.heure)}` : t.neuf ? `Son menu ${menuDeQuand(t.quand)} t’attend` : t.plats[0] ? `${t.plats[0].nom}${t.plats[0].prix ? `, ${t.plats[0].prix}` : ""}` : "Son plat du jour");
export function ListeDesPros({ m, actif, ouvrir, ecrire }: { m: MesPros; actif?: string; ouvrir: (id: string) => void; ecrire: (cle: string, oui: boolean) => void }) {
  const [choisir, setChoisir] = useState(false);
  const aucun = !m.pros.some((p) => p.oui);
  const interrupteurs = (
    <div className="pm-lignes pm-verre">
      {m.pros.map((p) => (
        <button key={p.cle} type="button" role="switch" aria-checked={p.oui} onClick={() => ecrire(p.cle, !p.oui)} data-peut-m-ecrire={p.cle}>
          <Tete nom={p.nom} />
          <span className="mots">
            <b>{p.nom}</b>
            <small>{p.metier}</small>
          </span>
          <span className="pm-inter">
            <i />
          </span>
        </button>
      ))}
    </div>
  );
  return (
    <>
      {m.tables.map((t) => (
        <button key={t.id} type="button" className={`pm-carte-pro pm-verre${t.neuf ? " neuf" : ""}`} aria-current={actif === t.id ? "true" : undefined} onClick={() => ouvrir(t.id)} data-menu-recu={t.id} data-neuf={t.neuf ? "" : undefined}>
          <span className="vue" style={{ backgroundImage: `url("${t.neuf ? "/mini/table/bar.webp" : t.plat}")` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {t.neuf ? <img src="/mini/table/petite-cloche.webp" alt="" /> : null}
          </span>
          <span className="mots">
            <b>{t.commerce}</b>
            <span>{enBref(t)}</span>
            <small>{t.complet && !t.heure ? "Complet" : jusquA(t.quand)}</small>
          </span>
        </button>
      ))}
      {aucun || choisir ? (
        <>
          <h2 className="pm-qui-peut">Qui peut m’écrire ?</h2>
          {interrupteurs}
        </>
      ) : m.tables.length ? null : (
        <p className="pm-sous" role="status" data-rien-des-pros>
          Rien pour l’instant. Leurs menus arriveront ici.
        </p>
      )}
      {aucun ? null : (
        <button type="button" className="pm-pilule b pm-verre pm-regler" onClick={() => setChoisir(!choisir)} aria-expanded={choisir} data-qui-peut-m-ecrire>
          {choisir ? "C’est bon" : "Choisir qui peut m’écrire"}
        </button>
      )}
    </>
  );
}

/** 🛎️ Son menu : la cloche, puis le plat en grand, puis l'heure. */
export function TableDuPro({ t, moi, erreur, retour, vu, prendre }: { t: TableRecue; /** son Mini-moi */ moi: string; erreur: string; retour: () => void; vu: () => void; prendre: (heure: string) => Promise<boolean> }) {
  const [etape, setEtape] = useState<"cloche" | "leve" | "menu">(t.neuf ? "cloche" : "menu");
  const [dit, setDit] = useState<Dit>(null);
  const [grand, setGrand] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const minuteries = useRef<number[]>([]);
  const apres = (ms: number, f: () => void) => void minuteries.current.push(window.setTimeout(f, ms));
  useEffect(() => {
    const m = minuteries.current;
    if (t.neuf) m.push(window.setTimeout(() => setDit({ qui: "pro", texte: "Devine ce que j’ai préparé !" }), 500));
    return () => m.forEach((x) => window.clearTimeout(x));
    // (à l'arrivée seulement)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const lever = () => {
    minuteries.current.forEach((x) => window.clearTimeout(x));
    setDit(null);
    setEtape("leve");
    vu();
    apres(1300, () => {
      setEtape("menu");
      setDit({ qui: "client", texte: "Waouh, j’ai faim !" });
    });
  };
  const choisir = async (heure: string) => {
    setOccupe(true);
    const ok = await prendre(heure);
    setOccupe(false);
    if (!ok) return;
    if (!heure) return setDit({ qui: "client", texte: "Finalement, pas cette fois." });
    setDit({ qui: "client", texte: `J’arrive à ${heureEnMots(heure)} !` });
    apres(1600, () => setDit({ qui: "pro", texte: "Je te garde une table !" }));
  };
  const heures = heuresLibres(t.quand);
  const ferme = !t.heure && (t.complet || !heures.length);
  const choix = t.complet ? [t.heure] : [...new Set([...(t.heure ? [t.heure] : []), ...heures])].sort();
  return (
    <SceneTable
      nom={t.commerce}
      bas={etape === "cloche"}
      lignes={t.plats.length}
      plat={etape === "cloche" ? "" : t.plat}
      pro={t.pro}
      client={moi}
      dit={dit}
      vapeur={etape === "leve"}
      erreur={erreur}
      pose={
        etape === "menu" ? (
          t.menu ? <MenuDebout src={t.menu} lire={() => setGrand(true)} /> : null
        ) : (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={etape === "leve" ? "tb-cloche leve" : "tb-cloche"} src="/mini/table/cloche.webp" alt="" />
            {etape === "cloche" ? <button type="button" className="tb-toucher" onClick={lever} aria-label="Soulever la cloche" data-lever-la-cloche /> : null}
          </>
        )
      }
      tete={
        <>
          <button type="button" className="tb-rond tb-verre" onClick={retour} aria-label="Retour" data-retour-des-pros>
            <Trace t="retour" taille={22} />
          </button>
          <div className="tb-nom tb-verre">
            <span className="tb-visage">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={t.pro} alt="" />
            </span>
            <span>{t.commerce}</span>
          </div>
        </>
      }
    >
      {etape === "menu" ? <LaCarte plats={t.plats} haut /> : null}
      {etape === "leve" ? null : (
        <div className="tb-pied">
          {etape === "cloche" ? (
            <p className="tb-mot" style={{ minHeight: 40 }}>
              Touche la cloche
            </p>
          ) : ferme ? (
            <p className="tb-mot" style={{ minHeight: 40 }} data-ferme>
              {t.complet ? "C’est complet cette fois." : "Les tables de ce service sont prises."}
            </p>
          ) : (
            <>
              <p className="tb-mot" data-ma-table={t.heure || undefined}>
                {t.heure ? `Ta table à ${heureEnMots(t.heure)}` : `Je viens ${t.quand.service === "soir" ? "ce soir " : ""}à…`}
              </p>
              <div className={t.heure ? "tb-heures prise" : "tb-heures"}>
                {choix.map((h) => (
                  <button key={h} type="button" aria-pressed={t.heure === h} disabled={occupe || t.heure === h} onClick={() => void choisir(h)} data-heure={h}>
                    {heureEnMots(h)}
                  </button>
                ))}
                {t.heure ? (
                  <button type="button" disabled={occupe} onClick={() => void choisir("")} data-je-ne-viens-plus>
                    J’annule
                  </button>
                ) : null}
              </div>
            </>
          )}
        </div>
      )}
      {grand ? <MenuEnGrand src={t.menu} fermer={() => setGrand(false)} /> : null}
    </SceneTable>
  );
}

const STYLES = `
.pm-qui-ecrit{display:flex;border-radius:26px;padding:4px;flex:none;margin-bottom:12px}
.pm-qui-ecrit button{flex:1;min-height:44px;border:0;border-radius:22px;background:none;color:#ffffffd9;cursor:pointer;font:800 16px var(--pm-texte),sans-serif;display:flex;align-items:center;justify-content:center;gap:8px}
.pm-qui-ecrit [aria-pressed=true]{background:#ffffff33;color:#fff}
.pm-qui-ecrit i{min-width:22px;height:22px;border-radius:11px;background:#ff4fa3;color:#1c0a14;font:800 14px/22px var(--pm-texte),sans-serif;padding:0 6px;text-align:center}
.pm-carte-pro{width:100%;min-height:98px;border-radius:24px;overflow:hidden;display:flex;align-items:stretch;padding:0;margin-bottom:10px;color:#fff;text-align:left;cursor:pointer;flex:none;font:600 15px/1.25 var(--pm-texte),sans-serif}
.pm-carte-pro .vue{width:118px;flex:none;position:relative;background:50% 60%/cover}
.pm-carte-pro .vue img{position:absolute;left:50%;bottom:9px;transform:translateX(-50%);width:90px;filter:drop-shadow(0 6px 5px #000a)}
.pm-carte-pro .mots{flex:1;min-width:0;padding:10px 14px;display:flex;flex-direction:column;justify-content:center;gap:3px}
.pm-carte-pro b{font-weight:800;font-size:18px;line-height:1.2}
.pm-carte-pro .mots>span{font-weight:700;color:#ffffffe0}.pm-carte-pro.neuf .mots>span{color:#ffe6a8;font-weight:800}
.pm-carte-pro small{font-size:14px;color:#ffffffc7}
.pm .pm-qui-peut{text-align:center;margin:12px 0 10px;font:800 20px/1.15 var(--pm-texte),sans-serif}
.pm-regler{align-self:center;margin-top:14px}
`;
