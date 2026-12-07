"use client";

/**
 * 🏅 « TES CAMPS » : TON SPORT, TES IDOLES, TON SON (`docs/univers/choisir-ses-themes.md`, lot T3 ; maquette validée le
 * 4 décembre 2026 : https://claude.ai/artifact/5xmm9xnYLjdZrkhAK7xjiT) — juste après « Ta figurine choisit avec toi ».
 *
 * Sa figurine en haut, qui commente chaque choix dans une bulle écrite ; « Mes camps » à côté d'elle se remplit. Son
 * sport (deux au plus, ou écrit), puis son équipe ou son joueur ; « ⭐ Qui tu suis ? » (créateurs, artistes, sportifs) ;
 * son son. Une idole touchée : on suit sa chaîne YouTube officielle (« Mes chaînes », 10 au plus) ; touchée de nouveau,
 * on ne la suit plus. « Écris un nom » : son nom, son @nom ou le lien de sa chaîne. « Passer » est toujours là.
 */
import { useEffect, useState } from "react";
import type { ExpressionFigurine } from "@/lib/direct/expressions-figurine";
import { FigurineQuiReagit, useMaVivante } from "./figurine-qui-reagit";
import { FAMILLES, PERSONNALITES, PHRASES_EQUIPES as P, SPORTS, SPORTS_MAX, STYLES, artistesPour, initiales, sportDe, type FamilleIdoles, type Idole } from "@/lib/direct/mes-equipes";
import type { ChaineSuivie } from "@/lib/direct/chaines";

const CHAINES = "/api/direct/chaines";
const PASSIONS = "/api/direct/passions";

type Reponse = {
  ok: boolean;
  j: { chaine?: ChaineSuivie; chaines?: ChaineSuivie[]; error?: string };
};
const poster = (url: string, corps: unknown): Promise<Reponse> =>
  fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(corps),
  })
    .then(async (r) => ({
      ok: r.ok,
      j: (await r.json().catch(() => ({}))) as Reponse["j"],
    }))
    .catch(() => ({ ok: false, j: { error: P.erreur } }));

export function TesEquipes({ figurine: donnee, onFini }: { figurine?: string | null; onFini: () => void }) {
  // (🏅 lot T5 : ouvert depuis « Tes passions », sa figurine est demandée ici)
  const [figurine, setFigurine] = useState<string | null>(donnee ?? null);
  const [sports, setSports] = useState<string[]>([]);
  const [styles, setStyles] = useState<string[]>([]);
  const [famille, setFamille] = useState<FamilleIdoles>("Créateurs");
  const [suivies, setSuivies] = useState<ChaineSuivie[]>([]);
  /** (les idoles touchées, par leur chaîne, le temps que YouTube réponde) */
  const [enCours, setEnCours] = useState<string[]>([]);
  const [dit, setDit] = useState<string>(P.bonjour);
  const [saut, setSaut] = useState(0);
  const [autreSport, setAutreSport] = useState<string | null>(null);
  const [nom, setNom] = useState("");
  const [occupe, setOccupe] = useState(false);

  useEffect(() => {
    if (donnee !== undefined) return;
    let fini = false;
    void fetch("/api/direct/ma-piece", { cache: "no-store" })
      .then(async (r) => (r.ok ? ((await r.json().catch(() => ({}))) as { maison?: { figurine?: { src?: string } | null } }) : {}))
      .then((j) => !fini && setFigurine(j.maison?.figurine?.src ?? null))
      .catch(() => undefined);
    return () => {
      fini = true;
    };
  }, [donnee]);
  // (ce qu'il a déjà choisi : son sport, son son)
  useEffect(() => {
    let fini = false;
    void fetch(PASSIONS, { cache: "no-store" })
      .then(async (r) => (r.ok ? ((await r.json().catch(() => ({}))) as { equipes?: { sports?: string[]; styles?: string[] } }) : {}))
      .then((j) => {
        if (fini || !j.equipes) return;
        setSports((l) => (l.length ? l : (j.equipes?.sports ?? [])));
        setStyles((l) => (l.length ? l : (j.equipes?.styles ?? [])));
      })
      .catch(() => undefined);
    return () => {
      fini = true;
    };
  }, []);
  useEffect(() => {
    let fini = false;
    void fetch(CHAINES, { cache: "no-store" })
      .then(async (r) => (r.ok ? ((await r.json().catch(() => ({}))) as { chaines?: ChaineSuivie[] }) : {}))
      .then((j) => !fini && setSuivies(j.chaines ?? []))
      .catch(() => undefined);
    return () => {
      fini = true;
    };
  }, []);

  // (✨ lot R6 : sa vraie figurine change de tête avec ce qu'elle dit)
  const [tete, setTete] = useState<ExpressionFigurine | null>("sourire");
  const vivante = useMaVivante();
  const dire = (mot: string, e: ExpressionFigurine | null = "sourire") => {
    setDit(mot);
    setTete(e);
    setSaut((n) => n + 1);
  };

  const basculerSport = (cle: string) => {
    if (sports.includes(cle)) return setSports((l) => l.filter((x) => x !== cle));
    if (sports.length >= SPORTS_MAX) return;
    setSports((l) => [...l, cle]);
    dire(P.reactionSport(sportDe(cle)?.nom ?? cle), "surprise");
  };

  const suivie = (chaine: string) => suivies.some((c) => c.id === chaine);
  const basculerIdole = async (i: Idole) => {
    if (enCours.includes(i.chaine)) return;
    setEnCours((l) => [...l, i.chaine]);
    if (suivie(i.chaine)) {
      const r = await poster(CHAINES, {
        action: "ne-plus-suivre",
        id: i.chaine,
      });
      if (r.ok) {
        setSuivies(r.j.chaines ?? suivies.filter((c) => c.id !== i.chaine));
        dire(P.reactionRetire, "bof");
      } else dire(r.j.error || P.erreur);
    } else {
      const r = await poster(CHAINES, { action: "suivre", lien: i.chaine });
      if (r.ok) {
        setSuivies(r.j.chaines ?? suivies);
        dire(P.reactionSuivi(i.nom));
      } else dire(r.j.error || P.erreur);
    }
    setEnCours((l) => l.filter((x) => x !== i.chaine));
  };

  const suivreNom = async () => {
    const t = nom.trim();
    if (!t || occupe) return;
    setOccupe(true);
    const r = await poster(CHAINES, { action: "suivre", nom: t });
    setOccupe(false);
    if (!r.ok) return dire(r.j.error || P.erreur);
    setNom("");
    setSuivies(r.j.chaines ?? suivies);
    dire(P.reactionSuivi(r.j.chaine?.nom ?? t));
  };

  const ajouterSport = () => {
    const t = (autreSport ?? "").trim();
    if (!t || sports.length >= SPORTS_MAX) return;
    setSports((l) => [...l, t]);
    setAutreSport(null);
    dire(P.reactionSport(t));
  };

  const basculerStyle = (s: string) => {
    if (styles.includes(s)) return setStyles((l) => l.filter((x) => x !== s));
    setStyles((l) => [...l, s]);
    dire(P.reactionStyle(s), "rire");
  };

  const valider = async () => {
    setOccupe(true);
    const r = await poster(PASSIONS, { action: "equipes", sports, styles });
    setOccupe(false);
    if (!r.ok) return dire(r.j.error || P.erreur);
    onFini();
  };

  const rond = (i: Idole) => {
    const image = suivies.find((c) => c.id === i.chaine)?.image;
    const on = suivie(i.chaine);
    return (
      <button
        key={`${i.chaine}${i.nom}`}
        type="button"
        className={`teq-idole${on ? " on" : ""}`}
        aria-pressed={on}
        disabled={enCours.includes(i.chaine)}
        onClick={() => void basculerIdole(i)}
        data-idole={i.chaine}
      >
        <span className="teq-rond">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {image ? <img src={image} alt="" /> : initiales(i.nom)}
        </span>
        <span className="teq-nom">{i.nom}</span>
      </button>
    );
  };

  const idolesFamille = famille === "Artistes" ? artistesPour(styles) : PERSONNALITES[famille];
  return (
    <div className="teq" role="dialog" aria-modal="true" aria-label={P.titre} data-tes-equipes>
      <div className="teq-haut">
        <div key={`f${saut}`} className={`teq-fig${saut ? " saute" : ""}${vivante ? " vivante" : ""}`} data-tete-figurine={vivante ? (tete ?? "neutre") : undefined}>
          {vivante ? (
            <FigurineQuiReagit vivante={vivante} image={figurine} e={tete} hauteur={150} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            figurine && <img src={figurine} alt="" />
          )}
        </div>
        <div className="teq-cote">
          <p key={`b${saut}`} className="teq-bulle" role="status" data-bulle>
            {dit}
          </p>
          <div className="teq-camps" data-mes-camps>
            <span>{P.mesCamps}</span>
            {suivies.slice(-6).map((c) => (
              <i key={c.id} className="teq-pris" title={c.nom}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c.image ? <img src={c.image} alt="" /> : initiales(c.nom)}
              </i>
            ))}
          </div>
        </div>
      </div>

      <div className="teq-corps">
        <h1>{P.titre}</h1>

        <section className="teq-bloc" aria-label={P.sport}>
          <h2>{P.sport}</h2>
          <div className="teq-rang">
            {SPORTS.map((s) => (
              <button
                key={s.cle}
                type="button"
                className={`teq-puce${sports.includes(s.cle) ? " on" : ""}`}
                aria-pressed={sports.includes(s.cle)}
                onClick={() => basculerSport(s.cle)}
                data-sport={s.cle}
              >
                {s.e} {s.nom}
              </button>
            ))}
            {sports
              .filter((x) => !sportDe(x))
              .map((x) => (
                <button key={x} type="button" className="teq-puce on" aria-pressed onClick={() => setSports((l) => l.filter((y) => y !== x))}>
                  {x}
                </button>
              ))}
            {autreSport === null && sports.length < SPORTS_MAX && (
              <button type="button" className="teq-puce ajout" onClick={() => setAutreSport("")} data-autre-sport>
                {P.autreSport}
              </button>
            )}
          </div>
          {autreSport !== null && (
            <form
              className="teq-champ"
              onSubmit={(e) => {
                e.preventDefault();
                ajouterSport();
              }}
            >
              <input autoFocus value={autreSport} maxLength={30} onChange={(e) => setAutreSport(e.target.value)} placeholder={P.champSport} aria-label={P.autreSport} />
              <button type="submit" disabled={!autreSport.trim()}>
                OK
              </button>
            </form>
          )}
          {sports.map((cle) => {
            const s = sportDe(cle);
            return s ? (
              <div key={cle} className="teq-sous">
                <h3>{P.equipe(s.nom)}</h3>
                <div className="teq-rang">{s.idoles.map(rond)}</div>
              </div>
            ) : null;
          })}
        </section>

        <section className="teq-bloc" aria-label={P.quiTuSuis}>
          <h2>{P.quiTuSuis}</h2>
          <div className="teq-familles">
            {FAMILLES.map((f) => (
              <button key={f} type="button" className={`teq-famille${famille === f ? " on" : ""}`} aria-pressed={famille === f} onClick={() => setFamille(f)}>
                {f}
              </button>
            ))}
          </div>
          <div className="teq-rang">{idolesFamille.map(rond)}</div>
          <form
            className="teq-champ"
            onSubmit={(e) => {
              e.preventDefault();
              void suivreNom();
            }}
          >
            <input value={nom} maxLength={300} onChange={(e) => setNom(e.target.value)} placeholder={P.champNom} aria-label={P.ecrisUnNom} data-ecris-un-nom />
            <button type="submit" disabled={occupe || !nom.trim()}>
              {P.suivre}
            </button>
          </form>
        </section>

        <section className="teq-bloc" aria-label={P.son}>
          <h2>{P.son}</h2>
          <div className="teq-rang">
            {STYLES.map((s) => (
              <button key={s} type="button" className={`teq-puce${styles.includes(s) ? " on" : ""}`} aria-pressed={styles.includes(s)} onClick={() => basculerStyle(s)} data-style={s}>
                {s}
              </button>
            ))}
          </div>
        </section>

        <p className="teq-note">{P.noteChaines}</p>
      </div>

      <div className="teq-bas">
        <button type="button" className="teq-go" disabled={occupe} onClick={() => void valider()} data-go>
          {occupe ? "…" : P.go}
        </button>
        <button type="button" className="teq-passer" onClick={onFini} data-passer>
          {P.passer}
        </button>
      </div>
      <style>{STYLES_TEQ}</style>
    </div>
  );
}

const STYLES_TEQ = `
.teq{position:fixed;inset:0;z-index:80;display:flex;flex-direction:column;background:radial-gradient(120% 50% at 50% 0%,#3a1830 0%,#1c1411 50%,#120c09 100%);color:#FFF4E6;font-family:var(--font-clikme),Poppins,system-ui,-apple-system,sans-serif}
.teq-haut{flex:none;display:flex;align-items:flex-end;gap:10px;padding:calc(14px + env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) 12px max(16px,env(safe-area-inset-left));background:linear-gradient(#2a1424,rgba(28,20,17,.92));border-bottom:1px solid rgba(255,196,140,.12)}
.teq-fig{flex:none;width:64px;height:64px;border-radius:50%;overflow:hidden;background:#3a1830;box-shadow:0 0 0 3px #FF2E9A}
.teq-fig>img{width:100%;height:auto;object-fit:cover;object-position:top;transform:scale(1.9);transform-origin:50% 8%}
.teq-fig.vivante{display:flex;justify-content:center}
.teq-fig.vivante .fvv{flex:none;margin-top:4px}
.teq-fig.saute{animation:teq-saut .5s ease-out both}
.teq-cote{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px}
.teq-bulle{margin:0;padding:9px 12px;border-radius:16px 16px 16px 4px;background:#FFF4E6;color:#120c09;font-weight:800;font-size:13px;line-height:1.3;animation:teq-bulle .3s ease-out both}
.teq-camps{display:flex;align-items:center;gap:6px;min-height:30px;overflow:hidden}
.teq-camps span{font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#F5A23A;white-space:nowrap}
.teq-pris{flex:none;width:30px;height:30px;border-radius:50%;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#3a1830;border:2px solid #FF2E9A;font-style:normal;font-weight:900;font-size:10px;animation:teq-pop .45s ease-out both}
.teq-pris img{width:100%;height:100%;object-fit:cover}
.teq-corps{flex:1 1 auto;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:16px;padding:16px 0 8px;max-width:520px;width:100%;margin:0 auto}
.teq h1{margin:0;padding:0 16px;font-size:28px;font-weight:900;line-height:1.05;text-transform:uppercase}
.teq-bloc{display:flex;flex-direction:column;gap:8px;animation:teq-arrive .5s ease-out both}
.teq h2{margin:0;padding:0 16px;font-size:15px;font-weight:900}
.teq h3{margin:4px 0 0;padding:0 16px;font-size:13px;font-weight:700;color:#cdb8a4}
.teq-sous{display:flex;flex-direction:column;gap:6px}
.teq-rang{display:flex;gap:10px;overflow-x:auto;padding:4px 16px 8px;scrollbar-width:none}
.teq-rang::-webkit-scrollbar{display:none}
.teq-puce{flex:none;min-height:42px;padding:0 14px;border-radius:999px;border:1px solid rgba(255,196,140,.14);background:#261b16;color:#FFF4E6;font:inherit;font-weight:700;font-size:13px;white-space:nowrap;cursor:pointer}
.teq-puce.on{border:2px solid #FF2E9A;background:#3a1830}
.teq-puce.ajout{border:1px dashed rgba(255,196,140,.35);background:none;color:#F5A23A}
.teq-familles{display:flex;gap:6px;padding:0 16px}
.teq-famille{min-height:36px;padding:0 12px;border-radius:999px;border:1px solid rgba(255,196,140,.14);background:#261b16;color:#cdb8a4;font:inherit;font-weight:700;font-size:12px;cursor:pointer}
.teq-famille.on{background:#FFF4E6;color:#120c09;border-color:#FFF4E6}
.teq-idole{flex:none;width:78px;display:flex;flex-direction:column;align-items:center;gap:6px;padding:0;border:0;background:none;color:#FFF4E6;font:inherit;cursor:pointer;transition:transform .25s}
.teq-idole.on{transform:translateY(-4px)}
.teq-idole:disabled{opacity:.6}
.teq-rond{width:64px;height:64px;border-radius:50%;overflow:hidden;display:flex;align-items:center;justify-content:center;background:linear-gradient(140deg,#7a2d5e,#261b16);box-shadow:0 0 0 1px rgba(255,196,140,.2);font-weight:900;font-size:18px}
.teq-rond img{width:100%;height:100%;object-fit:cover}
.teq-idole.on .teq-rond{box-shadow:0 0 0 3px #FF2E9A,0 0 22px rgba(255,46,154,.6)}
.teq-nom{font-weight:700;font-size:11px;line-height:1.2;text-align:center}
.teq-champ{display:flex;gap:8px;padding:0 16px}
.teq-champ input{flex:1;min-width:0;height:44px;padding:0 14px;border-radius:14px;border:1px solid rgba(255,196,140,.18);background:#1c1411;color:#FFF4E6;font:inherit;font-size:16px}
.teq-champ button{height:44px;padding:0 16px;border:0;border-radius:14px;background:#3a1830;color:#FFF4E6;font:inherit;font-weight:800;cursor:pointer}
.teq-champ button:disabled{opacity:.5}
.teq-note{margin:0;padding:0 16px;font-size:12px;line-height:1.45;color:#a8907c}
.teq-bas{flex:none;display:flex;flex-direction:column;gap:2px;max-width:520px;width:100%;margin:0 auto;padding:10px max(16px,env(safe-area-inset-right)) calc(10px + env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))}
.teq-go{height:54px;border:0;border-radius:999px;background:#FF2E9A;color:#FFF4E6;font:inherit;font-weight:900;font-size:16px;box-shadow:0 12px 30px rgba(255,46,154,.4);cursor:pointer}
.teq-go:disabled{opacity:.6}
.teq-passer{height:44px;border:0;background:none;color:#cdb8a4;font:inherit;font-weight:700;font-size:14px;cursor:pointer}
@keyframes teq-saut{0%,100%{transform:none}35%{transform:translateY(-12px) rotate(-6deg)}}
@keyframes teq-bulle{from{opacity:0;transform:translateX(-8px) scale(.9)}to{opacity:1;transform:none}}
@keyframes teq-pop{0%{transform:scale(0) translateY(30px)}70%{transform:scale(1.2)}100%{transform:none}}
@keyframes teq-arrive{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.teq *{animation-duration:.01ms!important;transition-duration:.01ms!important}}
`;
