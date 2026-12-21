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
    <span className={`rond${gd ? " gd" : ""}`} style={{ backgroundImage: `url(${p.image})`, backgroundSize: "190%", backgroundPosition: "50% 18%" }} />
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
      <div className="puces">
        {VOIX.map((v) => (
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
    </>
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
