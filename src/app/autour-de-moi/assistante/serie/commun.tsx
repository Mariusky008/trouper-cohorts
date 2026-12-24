"use client";

/**
 * 🎬 CLIKME PRO — ce que « Ma série » et le lien d'un employé partagent : les styles (ceux de la maquette validée,
 * https://claude.ai/artifact/RandLkmhLbpae1FfXgzZ8a), le selfie réduit, le rond d'un personnage, sa fiche (caractère,
 * jauges, voix).
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { JAUGES_VISIBLES, MODELES, NOMS_JAUGES, VOIX, plafondVulgarite, type Jauges, type Personnage, type Ton } from "@/lib/direct/serie-pro";
import type { PersonnagePublic } from "@/lib/direct/serie-pro-serveur";

export type { PersonnagePublic };

/** Son selfie, réduit par le téléphone (1 024 px au plus) : il part léger, et le sens de la photo est déjà le bon. */
export async function reduireSelfie(f: File): Promise<string> {
  const url = URL.createObjectURL(f);
  try {
    const img = await new Promise<HTMLImageElement>((ok, ko) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => ko(new Error("Cette photo ne s’ouvre pas."));
      i.src = url;
    });
    const k = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.88);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Le rond d'un personnage : son Mini-moi (le haut de l'image : sa tête), sinon l'emoji de son rôle. */
export function Rond({ p, gd }: { p: Pick<PersonnagePublic, "role" | "image">; gd?: boolean }) {
  return p.image ? (
    <span className={`rond${gd ? " gd" : ""}`} style={{ backgroundImage: `url(${p.image})`, backgroundSize: "190%", backgroundPosition: "50% 38%" }} />
  ) : (
    <span className={`rond${gd ? " gd" : ""}`} style={{ display: "flex", alignItems: "center", justifyContent: "center", fontSize: gd ? 52 : 26 }}>
      {MODELES[p.role].emoji}
    </span>
  );
}

/** Les quatre jauges qu'on voit, en petits traits. */
export function MiniJauges({ j }: { j: Jauges }) {
  return (
    <span className="mini-j" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <i key={i} className={i < j.moquerie ? "p" : ""} />
      ))}
    </span>
  );
}

export type Reglage = Pick<Personnage, "caracteres" | "jauges" | "voix">;

/** ✍️ Sa fiche : ses caractères tout prêts (3 au plus), ses quatre jauges, sa voix. */
export function Fiche({ p, ton, valeur, onChange, avant }: { p: Pick<Personnage, "role">; ton: Ton; valeur: Reglage; onChange: (v: Reglage) => void; avant?: ReactNode }) {
  const tout = Array.from(new Set([...MODELES[p.role].caracteres, ...valeur.caracteres]));
  // ▶ l'extrait de chaque voix : enregistré une fois pour toutes (`public/serie-pro/voix/<voix>.mp3`), gratuit à écouter
  const [ecoute, setEcoute] = useState<string | null>(null);
  const lecteur = useRef<HTMLAudioElement | null>(null);
  useEffect(() => () => lecteur.current?.pause(), []);
  const ecouter = (cle: string) => {
    lecteur.current?.pause();
    if (ecoute === cle) return setEcoute(null);
    const a = new Audio(`/serie-pro/voix/${cle}.mp3`);
    lecteur.current = a;
    a.onended = () => setEcoute((x) => (x === cle ? null : x));
    a.onerror = () => setEcoute((x) => (x === cle ? null : x));
    setEcoute(cle);
    void a.play().catch(() => setEcoute(null));
  };
  const basculer = (c: string) => {
    const on = valeur.caracteres.includes(c);
    const caracteres = on ? valeur.caracteres.filter((x) => x !== c) : [...valeur.caracteres, c].slice(-3);
    onChange({ ...valeur, caracteres });
  };
  const plafond = plafondVulgarite(ton);
  return (
    <>
      {avant}
      <div className="lab">Son caractère</div>
      <div className="puces">
        {tout.map((c) => (
          <button type="button" key={c} className={`puce${valeur.caracteres.includes(c) ? " on" : ""}`} onClick={() => basculer(c)}>
            {c}
          </button>
        ))}
      </div>
      {JAUGES_VISIBLES.map((k) => {
        const max = k === "vulgarite" ? plafond : 5;
        return (
          <label className="jauge" key={k}>
            <span className="l">
              <span>{NOMS_JAUGES[k]}</span>
              <span>{valeur.jauges[k]}</span>
            </span>
            <input type="range" min={0} max={5} value={valeur.jauges[k]} aria-label={NOMS_JAUGES[k]} onChange={(e) => onChange({ ...valeur, jauges: { ...valeur.jauges, [k]: Math.min(max, Number(e.target.value)) } })} />
          </label>
        );
      })}
      {plafond < 5 && <div className="note">Vulgarité : {plafond === 0 ? "aucune en Familial" : `${plafond} au plus, sauf « Sans filtre »`}.</div>}
      <div className="lab">Sa voix</div>
      {(["homme", "femme"] as const).map((g) => (
        <div key={g} data-voix-genre={g}>
          <div className="sous-lab">{g === "homme" ? "👨 Voix d’homme" : "👩 Voix de femme"}</div>
          <div className="puces">
            {VOIX.filter((v) => v.genre === g).map((v) => (
              <span key={v.cle} className="voix-puce">
                <button type="button" className={`puce${valeur.voix === v.cle ? " on" : ""}`} onClick={() => onChange({ ...valeur, voix: v.cle })}>
                  {v.nom}
                </button>
                <button type="button" className={`ecoute${ecoute === v.cle ? " on" : ""}`} aria-label={`Écouter : ${v.nom}`} onClick={() => ecouter(v.cle)} data-ecouter={v.cle}>
                  {ecoute === v.cle ? "■" : "▶"}
                </button>
              </span>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

/**
 * 🎬 CE QUI TOURNE EN CE MOMENT (le propriétaire, 24 décembre 2026 : « rien ne bouge, on pensera qu'il y a un bug ») :
 * l'étape réelle de chacun (son image, puis ses deux petites vidéos chez Google), une durée honnête, et qu'on peut quitter.
 */
export function EnFabrication({ persos }: { persos: PersonnagePublic[] }) {
  const tournent = persos.filter((p) => p.fabrication === "a-fabriquer" || p.fabrication === "en-cours");
  if (!tournent.length) return null;
  const etape = (p: PersonnagePublic) =>
    p.fabrication === "a-fabriquer" ? "on fait son image (environ 1 min)" : `on tourne ses 2 petites vidéos : ${p.rushesFaits ?? 0} sur 2 prête${(p.rushesFaits ?? 0) > 1 ? "s" : ""}`;
  return (
    <div className="en-fab" role="status" data-en-fabrication>
      <i className="charge" />
      <span>
        <b>{tournent.length > 1 ? `On fabrique ${tournent.length} personnages` : "On fabrique en ce moment"}</b>
        {tournent.slice(0, 4).map((p) => (
          <small key={p.id}>
            {p.nom || MODELES[p.role].libelle} : {etape(p)}
          </small>
        ))}
        <small className="en-fab-note">En général 2 à 4 minutes par personnage. Tu peux fermer l’appli : ça reprend quand tu rouvres « Ma série ».</small>
      </span>
    </div>
  );
}

/** Les étapes montrées pendant qu'on fabrique un Mini-moi (≈ 30 s à 1 min), une toutes les 8 s. */
const ETAPES_MINI_MOI = ["On regarde ton visage…", "On sculpte ta tête…", "On peint les détails…", "On l’habille pour ton métier…", "On l’installe au bord…", "Encore quelques secondes…"];

/** ✨ L'attente d'un Mini-moi (le propriétaire, 23 décembre 2026 : « le design n'est pas terrible pour attendre »). */
export function AttenteMiniMoi({ titre }: { titre: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((x) => Math.min(x + 1, ETAPES_MINI_MOI.length - 1)), 8000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="gen attente-mm" role="status" data-attente-mini-moi>
      <div className="amm-scene" aria-hidden>
        <i className="amm-halo" />
        <i className="amm-anneau" />
        <span className="amm-coeur">🧑‍🎨</span>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <i key={i} className="amm-etincelle" style={{ ["--i" as string]: i }} />
        ))}
      </div>
      <b className="amm-titre">{titre}</b>
      <span className="amm-etape" key={n}>
        {ETAPES_MINI_MOI[n]}
      </span>
      <i className="amm-barre">
        <i />
      </i>
      <small className="amm-note">Environ une minute. Garde cet écran ouvert.</small>
    </div>
  );
}

/** ⏳ Où en est la fabrication d'un personnage, en mots. */
export function etatEnMots(p: PersonnagePublic): { mot: string; classe: string; charge?: boolean } {
  if (p.fabrication === "pret") return { mot: "✓", classe: "ok" };
  if (p.fabrication === "attend-selfie") return { mot: p.lien ? "attend son selfie" : "selfie à faire", classe: "att" };
  if (p.fabrication === "rate") return { mot: "raté", classe: "att" };
  return { mot: "", classe: "", charge: true };
}

export const STYLES_SERIE = `
.sp{--fond:#0d0a1a;--carte:#1a1430;--carte2:#251c44;--violet:#8b5cf6;--violet2:#a78bfa;--rose:#ff3d8b;--or:#ffc83d;--vert:#34d399;--txt:#f4f0ff;--doux:#a79fc4;
  min-height:100dvh;background:radial-gradient(1200px 600px at 50% -10%,#2a1757 0%,#0d0a1a 60%);color:var(--txt);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;display:flex;flex-direction:column;max-width:520px;margin:0 auto}
.sp *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.sp button{font-family:inherit}
.sp .haut{padding:calc(env(safe-area-inset-top) + 18px) 20px 10px;display:flex;align-items:center;gap:10px}
.sp .haut .ret{background:none;border:none;color:var(--txt);font-size:24px;cursor:pointer;width:30px;padding:0}
.sp .haut h2{font-size:19px;font-weight:800;flex:1;margin:0}
.sp .etape{font-size:12px;color:var(--doux);font-weight:600}
.sp .corps{flex:1;padding:6px 20px 20px}
.sp.app .corps{padding-bottom:100px}
.sp .btn{display:block;width:100%;border:none;border-radius:16px;padding:16px;font-size:17px;font-weight:800;color:#fff;background:linear-gradient(135deg,var(--violet),var(--rose));cursor:pointer;margin-top:12px;text-align:center;text-decoration:none}
.sp .btn:disabled{opacity:.45;cursor:default}
.sp .btn.gris{background:var(--carte2);font-weight:700}
.sp .btn.petit{padding:11px;font-size:15px}
.sp .bas{padding:10px 20px calc(env(safe-area-inset-bottom) + 22px);position:sticky;bottom:0;background:linear-gradient(transparent,var(--fond) 30%)}
.sp .titre-grand{font-size:30px;font-weight:900;line-height:1.08;margin:8px 0 10px}
.sp .titre-grand em{font-style:normal;background:linear-gradient(90deg,var(--violet2),var(--rose));-webkit-background-clip:text;background-clip:text;color:transparent}
.sp .sous{color:var(--doux);font-size:15px;line-height:1.4}
.sp .champ{background:var(--carte);border:1px solid #3a2e66;border-radius:14px;padding:14px;font-size:17px;color:var(--txt);width:100%;margin-top:8px;font-family:inherit}
.sp .lab{font-size:13px;color:var(--doux);font-weight:700;margin-top:18px;text-transform:uppercase;letter-spacing:.6px}
.sp .puces{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.sp .voix-puce{display:inline-flex;align-items:center;gap:4px}
.sp .ecoute{width:34px;height:34px;border-radius:50%;border:1px solid #3a2e66;background:var(--carte2);color:var(--violet2);font-size:13px;cursor:pointer;display:grid;place-items:center}
.sp .ecoute.on{background:var(--violet);color:#fff;border-color:var(--violet)}
.sp .puce{background:var(--carte);border:1px solid #3a2e66;border-radius:999px;padding:9px 13px;font-size:14px;font-weight:600;cursor:pointer;color:var(--txt)}
.sp .puce.on{background:var(--violet);border-color:var(--violet)}
.sp .cartes{display:grid;gap:10px;margin-top:10px}
.sp .c{background:var(--carte);border:2px solid transparent;border-radius:18px;padding:14px;cursor:pointer;display:flex;gap:12px;align-items:center;color:var(--txt);text-align:left;width:100%}
.sp .c.on{border-color:var(--violet);background:var(--carte2)}
.sp .c .ic{font-size:30px;width:44px;text-align:center;flex:none}
.sp .c b{font-size:16px;display:block}
.sp .c small{color:var(--doux);font-size:13px}
.sp .c .prix{margin-left:auto;font-weight:800;color:var(--or);font-size:13px;white-space:nowrap}
.sp .rond{width:52px;height:52px;border-radius:50%;background:#2d2350 center top/cover no-repeat;flex:none;border:2px solid #4b3d85;display:block}
.sp .rond.gd{width:110px;height:110px}
.sp .ok{color:var(--vert);font-weight:800}
.sp .att{color:var(--or);font-weight:700}
.sp .jauge{margin-top:12px;display:block}
.sp .jauge .l{display:flex;justify-content:space-between;font-size:14px;font-weight:700}
.sp .jauge .l span:last-child{color:var(--violet2)}
.sp input[type=range]{width:100%;accent-color:var(--rose);margin-top:4px}
.sp .mini-j{display:flex;gap:2px;margin-top:4px}
.sp .mini-j i{width:9px;height:4px;border-radius:2px;background:#3a2e66}
.sp .mini-j i.p{background:var(--rose)}
.sp .fab{display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid #2a2150}
.sp .fab .etat{margin-left:auto;font-size:13px;text-align:right}
.sp .sous-lab{font-size:12px;font-weight:700;color:var(--doux);margin:10px 0 6px}
.sp .en-fab{display:flex;gap:12px;align-items:flex-start;margin:0 0 12px;padding:12px 14px;border-radius:14px;background:linear-gradient(135deg,#2b1d55,#3a1d3f);border:1px solid #6d4bd8;animation:amm-entre .4s ease-out}
.sp .en-fab .charge{width:22px;height:22px;flex:none;margin-top:2px}
.sp .en-fab span{display:flex;flex-direction:column;gap:3px;min-width:0}
.sp .en-fab b{font-size:14px}
.sp .en-fab small{font-size:12px;color:#d8cffb}
.sp .en-fab .en-fab-note{color:var(--doux);font-size:11px;margin-top:2px}
.sp .btn.manque{opacity:1;background:#2a2150;color:var(--violet2);border:1px dashed var(--violet)}
.sp .pret-ok{display:inline-block;margin-top:8px;padding:5px 12px;border-radius:999px;background:#0f3b2c;color:var(--vert);font-weight:800;font-size:13px}
.sp .relance{display:flex;align-items:center;gap:10px;margin:-4px 0 4px;padding:8px 12px;border-radius:12px;background:#2a1a2e;border:1px solid #5b2a45}
.sp .relance small{flex:1;color:var(--doux);font-size:11px;line-height:1.3;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.sp .fab-nom{display:flex;flex-direction:column;gap:2px;min-width:0}
.sp .fab-pourquoi{color:var(--doux);font-size:11px;line-height:1.3;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.sp .fab-relancer{margin-left:auto;flex:none;background:var(--carte2);color:var(--txt);border:1px solid var(--violet);border-radius:999px;padding:7px 12px;font-size:13px;font-weight:600;cursor:pointer}
.sp .charge{width:16px;height:16px;border:3px solid #3a2e66;border-top-color:var(--or);border-radius:50%;animation:sp-t 1s linear infinite;display:inline-block;vertical-align:-3px}
@keyframes sp-t{to{transform:rotate(360deg)}}
.sp .troupe{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}
.sp .perso{background:var(--carte);border-radius:18px;padding:12px;text-align:center;cursor:pointer;position:relative;border:none;color:var(--txt)}
.sp .perso .rond{margin:0 auto 6px;width:72px;height:72px}
.sp .perso b{display:block;font-size:15px}
.sp .perso small{color:var(--doux);font-size:12px}
.sp .perso .mini-j{justify-content:center}
.sp .ajout{border:2px dashed #4b3d85;background:none;display:flex;flex-direction:column;justify-content:center;align-items:center;color:var(--violet2);font-weight:800;min-height:150px}
.sp .note{background:#ffc83d18;border:1px solid #ffc83d55;color:#ffe6a3;border-radius:12px;padding:10px 12px;font-size:13px;margin-top:12px;line-height:1.4}
.sp .erreur{background:#ff3d8b22;border:1px solid #ff3d8b88;color:#ffd0e2;border-radius:12px;padding:10px 12px;font-size:14px;margin-top:12px}
.sp .accord{display:flex;gap:10px;align-items:flex-start;margin-top:14px;font-size:14px;line-height:1.4;color:var(--txt)}
.sp .accord input{width:22px;height:22px;accent-color:var(--violet);flex:none;margin-top:1px}
.sp .gen{position:fixed;inset:0;background:#0d0a1aee;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;z-index:50;font-weight:800;font-size:17px;text-align:center;padding:30px}
.sp .gen .charge{width:46px;height:46px;border-width:5px}
.sp .attente-mm{background:radial-gradient(500px 420px at 50% 38%,#3b1f7a 0%,#140d2b 60%,#0d0a1a 100%);gap:10px}
.sp .amm-scene{position:relative;width:180px;height:180px;margin-bottom:18px}
.sp .amm-halo{position:absolute;inset:18px;border-radius:50%;background:radial-gradient(circle,#ff3d8b66,#8b5cf633 55%,transparent 70%);animation:amm-souffle 2.4s ease-in-out infinite}
.sp .amm-anneau{position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 0deg,transparent 0 55%,var(--violet2) 75%,var(--rose) 92%,transparent 100%);-webkit-mask:radial-gradient(circle,transparent 62%,#000 64%);mask:radial-gradient(circle,transparent 62%,#000 64%);animation:sp-t 1.6s linear infinite}
.sp .amm-coeur{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:64px;animation:amm-flotte 3s ease-in-out infinite}
.sp .amm-etincelle{position:absolute;left:50%;top:50%;width:8px;height:8px;margin:-4px;border-radius:50%;background:var(--or);box-shadow:0 0 10px var(--or);animation:amm-orbite 4s linear infinite;animation-delay:calc(var(--i) * -0.66s);opacity:.9}
.sp .amm-titre{font-size:20px}
.sp .amm-etape{color:var(--violet2);font-weight:600;font-size:15px;animation:amm-entre .5s ease-out}
.sp .amm-barre{display:block;width:220px;height:6px;border-radius:9px;background:#2a2150;overflow:hidden;margin-top:8px}
.sp .amm-barre i{display:block;height:100%;width:100%;border-radius:9px;background:linear-gradient(90deg,var(--violet),var(--rose));transform-origin:left;animation:amm-remplit 55s cubic-bezier(.2,.6,.4,1) forwards}
.sp .amm-note{color:var(--doux);font-weight:500;font-size:12px;margin-top:4px}
@keyframes amm-souffle{0%,100%{transform:scale(.92);opacity:.7}50%{transform:scale(1.06);opacity:1}}
@keyframes amm-flotte{0%,100%{transform:translateY(4px)}50%{transform:translateY(-6px)}}
@keyframes amm-orbite{from{transform:rotate(0deg) translateX(84px) scale(.6)}50%{transform:rotate(180deg) translateX(84px) scale(1.1)}to{transform:rotate(360deg) translateX(84px) scale(.6)}}
@keyframes amm-entre{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@keyframes amm-remplit{from{transform:scaleX(.03)}to{transform:scaleX(.95)}}
@media (prefers-reduced-motion:reduce){.sp .attente-mm *{animation:none!important}}
.sp .scene{position:relative;border-radius:20px;overflow:hidden;aspect-ratio:4/5;background:linear-gradient(180deg,#3a2470,#1a1430);margin-top:10px}
.sp .scene .bord{position:absolute;left:0;right:0;bottom:0;height:18%;background:linear-gradient(180deg,#2a1d55,#140f2a);border-top:2px solid #4b3d85}
.sp .scene .assis{position:absolute;bottom:4%;width:34%;aspect-ratio:9/16}
.sp .barre{position:fixed;left:50%;transform:translateX(-50%);width:100%;max-width:520px;bottom:0;padding:9px 0 calc(env(safe-area-inset-bottom) + 8px);background:#120d24ee;backdrop-filter:blur(10px);border-top:1px solid #2e2554;display:flex;justify-content:space-around;align-items:flex-start;z-index:20}
.sp .barre button{background:none;border:none;color:var(--doux);font-size:11px;font-weight:700;display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;width:72px}
.sp .barre button span{font-size:22px}
.sp .barre button.on{color:#fff}
.sp .barre .plus span{width:50px;height:38px;border-radius:14px;background:linear-gradient(135deg,var(--violet),var(--rose));color:#fff;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:800}
.sp .ligne{display:flex;gap:12px;align-items:center;background:var(--carte);border-radius:16px;padding:12px;margin-top:10px}
.sp .ligne b{display:block;font-size:15px}
.sp .ligne small{color:var(--doux);font-size:12.5px}
.sp .feuille{position:fixed;inset:0;z-index:40;background:#0008;display:flex;align-items:flex-end;justify-content:center}
.sp .feuille>div{width:100%;max-width:520px;background:var(--fond);border-radius:22px 22px 0 0;padding:18px 20px calc(env(safe-area-inset-bottom) + 22px);border-top:1px solid #2e2554}
.sp .choix-mm{display:flex;gap:10px;overflow-x:auto;padding:4px 0}
.sp .choix-mm button{background:none;border:none;color:var(--txt);display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;font-weight:700;cursor:pointer;opacity:.55;flex:none;width:70px}
.sp .choix-mm button.on{opacity:1}
.sp .choix-mm button.on .rond{border-color:var(--rose);box-shadow:0 0 0 3px #ff3d8b55}
.sp .lien{word-break:break-all;background:var(--carte);border-radius:12px;padding:10px;font-size:13px;margin-top:8px;color:var(--violet2)}
`;
