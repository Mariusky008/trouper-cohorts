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
export async function reduireSelfie(f: File, cote = 1024): Promise<string> {
  const url = URL.createObjectURL(f);
  try {
    const img = await new Promise<HTMLImageElement>((ok, ko) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => ko(new Error("Cette photo ne s’ouvre pas."));
      i.src = url;
    });
    const k = Math.min(1, cote / Math.max(img.naturalWidth, img.naturalHeight));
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
  const [genre, setGenre] = useState<"homme" | "femme">(() => VOIX.find((v) => v.cle === valeur.voix)?.genre ?? "homme");
  return (
    <>
      {avant}
      <div className="lab-ligne">
        <span className="lab">Son caractère</span>
        <span className="compteur">{valeur.caracteres.length} / 3 badges</span>
      </div>
      <div className="badges">
        {tout.map((c) => (
          <button type="button" key={c} className={`badge${valeur.caracteres.includes(c) ? " on" : ""}`} onClick={() => basculer(c)} aria-pressed={valeur.caracteres.includes(c)}>
            {c}
          </button>
        ))}
      </div>
      <div className="lab">Ses jauges</div>
      {JAUGES_VISIBLES.map((k) => {
        const max = k === "vulgarite" ? plafond : 5;
        const n = valeur.jauges[k];
        const regler = (i: number) => onChange({ ...valeur, jauges: { ...valeur.jauges, [k]: Math.min(max, n === i ? i - 1 : i) } });
        return (
          <div className="jauge-crans" key={k}>
            <span className="l">
              <span>{NOMS_JAUGES[k]}</span>
              <span className="mot">
                {MOTS_JAUGE[n] ?? ""} · {n}/5
              </span>
            </span>
            <span className="crans">
              {[1, 2, 3, 4, 5].map((i) => (
                <button type="button" key={i} className={`cran${i <= n ? " on" : ""}${i > max ? " bloque" : ""}`} disabled={i > max} aria-label={`${NOMS_JAUGES[k]} : ${i} sur 5`} onClick={() => regler(i)} />
              ))}
            </span>
          </div>
        );
      })}
      {plafond < 5 && <div className="note">Vulgarité : {plafond === 0 ? "aucune en Familial" : `${plafond} au plus, sauf « Sans filtre »`}.</div>}
      <div className="lab">Sa voix</div>
      <div className="onglets-voix" role="tablist">
        {(["homme", "femme"] as const).map((g) => (
          <button type="button" key={g} role="tab" aria-selected={genre === g} className={genre === g ? "on" : ""} onClick={() => setGenre(g)} data-voix-genre={g}>
            {g === "homme" ? "Voix d’homme" : "Voix de femme"}
          </button>
        ))}
      </div>
      <div className="voix-liste">
        {VOIX.filter((v) => v.genre === genre).map((v) => (
          <span key={v.cle} className={`voix-ligne${valeur.voix === v.cle ? " on" : ""}`}>
            <button type="button" className="voix-nom" onClick={() => onChange({ ...valeur, voix: v.cle })} aria-pressed={valeur.voix === v.cle}>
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

/** Ce qu'une jauge veut dire, de 0 à 5 (la maquette du 24 décembre 2026). */
const MOTS_JAUGE = ["Aucune", "Doux", "Taquin", "Piquant", "Féroce", "Sans pitié"];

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
.sp .lab-ligne{display:flex;justify-content:space-between;align-items:baseline}
.sp .compteur{font-size:12px;font-weight:800;color:var(--or)}
.sp .badges{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:8px 0 6px}
.sp .badge{min-height:54px;border-radius:14px;border:2px solid #2f2558;background:var(--carte);color:var(--txt);font-size:12.5px;font-weight:700;padding:6px;cursor:pointer;transition:transform .15s}
.sp .badge.on{border-color:var(--rose);background:#3a1d3f;transform:scale(1.03)}
.sp .jauge-crans{display:block;margin:10px 0}
.sp .jauge-crans .l{display:flex;justify-content:space-between;font-size:13px;font-weight:700}
.sp .jauge-crans .mot{color:#ff7ab3}
.sp .crans{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;margin-top:6px}
.sp .cran{height:22px;border-radius:6px;border:0;background:#2a2150;cursor:pointer;padding:0}
.sp .cran.on{background:linear-gradient(90deg,var(--violet),var(--rose))}
.sp .cran.bloque{opacity:.35;cursor:not-allowed}
.sp .onglets-voix{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;background:var(--carte);border-radius:12px;padding:4px;margin-top:8px}
.sp .onglets-voix button{height:40px;border:0;border-radius:9px;background:transparent;color:var(--txt);font-weight:800;font-size:13px;cursor:pointer}
.sp .onglets-voix button.on{background:var(--violet)}
.sp .voix-liste{display:flex;flex-direction:column;gap:8px;margin-top:10px}
.sp .voix-ligne{display:flex;align-items:center;gap:10px;padding:6px 6px 6px 14px;border-radius:14px;background:var(--carte);border:2px solid transparent}
.sp .voix-ligne.on{background:#2b1d55;border-color:var(--violet2)}
.sp .voix-nom{flex:1;text-align:left;border:0;background:none;color:var(--txt);font-size:14px;font-weight:700;min-height:40px;cursor:pointer}
.sp .voix-ligne .ecoute{width:40px;height:40px;border-radius:50%;border:0;background:var(--violet);color:#fff;font-size:14px;flex:none;cursor:pointer}
.sp .barre-fiche{margin:0 0 14px}
.sp .barre-fiche .l{display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:#c4b5fd;margin-bottom:6px}
.sp .barre-fiche i{display:block;height:8px;border-radius:9px;background:#2a2150;overflow:hidden}
.sp .barre-fiche i b{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,var(--violet),var(--rose));transition:width .4s}
.sp .carte-perso{border-radius:24px;padding:18px;background:linear-gradient(160deg,#2b1d55,var(--carte) 60%);border:1px solid #4b3d85;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;margin-bottom:6px}
.sp .carte-perso .champ.vide{border:2px dashed var(--or)}
.sp .carte-perso .rond.gd{width:140px;height:140px}
.sp .plateau{position:relative;height:230px;border-radius:24px;overflow:hidden;background:linear-gradient(180deg,#1b1238,#2b1650 70%,#3a1d3f);border:1px solid #4b3d85}
.sp .plateau .projo{position:absolute;top:-40px;width:130px;height:290px;background:linear-gradient(180deg,#ffe9a855,transparent 80%);animation:projo 3s ease-in-out infinite}
.sp .plateau .projo.g{left:24px;transform:rotate(-18deg)}
.sp .plateau .projo.d{right:24px;transform:rotate(18deg);background:linear-gradient(180deg,#ff3d8b44,transparent 80%);animation-duration:3.6s}
.sp .plateau .planches{position:absolute;left:0;right:0;bottom:0;height:56px;background:linear-gradient(180deg,#5b2a45,#3a1d3f);border-top:3px solid var(--or)}
.sp .sur-scene{position:absolute;left:0;right:0;bottom:20px;display:flex;justify-content:center;align-items:flex-end;gap:2px}
.sp .sur-scene img{height:150px;width:auto;animation:saute 2.2s ease-in-out infinite}
.sp .sur-scene img:nth-child(2n){animation-duration:2.6s}
.sp .sur-scene .arrive{width:72px;height:104px;margin-bottom:24px;border-radius:40px 40px 10px 10px;border:2px dashed #8b80b3;display:flex;align-items:center;justify-content:center;font-size:11px;color:#c4b5fd;text-align:center;padding:6px;box-sizing:border-box}
.sp .plateau .pastille{position:absolute;top:12px;padding:6px 12px;border-radius:999px;background:#0d0a1acc;font-size:13px;font-weight:800}
.sp .plateau .pastille.g{left:14px}
.sp .plateau .pastille.d{right:14px;color:var(--or)}
.sp .fab-carte{display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:18px;background:var(--carte);border:1px solid #4b3d85;margin-top:10px}
.sp .fab-carte.pret{background:#122a24;border-color:#2f7a5c}
.sp .fab-carte.rate{background:#24121c;border-color:#7a2f4d}
.sp .fab-haut{display:flex;align-items:center;gap:12px}
.sp .fab-haut .charge{margin-left:auto;width:24px;height:24px}
.sp .fab-phrase{font-size:12px;font-weight:700;color:var(--or)}
.sp .fab-carte.pret .fab-phrase{color:var(--vert)}
.sp .fab-carte.rate .fab-phrase{color:#ff7ab3}
.sp .fab-etapes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.sp .fab-etape{height:26px;border-radius:8px;background:#1f1838;color:#8b80b3;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center}
.sp .fab-etape.ok{background:#0f3b2c;color:var(--vert)}
.sp .fab-etape.cours{background:#3a2e66;color:var(--or)}
.sp .fab-etape.rate{background:#4a1d2e;color:#ff7ab3}
@keyframes projo{0%,100%{opacity:.55}50%{opacity:.9}}
@keyframes saute{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
.sp .haut-serie{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:18px 18px 6px}
.sp .haut-serie small{font-size:12px;color:var(--doux);font-weight:800;letter-spacing:.06em;text-transform:uppercase}
.sp .haut-serie h1{margin:0;font-size:24px;font-weight:900}
.sp .pastille-or{padding:8px 12px;border-radius:999px;background:#1f1838;border:1px solid #3a2e66;font-size:13px;font-weight:700;color:#ffd36b;white-space:nowrap}
.sp .plateau.accueil{height:320px;margin-top:6px}
.sp .plateau .decor{position:absolute;left:30px;right:30px;top:0;bottom:56px;background:center/cover no-repeat;opacity:.8}
.sp .plateau .rideau{position:absolute;top:0;bottom:0;width:30px;background:repeating-linear-gradient(90deg,#8e1b3a 0 8px,#6d1230 8px 14px)}
.sp .plateau .rideau.g{left:0;border-radius:0 0 18px 0}
.sp .plateau .rideau.d{right:0;border-radius:0 0 0 18px}
.sp .plateau .enseigne{position:absolute;left:50%;top:14px;transform:translateX(-50%);max-width:70%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:7px 16px;border-radius:12px;background:#140d26;border:2px solid var(--or);box-shadow:0 0 18px #ffc83d55;display:flex;align-items:center;gap:8px;font-size:15px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:#ffe7a3}
.sp .plateau .enseigne i{flex:none;width:6px;height:6px;border-radius:50%;background:#ffd36b;animation:projo 1.4s infinite}
.sp .accueil .sur-scene{left:34px;right:34px;bottom:14px;justify-content:space-around;gap:0}
.sp .accueil figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0}
.sp .accueil figure img{height:120px;max-width:84px;object-fit:contain}
.sp .accueil figure.patron img{height:150px;max-width:100px}
.sp .accueil figure .arrive{width:58px;height:120px;margin:0;font-size:10px;font-weight:700}
.sp .accueil figcaption{font-size:11px;font-weight:800;padding:3px 7px;border-radius:8px;background:#0d0a1acc;max-width:84px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sp .accueil figure.patron figcaption{background:var(--or);color:#1a1200}
.sp .action-du-jour{margin-top:16px;padding:18px;border-radius:22px;background:linear-gradient(160deg,#2a1d55,#1a1430);border:1px solid #6d5bd0;display:flex;flex-direction:column;gap:10px}
.sp .action-du-jour small{font-size:12px;font-weight:800;color:#ffd36b;letter-spacing:.06em;text-transform:uppercase}
.sp .action-du-jour b{font-size:21px;font-weight:900;line-height:1.2}
.sp .action-du-jour p{margin:0;font-size:14px;color:#cfc8e8;line-height:1.45}
.sp .action-du-jour .btn{margin-top:4px}
.sp .frise{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:10px}
.sp .frise .case{height:96px;border-radius:14px;border:1px solid #3a2e66;background:#15112a;color:var(--doux);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;cursor:pointer;padding:0}
.sp .frise .case b{font-size:22px;color:var(--txt)}
.sp .frise .case span{font-size:12px;font-weight:700;color:var(--txt)}
.sp .frise .case small{font-size:11px;font-weight:700}
.sp .frise .case.ici{border:2px solid var(--or);background:#1f1838}
.sp .frise .case.ici small{color:#ffd36b}
.sp .frise .case.ok small{color:#7ee2a8}
.sp .tuiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:18px}
.sp .tuiles button{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:14px;border-radius:18px;background:var(--carte);border:1px solid #3a2e66;color:var(--txt);text-align:left;cursor:pointer}
.sp .tuiles span{font-size:22px}
.sp .tuiles b{font-size:15px}
.sp .tuiles small{font-size:12px;color:var(--doux);line-height:1.35}
.sp .ciel{position:relative;height:440px;margin-top:8px;border-radius:24px;overflow:hidden;background:#cfd8e8 url(/mini/decors/ange.jpg) center/cover}
.sp .ciel video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.sp .ciel::after{content:"";position:absolute;left:0;right:0;bottom:0;height:50px;background:linear-gradient(180deg,#0d0a1a00,#0d0a1a99);pointer-events:none}
.sp .nuage-place{--H:calc(var(--h) * var(--k, 1));position:absolute;width:calc(var(--H) * 1.15);height:calc(var(--H) * 1.2);margin-left:calc(var(--H) * -.575);margin-top:calc(var(--H) * -.8);animation:flotte 3s ease-in-out infinite}
.sp .nuage-place .nuage{position:absolute;left:0;width:100%;top:calc(var(--H) * .66)}
.sp .nuage-place .qui{position:absolute;left:50%;transform:translateX(-50%);top:calc(var(--H) * .1);height:var(--H);max-width:none;filter:drop-shadow(0 6px 6px #6d567a80)}
.sp .nuage-place .vide{position:absolute;left:50%;transform:translateX(-50%);top:calc(var(--H) * .1);width:calc(var(--H) * .5);height:calc(var(--H) * .7);box-sizing:border-box;border-radius:30px 30px 10px 10px;border:2px dashed #6d567a;background:#ffffff8c;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#3b2d5c;font-size:10px;font-weight:800;text-align:center;padding:4px;line-height:1.2}
.sp .nuage-place .vide.ajout{cursor:pointer;font:inherit;font-size:10px;font-weight:800;margin:0;min-height:0;height:calc(var(--H) * .7);max-height:calc(var(--H) * .7);width:calc(var(--H) * .62);line-height:1.1;z-index:1;overflow:hidden}
.sp .nuage-place .nom{pointer-events:none}
.sp .nuage-place .vide.ajout b{font-size:24px;line-height:1}
.sp .nuage-place .nom{position:absolute;left:0;right:0;top:calc(var(--H) * .98);text-align:center;font-size:11px;font-weight:800;white-space:nowrap}
.sp .nuage-place .nom{color:transparent}
.sp .nuage-place .nom::after{content:attr(data-libelle);display:inline-block;padding:3px 9px;border-radius:9px;background:#140d26d9;color:#fff;font-size:12px}
.sp .nuage-place.patron .nom::after{background:var(--or);color:#1a1200}
@keyframes flotte{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@media (prefers-reduced-motion:reduce){.sp .ciel *{animation:none!important}}

@media (prefers-reduced-motion:reduce){.sp .plateau *{animation:none!important}}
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
.sp .barre button{background:none;border:none;color:var(--doux);font-size:11px;font-weight:700;display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;width:72px;flex:0 1 72px;min-width:0;padding:0;white-space:nowrap}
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
/* ☁️ Créer, Ma troupe, Compte (24 décembre 2026, maquette validée) : le ciel bord à bord en haut, le reste dessous */
.sp .onglet-ciel{display:flex;flex-direction:column;flex:1;padding-bottom:80px}
.sp .onglet-ciel>.ciel{margin:0;border-radius:0;flex:none}
.sp .onglet-ciel>.ciel::before{content:"";position:absolute;left:0;right:0;top:0;height:110px;background:linear-gradient(#0d0a1acc,#0d0a1a00);z-index:1;pointer-events:none}
.sp .onglet-ciel>.ciel::after{height:60px;background:linear-gradient(180deg,#0d0a1a00,var(--fond));z-index:3}
.sp .ciel.t-creer{height:330px}.sp .ciel.t-troupe{height:380px}.sp .ciel.t-compte{height:300px}
.sp .ciel.t-creer .nuage-place{--k:.8}.sp .ciel.t-troupe .nuage-place{--k:.88}.sp .ciel.t-compte .nuage-place{--k:.9}
.sp .titre-ciel{position:absolute;left:20px;top:calc(env(safe-area-inset-top) + 16px);z-index:4;text-shadow:0 2px 12px #0009;pointer-events:none}
.sp .titre-ciel small{display:block;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#ffe7a3}
.sp .titre-ciel b{font-size:22px;font-weight:900}
.sp .titre-onglet{margin:4px 0 12px;font-size:23px;font-weight:900;line-height:1.15}
.sp .titre-ligne{display:flex;align-items:center;justify-content:space-between;gap:10px}
.sp .nuage-place.touchable{cursor:pointer}
.sp .nuage-place.choisi .qui{filter:drop-shadow(0 0 10px #fff) drop-shadow(0 0 20px var(--or))}
.sp .nuage-place.choisi .nom::after{outline:2px solid var(--or)}
.sp .onglet-ciel>.ciel .nuage-place{z-index:2}
.sp .ciel .nuage-place.parle{z-index:5}
.sp .dit{position:absolute;left:50%;bottom:calc(var(--H) * .98);transform:translateX(-50%);width:max-content;max-width:200px;background:#fff;color:#1a1430;font-size:13px;font-weight:800;line-height:1.3;padding:9px 12px;border-radius:16px;box-shadow:0 8px 20px #0004;white-space:normal;text-align:left;pointer-events:none;animation:dit-pop .25s ease-out}
.sp .dit::after{content:"";position:absolute;left:50%;margin-left:-9px;bottom:-8px;border:9px solid transparent;border-bottom:0;border-top-color:#fff}
.sp .dit.g{left:20%;transform:translateX(-20%)}.sp .dit.g::after{left:20%}
.sp .dit.d{left:80%;transform:translateX(-80%)}.sp .dit.d::after{left:80%}
@keyframes dit-pop{from{opacity:0;translate:0 6px}to{opacity:1;translate:0 0}}
.sp .choix-creer{display:grid;gap:10px}
.sp .carte-creer{display:grid;grid-template-columns:48px 1fr;gap:4px 12px;align-items:center;text-align:left;width:100%;border:1px solid #2e2554;background:var(--carte);color:var(--txt);border-radius:18px;padding:14px;min-height:76px;cursor:pointer;font:inherit;transition:border-color .2s,background .2s}
.sp .carte-creer .ic{grid-row:span 2;width:48px;height:48px;border-radius:14px;display:grid;place-items:center;font-size:24px;background:var(--carte2)}
.sp .carte-creer b{font-size:16px}
.sp .carte-creer small{color:var(--doux);font-size:13px}
.sp .carte-creer em{font-style:normal;font-size:12px;font-weight:800;color:var(--or)}
.sp .carte-creer:hover,.sp .carte-creer.vise{border-color:var(--violet2);background:#221a3e}
.sp .carte-creer.grande{border-color:#8b5cf6aa;background:linear-gradient(135deg,#2a1757,#1a1430)}
.sp .carte-creer[data-creer-express]{border:2px solid var(--or);background:linear-gradient(135deg,#3a2a0e,#1a1430)}
.sp .ronds-troupe{display:flex;gap:12px;overflow-x:auto;padding:4px 2px 8px;scrollbar-width:none}
.sp .ronds-troupe .perso{background:none;padding:0;width:68px;flex:none;display:grid;justify-items:center;align-content:start;gap:4px;border-radius:0;border:0;min-height:0;color:var(--txt)}
.sp .ronds-troupe .perso .rond{width:56px;height:56px;margin:0}
.sp .ronds-troupe .perso b{font-size:12px;color:var(--doux);font-weight:700;max-width:68px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sp .ronds-troupe .perso small{font-size:10px}
.sp .ronds-troupe .perso[aria-pressed=true] b{color:#fff}
.sp .ronds-troupe .perso[aria-pressed=true] .rond{border-color:var(--or);box-shadow:0 0 0 3px #ffc83d44}
.sp .ronds-troupe .plus-rond{width:56px;height:56px;border-radius:50%;border:2px dashed #6d567a;display:grid;place-items:center;font-size:24px;color:#cbbcf0}
.sp .verre{background:#1a1430d9;border:1px solid #2e2554;border-radius:18px;padding:14px;backdrop-filter:blur(8px)}
.sp .fiche-troupe{display:grid;gap:12px;margin-top:6px}
.sp .fiche-troupe .fiche-tete{display:flex;gap:14px;align-items:center}
.sp .fiche-troupe .fiche-tete .rond.gd{width:72px;height:72px}
.sp .fiche-troupe .fiche-tete b{font-size:20px;display:block}
.sp .fiche-troupe .fiche-tete small{color:var(--doux);display:block}
.sp .fiche-troupe .badges{display:flex;flex-wrap:wrap;gap:6px}
.sp .fiche-troupe .badges span{font-size:12px;font-weight:800;padding:6px 10px;border-radius:999px;background:#ff3d8b1c;border:1px solid #ff3d8b66;color:#ffd0e2}
.sp .jauge-ligne{display:grid;grid-template-columns:96px 1fr 34px;gap:10px;align-items:center;font-size:13px}
.sp .jauge-ligne .seg{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}
.sp .jauge-ligne .seg i{height:8px;border-radius:4px;background:#2e2554}
.sp .jauge-ligne .seg i.on{background:linear-gradient(90deg,var(--violet),var(--rose))}
.sp .jauge-ligne em{font-style:normal;color:var(--rose);font-weight:800;font-size:12px;text-align:right}
.sp .voix-ligne{display:flex;align-items:center;justify-content:space-between;gap:10px}
.sp .voix-ligne .btn{width:auto;margin:0;flex:none}
.sp .fiche-troupe .boutons{display:flex;flex-wrap:wrap;gap:8px}
.sp .fiche-troupe .boutons .btn{flex:1 1 150px;margin:0;padding:13px;font-size:15px}
.sp .compte-ciel .ligne{background:#1a1430d9;border:1px solid #2e2554;border-radius:18px}
.sp .decor-gauche{display:none}
@media (min-width:900px){
.sp{max-width:none;margin:0;padding-left:52vw;background:#0d0a1a}
.sp .decor-gauche{display:block;position:fixed;left:0;top:0;bottom:0;width:52vw;z-index:1}
.sp .decor-gauche .ciel{position:absolute;inset:0;height:auto;margin:0;border-radius:0}
.sp .decor-gauche .nuage-place{--k:1.75}
.sp .titre-gauche{position:absolute;left:36px;top:28px;display:flex;flex-direction:column;gap:2px;text-shadow:0 2px 12px #0009;pointer-events:none}
.sp .titre-gauche small{font-size:13px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#ffe7a3}
.sp .titre-gauche b{font-size:38px;font-weight:900;color:#fff}
.sp .haut,.sp .corps,.sp .bas,.sp .haut-serie{width:100%;max-width:640px;margin-inline:auto;box-sizing:border-box}
.sp .corps .ciel{display:none}
.sp .onglet-ciel>.ciel{display:none}
.sp .onglet-ciel{padding-bottom:90px}
.sp .titre-onglet{font-size:30px;margin-top:22px}
.sp .choix-creer{grid-template-columns:1fr 1fr}
.sp .carte-creer.grande{grid-column:span 2;min-height:104px}
.sp .carte-creer.grande b{font-size:20px}
.sp .decor-gauche .dit{font-size:16px;max-width:280px;padding:12px 16px}
.sp .barre{left:52vw;right:0;transform:none;width:auto;max-width:none}
.sp .feuille{left:52vw}
.sp .feuille>div{max-width:640px}
}
`;
