"use client";

/**
 * ✨ « TA FIGURINE CHOISIT AVEC TOI » (`docs/univers/choisir-ses-themes.md`, lot T2 ; maquette validée le 4 décembre
 * 2026 : https://claude.ai/artifact/5xmm9xnYLjdZrkhAK7xjiT) — juste après sa figurine, avant le choix de sa pièce.
 *
 * Sa figurine au centre ; les thèmes de la vitrine flottent autour et arrivent un par un. Un toucher : le thème s'envole
 * vers elle et se range dans un des trois ronds sous elle ; elle saute et répond dans une bulle écrite (jamais de voix).
 * Un rond touché le rend. Au troisième : des éclats, et « On y va, ensemble » range ses passions. « Plus tard » laisse
 * passer (Tes passions les redemandera dans Découvrir).
 *
 * ✨ Lot R6 (maquette validée le 5 décembre 2026, https://claude.ai/artifact/SNsVfsb5xFXwCPd457v7cT#r6) : sa vraie
 * figurine entière (`FigurineQuiReagit`), qui saute et change de tête à chaque thème ; puis, à l'inscription, cinq
 * secondes « Ton fil, à ton goût » (les vraies vidéos du jour de ses thèmes, elle au bord y réagit) avant « Tes camps ».
 * En y revenant (`retour` : « Mes passions », « ✎ Tes passions »), le même écran avec ses passions déjà rangées, de 3 à 5,
 * tous les thèmes, sans « Ta figurine est née » ni le fil ; « Tes chaînes, ta passion à toi » restent à un toucher.
 */
import { useEffect, useRef, useState } from "react";
import { CHOIX_THEMES_NOMBRE, PASSIONS_MAX, PASSIONS_MIN, PHRASES_FIGURINE_CHOISIT as P, type IdTheme, type ThemeDecouvrir } from "@/lib/direct/decouvrir";
import type { ExpressionFigurine } from "@/lib/direct/expressions-figurine";
import { FigurineQuiReagit, TETE_DU_THEME, useMaVivante } from "./figurine-qui-reagit";

const ROUTE = "/api/direct/passions";
const ENVOL_MS = 550;

export function TaFigurineChoisit({
  figurine,
  onFini,
  retour,
  onReglages,
}: {
  figurine: string | null;
  onFini: (choisis: boolean, passions?: IdTheme[]) => void;
  /** ✨ (lot R6) en y revenant : ses passions d'aujourd'hui (de 3 à 5, tous les thèmes) */
  retour?: IdTheme[];
  /** (en y revenant) « Tes chaînes, ta passion à toi » */
  onReglages?: () => void;
}) {
  const max = retour ? PASSIONS_MAX : CHOIX_THEMES_NOMBRE;
  const min = retour ? PASSIONS_MIN : CHOIX_THEMES_NOMBRE;
  const [themes, setThemes] = useState<ThemeDecouvrir[] | null>(null);
  const [pris, setPris] = useState<IdTheme[]>(() => (retour ?? []).slice(0, PASSIONS_MAX));
  /** (les thèmes en vol : leur déplacement jusqu'à la figurine ; ceux déjà rangés n'ont pas à voler) */
  const [vols, setVols] = useState<Partial<Record<IdTheme, { x: number; y: number }>>>(() => Object.fromEntries((retour ?? []).map((id) => [id, { x: 0, y: 0 }])));
  const [dit, setDit] = useState<string>(retour ? P.bonjourRetour(PASSIONS_MIN, PASSIONS_MAX) : P.bonjour);
  const [tete, setTete] = useState<ExpressionFigurine | null>(retour ? "sourire" : null);
  const [fil, setFil] = useState(false);
  const vivante = useMaVivante();
  const [saut, setSaut] = useState(0);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  const cible = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let fini = false;
    fetch(ROUTE, { cache: "no-store" })
      .then(async (r) =>
        r.ok
          ? ((await r.json().catch(() => ({}))) as {
              themes?: ThemeDecouvrir[];
            })
          : {},
      )
      .then((j) => !fini && setThemes((j.themes ?? []).filter((t) => retour || !t.plus)))
      .catch(() => !fini && setThemes([]));
    return () => {
      fini = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // (rien à choisir : on passe)
  useEffect(() => {
    if (themes && !themes.length) onFini(false);
  }, [themes, onFini]);

  const dire = (mot: string, e: ExpressionFigurine | null = null) => {
    setDit(mot);
    setTete(e);
    setSaut((n) => n + 1);
  };

  const prendre = (t: ThemeDecouvrir, el: HTMLElement) => {
    if (pris.includes(t.id) || occupe) return;
    if (pris.length >= max) return dire(retour ? P.trop5(max) : P.trop, "bof");
    const a = el.getBoundingClientRect();
    const b = cible.current?.getBoundingClientRect();
    const x = b ? b.left + b.width / 2 - (a.left + a.width / 2) : 0;
    const y = b ? b.top + b.height / 2 - (a.top + a.height / 2) : 200;
    setVols((v) => ({ ...v, [t.id]: { x, y } }));
    const l = [...pris, t.id];
    setPris(l);
    dire(l.length === max || (!retour && l.length === CHOIX_THEMES_NOMBRE) ? P.parfait : (P.reactions[t.id] ?? P.parfait), l.length === max ? "rire" : (TETE_DU_THEME[t.id] ?? "sourire"));
  };

  const rendre = (id: IdTheme) => {
    const t = themes?.find((x) => x.id === id);
    setPris((l) => l.filter((x) => x !== id));
    setVols((v) => {
      const n = { ...v };
      delete n[id];
      return n;
    });
    if (t) dire(P.oublie(t.court), "bof");
  };

  const valider = async () => {
    setOccupe(true);
    setErreur("");
    const ok = await fetch(ROUTE, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ passions: pris }),
    })
      .then((r) => r.ok)
      .catch(() => false);
    setOccupe(false);
    if (!ok) return setErreur(P.erreur);
    // (à l'inscription, cinq secondes de son fil avant « Tes camps » ; en y revenant, rien)
    if (retour || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return onFini(true, pris);
    setFil(true);
  };

  const pret = pris.length >= min && pris.length <= max;
  if (fil) return <TonFil vivante={vivante} figurine={figurine} themes={pris} onFini={() => onFini(true)} />;
  return (
    <div className="tfc" role="dialog" aria-modal="true" aria-label={P.titre} data-figurine-choisit>
      <div className="tfc-haut">
        <p className="tfc-sur">{retour ? P.surRetour : P.sur}</p>
        <h1>{P.titre}</h1>
        <button type="button" className="tfc-tard" onClick={() => onFini(false)} data-plus-tard>
          {retour ? P.fermer : P.plusTard}
        </button>
      </div>

      <div className="tfc-nuage">
        {(themes ?? []).map((t, i) => {
          const vol = vols[t.id];
          return (
            <button
              key={t.id}
              type="button"
              className={`tfc-theme${vol ? " part" : ""}`}
              data-theme={t.id}
              aria-pressed={Boolean(vol)}
              tabIndex={vol ? -1 : 0}
              onClick={(e) => prendre(t, e.currentTarget)}
              style={
                {
                  "--r": `${(i % 2 ? 1 : -1) * (2 + (i % 3))}deg`,
                  "--d": `${i * 70}ms`,
                  "--f": `${2.8 + (i % 3) * 0.4}s`,
                  ...(vol
                    ? {
                        transform: `translate(${vol.x}px,${vol.y}px) scale(.15) rotate(40deg)`,
                      }
                    : {}),
                } as React.CSSProperties
              }
            >
              <span className="tfc-e" aria-hidden="true">
                {t.e}
              </span>
              {t.nom}
            </button>
          );
        })}
      </div>

      <div className="tfc-scene">
        <p key={`b${saut}`} className="tfc-bulle" role="status" data-bulle>
          {dit}
        </p>
        <div className="tfc-halo" aria-hidden="true" />
        {pret && (
          <div className="tfc-eclats" aria-hidden="true">
            {Array.from({ length: 14 }, (_, i) => {
              const a = (i / 14) * Math.PI * 2;
              return (
                <i
                  key={i}
                  style={
                    {
                      "--dx": `${Math.round(Math.cos(a) * 150)}px`,
                      "--dy": `${Math.round(Math.sin(a) * 130 - 40)}px`,
                      background: ["#FF2E9A", "#F5A23A", "#F6B54B", "#FFF4E6"][i % 4],
                      borderRadius: i % 2 ? 2 : "50%",
                    } as React.CSSProperties
                  }
                />
              );
            })}
          </div>
        )}
        <div ref={cible} key={`f${saut}`} className={`tfc-figurine${saut ? " saute" : ""}${vivante ? " vivante" : ""}`} data-tete-figurine={vivante ? (tete ?? "neutre") : undefined}>
          {vivante || figurine ? <FigurineQuiReagit vivante={vivante} image={figurine} e={tete} hauteur={190} /> : <span className="tfc-sans" aria-hidden="true" />}
        </div>
        <div className="tfc-ronds">
          {Array.from({ length: max }, (_, k) => {
            const id = pris[k];
            const t = id ? themes?.find((x) => x.id === id) : undefined;
            return t ? (
              <button key={t.id} type="button" className="tfc-rond plein" aria-label={P.retirer(t.nom)} onClick={() => rendre(t.id)} style={{ animationDelay: `${ENVOL_MS - 150}ms` }} data-rond={t.id}>
                {t.e}
              </button>
            ) : (
              <span key={`l${k}`} className="tfc-rond" aria-label={P.libre} />
            );
          })}
        </div>
      </div>

      <div className="tfc-bas">
        {erreur && (
          <p className="tfc-erreur" role="alert">
            {erreur}
          </p>
        )}
        {pret ? (
          <button type="button" className="tfc-go" disabled={occupe} onClick={() => void valider()} data-go>
            {occupe ? "…" : retour ? P.garder : P.go}
          </button>
        ) : (
          <p className="tfc-reste">{retour ? P.resteRetour(pris.length, min, max) : P.reste(pris.length)}</p>
        )}
        {retour && onReglages && (
          <button type="button" className="tfc-reglages" onClick={onReglages} data-reglages-passions>
            {P.reglages}
          </button>
        )}
      </div>
      <style>{STYLES}</style>
    </div>
  );
}

/**
 * ✨ (lot R6) « Ton fil, à ton goût » : cinq secondes, sans rien à toucher (un toucher passe) — les vraies vidéos du jour
 * de ses thèmes défilent, sa figurine au bord y réagit déjà, comme dans la démo.
 */
const FIL_MS = 5000;
const TETES_FIL: readonly ExpressionFigurine[] = ["rire", "surprise", "bof"];
function TonFil({ vivante, figurine, themes, onFini }: { vivante: ReturnType<typeof useMaVivante>; figurine: string | null; themes: IdTheme[]; onFini: () => void }) {
  const [videos, setVideos] = useState<{ id: string; titre: string }[]>([]);
  const [k, setK] = useState(0);
  const fin = useRef(onFini);
  useEffect(() => {
    fin.current = onFini;
  });
  useEffect(() => {
    let fini = false;
    void fetch("/api/direct/fil-videos", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { fil?: { cartes?: { id: string; titre: string; theme: IdTheme }[] } } | null) => {
        if (fini) return;
        const l = j?.fil?.cartes ?? [];
        // (une par thème choisi d'abord, puis les autres)
        const une = themes.map((t) => l.find((c) => c.theme === t)).filter((c): c is { id: string; titre: string; theme: IdTheme } => Boolean(c));
        setVideos([...une, ...l.filter((c) => !une.includes(c))].slice(0, 3).map((c) => ({ id: c.id, titre: c.titre })));
      })
      .catch(() => undefined);
    const t0 = window.setTimeout(() => fin.current(), FIL_MS);
    const pas = window.setInterval(() => setK((x) => x + 1), Math.round(FIL_MS / 3));
    return () => {
      fini = true;
      window.clearTimeout(t0);
      window.clearInterval(pas);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const i = Math.min(k, 2);
  const v = videos.length ? videos[i % videos.length] : null;
  return (
    <button type="button" className="tfc tfc-fil" aria-label={P.fil} data-ton-fil onClick={() => fin.current()}>
      <span className="tfc-sur">{P.fil}</span>
      <small className="tfc-fil-sous">{P.filSous}</small>
      <span className="tfc-fil-ecran">
        {v ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={v.id} src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" draggable={false} data-video-fil={v.id} />
        ) : (
          <span className="tfc-fil-vide" />
        )}
        {v && <b className="tfc-fil-titre">{v.titre}</b>}
      </span>
      <span className="tfc-fil-elle">
        <span key={`r${i}`} className="tfc-fil-bulle">
          {P.filReagit[i]}
        </span>
        <FigurineQuiReagit vivante={vivante} image={figurine} e={TETES_FIL[i]} hauteur={150} />
      </span>
      <span className="tfc-fil-barre" aria-hidden="true">
        <i style={{ animationDuration: `${FIL_MS}ms` }} />
      </span>
      <style>{STYLES}</style>
    </button>
  );
}

const STYLES = `
.tfc{position:fixed;inset:0;z-index:80;display:flex;flex-direction:column;overflow:hidden;padding:calc(18px + env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) calc(16px + env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));background:radial-gradient(120% 70% at 50% 100%,#3a1830 0%,#1c1411 45%,#120c09 100%);color:#FFF4E6;font-family:var(--font-clikme),Poppins,system-ui,-apple-system,sans-serif}
.tfc-haut{position:relative;display:flex;flex-direction:column;gap:4px;max-width:480px;width:100%;margin:0 auto;animation:tfc-monte .6s ease-out both}
.tfc-sur{margin:0;font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#F5A23A}
.tfc h1{margin:0;padding-right:84px;font-size:28px;font-weight:900;line-height:1.05;letter-spacing:-.01em;text-transform:uppercase}
.tfc-tard{position:absolute;top:-6px;right:0;min-height:44px;padding:0 6px;border:0;background:none;color:#cdb8a4;font:inherit;font-weight:700;font-size:14px;cursor:pointer}
.tfc-nuage{flex:1 1 auto;min-height:0;display:flex;flex-wrap:wrap;align-content:safe center;justify-content:center;gap:10px 8px;max-width:480px;width:100%;margin:10px auto 0}
.tfc-theme{display:inline-flex;align-items:center;gap:8px;height:48px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,196,140,.22);background:rgba(38,27,22,.92);box-shadow:0 8px 22px rgba(0,0,0,.35);color:#FFF4E6;font:inherit;font-weight:800;font-size:14px;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;animation:tfc-arrive .5s ease-out var(--d) both,tfc-flotte var(--f) ease-in-out calc(var(--d) + .6s) infinite;transition:transform ${ENVOL_MS}ms cubic-bezier(.5,-0.4,.7,1),opacity ${ENVOL_MS}ms}
.tfc-theme:active{scale:.94}
.tfc-theme.part{animation:none;opacity:0;pointer-events:none}
/* (🐞 l'audit du 18 décembre 2026, B19 : sur un petit écran, les thèmes débordaient sur le titre) */
@media (max-height:760px){.tfc-nuage{gap:6px 6px;margin-top:6px}.tfc-theme{height:40px;padding:0 12px;font-size:13px;gap:6px}}
@media (max-height:700px){.tfc-scene{zoom:.75}.tfc-nuage{position:relative;z-index:3}}
.tfc-e{font-family:var(--emoji),"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;font-size:20px;line-height:1}
.tfc-scene{position:relative;flex:none;display:flex;flex-direction:column;align-items:center;gap:10px;padding-top:6px}
.tfc-bulle{position:relative;z-index:2;max-width:320px;margin:0;padding:12px 16px;border-radius:20px 20px 20px 6px;background:#FFF4E6;color:#120c09;font-weight:800;font-size:14px;line-height:1.35;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.4);animation:tfc-bulle .35s ease-out both}
.tfc-halo{position:absolute;left:50%;top:40%;width:240px;height:240px;margin-left:-120px;border-radius:50%;background:radial-gradient(circle,rgba(255,46,154,.45),transparent 65%);animation:tfc-halo 2.6s ease-in-out infinite;pointer-events:none}
.tfc-figurine{position:relative;z-index:1;height:min(26vh,190px);display:flex;align-items:flex-end;justify-content:center}
.tfc-figurine.saute{animation:tfc-saut .55s ease-out both}
.tfc-figurine>img{height:100%;width:auto;filter:drop-shadow(0 12px 18px rgba(0,0,0,.45))}
.tfc-figurine .fvv{filter:drop-shadow(0 12px 18px rgba(0,0,0,.45))}
.tfc-reglages{min-height:44px;border:0;background:none;color:#F5A23A;font:inherit;font-weight:800;font-size:13.5px;cursor:pointer}
.tfc-sans{width:110px;height:100%;border-radius:55px 55px 18px 18px;background:linear-gradient(#f3c9a4 0 45%,#FF2E9A 45%)}
.tfc-eclats{position:absolute;left:50%;top:55%;width:0;height:0;z-index:3;pointer-events:none}
.tfc-eclats i{position:absolute;width:9px;height:9px;animation:tfc-eclat 1s ease-out both}
.tfc-ronds{display:flex;gap:14px}
.tfc-rond{width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2px dashed rgba(255,196,140,.3);background:rgba(255,244,230,.05);color:#FFF4E6;font-family:var(--emoji),"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;font-size:24px}
.tfc-rond.plein{border:2px solid #FF2E9A;background:#3a1830;cursor:pointer;animation:tfc-pop .45s ease-out both}
.tfc-bas{flex:none;display:flex;flex-direction:column;align-items:stretch;gap:8px;max-width:480px;width:100%;margin:14px auto 0;min-height:54px}
.tfc-reste{margin:0;text-align:center;font-weight:700;font-size:13px;color:#cdb8a4;line-height:54px}
.tfc-erreur{margin:0;text-align:center;font-weight:700;font-size:13.5px;color:#ff9aa6}
.tfc-go{height:54px;border:0;border-radius:999px;background:#FF2E9A;color:#FFF4E6;font:inherit;font-weight:900;font-size:16px;box-shadow:0 12px 30px rgba(255,46,154,.45);cursor:pointer;animation:tfc-monte .5s ease-out both}
.tfc-go:disabled{opacity:.6}
@keyframes tfc-arrive{from{opacity:0;transform:translateY(40px) scale(.4)}to{opacity:1;transform:none}}
@keyframes tfc-flotte{0%,100%{translate:0 0;rotate:var(--r)}50%{translate:0 -7px;rotate:calc(var(--r) * -1)}}
@keyframes tfc-saut{0%,100%{transform:none}30%{transform:translateY(-22px) scale(1.06)}60%{transform:translateY(0) scale(.97,1.03)}}
@keyframes tfc-bulle{from{opacity:0;transform:translateY(8px) scale(.85)}to{opacity:1;transform:none}}
@keyframes tfc-pop{0%{transform:scale(0)}70%{transform:scale(1.25)}100%{transform:scale(1)}}
@keyframes tfc-eclat{from{opacity:1;transform:translate(0,0)}to{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.4)}}
@keyframes tfc-monte{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:none}}
@keyframes tfc-halo{0%,100%{opacity:.55;transform:scale(1)}50%{opacity:.9;transform:scale(1.08)}}
.tfc-fil{border:0;font:inherit;text-align:center;align-items:center;justify-content:flex-start;gap:6px;cursor:pointer}
.tfc-fil-sous{font-size:13px;color:#cdb8a4}
.tfc-fil-ecran{position:relative;display:block;width:min(100%,420px);aspect-ratio:9/14;margin-top:10px;border-radius:24px;overflow:hidden;background:#000;box-shadow:0 20px 50px rgba(0,0,0,.5)}
.tfc-fil-ecran img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;animation:tfc-fil-glisse .45s ease-out both}
.tfc-fil-vide{position:absolute;inset:0;background:linear-gradient(160deg,#3a1830,#120c09)}
.tfc-fil-titre{position:absolute;left:14px;right:14px;top:14px;font-size:16px;font-weight:900;text-align:left;text-shadow:0 2px 10px rgba(0,0,0,.8)}
.tfc-fil-elle{position:absolute;right:max(10px,env(safe-area-inset-right));bottom:calc(60px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none}
.tfc-fil-elle>img,.tfc-fil-elle .fvv{filter:drop-shadow(0 10px 16px rgba(0,0,0,.6))}
.tfc-fil-bulle{padding:8px 12px;border-radius:16px 16px 4px 16px;background:#FFF4E6;color:#120c09;font-weight:900;font-size:15px;animation:tfc-bulle .3s ease-out both}
.tfc-fil-barre{position:absolute;left:16px;right:16px;bottom:calc(18px + env(safe-area-inset-bottom));height:4px;border-radius:2px;background:rgba(255,244,230,.2);overflow:hidden}
.tfc-fil-barre i{display:block;height:100%;background:#FF2E9A;transform-origin:0 50%;animation:tfc-fil-temps linear both}
@keyframes tfc-fil-glisse{from{opacity:0;transform:translateY(30px) scale(1.04)}to{opacity:1;transform:none}}
@keyframes tfc-fil-temps{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@media (prefers-reduced-motion:reduce){.tfc *{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
`;
