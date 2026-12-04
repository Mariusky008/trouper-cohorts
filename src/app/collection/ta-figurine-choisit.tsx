"use client";

/**
 * ✨ « TA FIGURINE CHOISIT AVEC TOI » (`docs/univers/choisir-ses-themes.md`, lot T2 ; maquette validée le 4 décembre
 * 2026 : https://claude.ai/artifact/5xmm9xnYLjdZrkhAK7xjiT) — juste après sa figurine, avant le choix de sa pièce.
 *
 * Sa figurine au centre ; les thèmes de la vitrine flottent autour et arrivent un par un. Un toucher : le thème s'envole
 * vers elle et se range dans un des trois ronds sous elle ; elle saute et répond dans une bulle écrite (jamais de voix).
 * Un rond touché le rend. Au troisième : des éclats, et « On y va, ensemble » range ses passions. « Plus tard » laisse
 * passer (Tes passions les redemandera dans Découvrir).
 */
import { useEffect, useRef, useState } from "react";
import { CHOIX_THEMES_NOMBRE, PHRASES_FIGURINE_CHOISIT as P, type IdTheme, type ThemeDecouvrir } from "@/lib/direct/decouvrir";

const ROUTE = "/api/direct/passions";
const ENVOL_MS = 550;

export function TaFigurineChoisit({ figurine, onFini }: { figurine: string | null; onFini: (choisis: boolean) => void }) {
  const [themes, setThemes] = useState<ThemeDecouvrir[] | null>(null);
  const [pris, setPris] = useState<IdTheme[]>([]);
  /** (les thèmes en vol : leur déplacement jusqu'à la figurine) */
  const [vols, setVols] = useState<Partial<Record<IdTheme, { x: number; y: number }>>>({});
  const [dit, setDit] = useState<string>(P.bonjour);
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
      .then((j) => !fini && setThemes((j.themes ?? []).filter((t) => !t.plus)))
      .catch(() => !fini && setThemes([]));
    return () => {
      fini = true;
    };
  }, []);
  // (rien à choisir : on passe)
  useEffect(() => {
    if (themes && !themes.length) onFini(false);
  }, [themes, onFini]);

  const dire = (mot: string) => {
    setDit(mot);
    setSaut((n) => n + 1);
  };

  const prendre = (t: ThemeDecouvrir, el: HTMLElement) => {
    if (pris.includes(t.id) || occupe) return;
    if (pris.length >= CHOIX_THEMES_NOMBRE) return dire(P.trop);
    const a = el.getBoundingClientRect();
    const b = cible.current?.getBoundingClientRect();
    const x = b ? b.left + b.width / 2 - (a.left + a.width / 2) : 0;
    const y = b ? b.top + b.height / 2 - (a.top + a.height / 2) : 200;
    setVols((v) => ({ ...v, [t.id]: { x, y } }));
    const l = [...pris, t.id];
    setPris(l);
    dire(l.length === CHOIX_THEMES_NOMBRE ? P.parfait : (P.reactions[t.id] ?? P.parfait));
  };

  const rendre = (id: IdTheme) => {
    const t = themes?.find((x) => x.id === id);
    setPris((l) => l.filter((x) => x !== id));
    setVols((v) => {
      const n = { ...v };
      delete n[id];
      return n;
    });
    if (t) dire(P.oublie(t.court));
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
    onFini(true);
  };

  const pret = pris.length === CHOIX_THEMES_NOMBRE;
  return (
    <div className="tfc" role="dialog" aria-modal="true" aria-label={P.titre} data-figurine-choisit>
      <div className="tfc-haut">
        <p className="tfc-sur">{P.sur}</p>
        <h1>{P.titre}</h1>
        <button type="button" className="tfc-tard" onClick={() => onFini(false)} data-plus-tard>
          {P.plusTard}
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
        <div ref={cible} key={`f${saut}`} className={`tfc-figurine${saut ? " saute" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {figurine ? <img src={figurine} alt="" /> : <span className="tfc-sans" aria-hidden="true" />}
        </div>
        <div className="tfc-ronds">
          {Array.from({ length: CHOIX_THEMES_NOMBRE }, (_, k) => {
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
            {occupe ? "…" : P.go}
          </button>
        ) : (
          <p className="tfc-reste">{P.reste(pris.length)}</p>
        )}
      </div>
      <style>{STYLES}</style>
    </div>
  );
}

const STYLES = `
.tfc{position:fixed;inset:0;z-index:80;display:flex;flex-direction:column;overflow:hidden;padding:calc(18px + env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) calc(16px + env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));background:radial-gradient(120% 70% at 50% 100%,#3a1830 0%,#1c1411 45%,#120c09 100%);color:#FFF4E6;font-family:var(--font-clikme),Poppins,system-ui,-apple-system,sans-serif}
.tfc-haut{position:relative;display:flex;flex-direction:column;gap:4px;max-width:480px;width:100%;margin:0 auto;animation:tfc-monte .6s ease-out both}
.tfc-sur{margin:0;font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#F5A23A}
.tfc h1{margin:0;padding-right:84px;font-size:28px;font-weight:900;line-height:1.05;letter-spacing:-.01em;text-transform:uppercase}
.tfc-tard{position:absolute;top:-6px;right:0;min-height:44px;padding:0 6px;border:0;background:none;color:#cdb8a4;font:inherit;font-weight:700;font-size:14px;cursor:pointer}
.tfc-nuage{flex:1 1 auto;min-height:0;display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:10px 8px;max-width:480px;width:100%;margin:10px auto 0}
.tfc-theme{display:inline-flex;align-items:center;gap:8px;height:48px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,196,140,.22);background:rgba(38,27,22,.92);box-shadow:0 8px 22px rgba(0,0,0,.35);color:#FFF4E6;font:inherit;font-weight:800;font-size:14px;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;animation:tfc-arrive .5s ease-out var(--d) both,tfc-flotte var(--f) ease-in-out calc(var(--d) + .6s) infinite;transition:transform ${ENVOL_MS}ms cubic-bezier(.5,-0.4,.7,1),opacity ${ENVOL_MS}ms}
.tfc-theme:active{scale:.94}
.tfc-theme.part{animation:none;opacity:0;pointer-events:none}
.tfc-e{font-family:var(--emoji),"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;font-size:20px;line-height:1}
.tfc-scene{position:relative;flex:none;display:flex;flex-direction:column;align-items:center;gap:10px;padding-top:6px}
.tfc-bulle{position:relative;z-index:2;max-width:320px;margin:0;padding:12px 16px;border-radius:20px 20px 20px 6px;background:#FFF4E6;color:#120c09;font-weight:800;font-size:14px;line-height:1.35;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.4);animation:tfc-bulle .35s ease-out both}
.tfc-halo{position:absolute;left:50%;top:40%;width:240px;height:240px;margin-left:-120px;border-radius:50%;background:radial-gradient(circle,rgba(255,46,154,.45),transparent 65%);animation:tfc-halo 2.6s ease-in-out infinite;pointer-events:none}
.tfc-figurine{position:relative;z-index:1;height:min(26vh,190px);display:flex;align-items:flex-end;justify-content:center}
.tfc-figurine.saute{animation:tfc-saut .55s ease-out both}
.tfc-figurine img{height:100%;width:auto;filter:drop-shadow(0 12px 18px rgba(0,0,0,.45))}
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
@media (prefers-reduced-motion:reduce){.tfc *{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
`;
