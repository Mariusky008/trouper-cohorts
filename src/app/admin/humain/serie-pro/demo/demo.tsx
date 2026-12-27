"use client";

/**
 * 🎬 CLIKME PRO — LA DÉMO DEVANT UN PRO (27 décembre 2026, maquette validée https://claude.ai/artifact/D7vrBxwMMzwtunPLyxKdDN ;
 * `docs/univers/clikme-pro.md` § 12.16). Le téléphone du propriétaire, sur place :
 *   1. son prénom, son métier, son selfie, une photo de chez lui → « Tourner son épisode » ;
 *   2. sa troupe se fabrique (lui, son Ange, son Démon ; quelques minutes) pendant qu'il parle de son métier ;
 *   3. « Tends-lui ton téléphone » : l'épisode 1 se monte et se joue sous ses yeux, il finit sur « La suite lundi… » ;
 *   4. son WhatsApp → « Lui envoyer son épisode » : sur la page de l'épisode, « Je veux la suite » lui donne sa série.
 * Tout passe par les gestes de « Ma série » (`/api/site-internet/pro/serie`), avec le jeton de cette série.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { SeriePublique } from "@/lib/direct/serie-pro-serveur";
import type { SemainePublique } from "@/lib/direct/serie-pro-semaine-serveur";
import { texteAffiche } from "@/lib/direct/serie-pro-semaine";
import { reduireSelfie } from "@/app/autour-de-moi/assistante/serie/commun";
import { formatEpisode, monterEpisode, type PersoMontage } from "@/app/autour-de-moi/assistante/serie/montage-episode";
import { deposer } from "@/app/autour-de-moi/assistante/serie/semaine";

type Ecran = "infos" | "fabrique" | "pret" | "film" | "fin";
type Rep = { error?: string; serie?: SeriePublique; semaine?: SemainePublique; lien?: string; slug?: string; token?: string; jeton?: string; seau?: string; chemin?: string; fichier?: string };
const COEUR = ["patron", "ange", "demon"] as const;
const MINUTES_MAX = 12;
export const A_SUIVRE_DEMO = "La suite lundi…";

/** 06 12 34 56 78 → 33612345678 (WhatsApp veut l'indicatif, sans + ni 0). */
export function numeroWhatsApp(v: string): string {
  const c = v.replace(/[^\d+]/g, "");
  if (c.startsWith("+")) return c.slice(1);
  if (c.startsWith("00")) return c.slice(2);
  if (/^0\d{9}$/.test(c)) return `33${c.slice(1)}`;
  return c;
}

export function DemoPro() {
  const [ecran, setEcran] = useState<Ecran>("infos");
  const [prenom, setPrenom] = useState("");
  const [metier, setMetier] = useState("");
  const [selfie, setSelfie] = useState("");
  const [lieu, setLieu] = useState("");
  const [accord, setAccord] = useState(false);
  const [etat, setEtat] = useState("");
  const [avance, setAvance] = useState(0);
  const [erreur, setErreur] = useState("");
  const [serie, setSerie] = useState<SeriePublique | null>(null);
  const [semaine, setSemaine] = useState<SemainePublique | null>(null);
  const [lien, setLien] = useState("");
  const [numero, setNumero] = useState("");
  const [temps, setTemps] = useState(0);
  const cle = useRef<{ slug: string; token: string } | null>(null);
  const tour = useRef(0);
  const toile = useRef<HTMLCanvasElement>(null);
  const entreeSelfie = useRef<HTMLInputElement>(null);
  const entreeLieu = useRef<HTMLInputElement>(null);

  const appel = useCallback(async (action: string, plus: Record<string, unknown> = {}): Promise<Rep | null> => {
    if (!cle.current) return null;
    try {
      const r = await fetch("/api/site-internet/pro/serie", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...cle.current, action, ...plus }) });
      const j = (await r.json().catch(() => ({}))) as Rep;
      if (j.serie) setSerie(j.serie);
      if (j.semaine) setSemaine(j.semaine);
      if (!r.ok) {
        setErreur(j.error || "Ça n’a pas marché.");
        return null;
      }
      return j;
    } catch {
      setErreur("Pas de réseau.");
      return null;
    }
  }, []);

  const recommencer = () => {
    tour.current++;
    cle.current = null;
    setEcran("infos");
    setPrenom("");
    setMetier("");
    setSelfie("");
    setLieu("");
    setAccord(false);
    setErreur("");
    setSerie(null);
    setSemaine(null);
    setLien("");
    setNumero("");
    setAvance(0);
  };

  // ─── 2. la fabrication, jusqu'à l'épisode écrit et dit ───
  const fabriquer = async (reprise = false) => {
    const moi = ++tour.current;
    const encore = () => moi === tour.current;
    setErreur("");
    setEcran("fabrique");
    const nom = prenom.trim();
    if (!reprise) {
      setEtat(`On regarde bien ${nom}…`);
      setAvance(8);
      const r = await fetch("/api/admin/humain/serie-pro/demo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prenom: nom, metier: metier.trim() }) })
        .then((x) => x.json().then((j: Rep) => (x.ok ? j : { error: j.error || "La création a échoué." })))
        .catch(() => ({ error: "Pas de réseau." }) as Rep);
      if (!encore()) return;
      if (r.error || !r.slug || !r.token) return setErreur(r.error || "La création a échoué.");
      cle.current = { slug: r.slug, token: r.token };
      const e = await appel("etat");
      const patron = e?.serie?.personnages.find((p) => p.role === "patron");
      if (!encore()) return;
      if (!patron) return setErreur("Sa série ne s’est pas créée.");
      setEtat("Son Mini-moi arrive !");
      setAvance(20);
      if (!(await appel("selfie", { id: patron.id, selfie, accord: true }))) return;
    }
    // sa troupe : un passage toutes les 6 s, jusqu'à ce que lui, son Ange et son Démon soient prêts
    const debut = Date.now();
    for (;;) {
      if (!encore()) return;
      const r = await appel("avancer");
      const s = r?.serie;
      if (s) {
        const coeur = s.personnages.filter((p) => (COEUR as readonly string[]).includes(p.role));
        const rate = coeur.find((p) => p.fabrication === "rate");
        if (rate) return setErreur(`${rate.nom || "Un personnage"} n’a pas pu se faire${rate.erreur ? ` : ${rate.erreur}` : "."}`);
        const prets = coeur.filter((p) => p.fabrication === "pret").length;
        const images = coeur.filter((p) => p.image).length;
        setAvance(20 + images * 12 + prets * 8);
        setEtat(images < 3 ? (images < 2 ? "Son Mini-moi arrive !" : "Son Ange et son Démon aussi…") : "Ils s’installent…");
        if (prets === COEUR.length) break;
      }
      if (Date.now() - debut > MINUTES_MAX * 60_000) return setErreur("C’est plus long que prévu. Réessaie dans un instant.");
      await new Promise((ok) => setTimeout(ok, 6_000));
    }
    setEtat("On tourne chez lui !");
    setAvance(85);
    if (!(await appel("lancer")) || !encore()) return;
    if (!(await appel("photo", { photo: lieu })) || !encore()) return;
    if (!(await appel("ecrire")) || !encore()) return;
    setAvance(94);
    if (!(await appel("voix", { n: 1 })) || !encore()) return;
    setAvance(100);
    setEcran("pret");
  };

  // ─── 3. l'épisode 1, monté et joué sous ses yeux ; il part en arrière-plan ───
  const jouer = async () => {
    const e = semaine?.episodes.find((x) => x.n === 1);
    if (!serie || !semaine || !e) return;
    setEcran("film");
    await new Promise((ok) => requestAnimationFrame(ok));
    if (!toile.current) return;
    const persos: PersoMontage[] = serie.personnages.map((p) => ({ id: p.id, nom: p.nom, role: p.role, calme: p.rushes.calme, parle: p.rushes.parle, image: p.image }));
    const f = await monterEpisode(
      toile.current,
      {
        photo: semaine.photoUrl ?? "",
        persos,
        repliques: e.repliques.map((r) => ({ qui: r.qui, texte: texteAffiche(r.texte, serie.ton), son: r.son })),
        commerce: serie.commerce.nom,
        n: 1,
        jour: e.jour,
        titre: e.titre,
        aSuivre: A_SUIVRE_DEMO,
      },
      { filmer: true, onTemps: setTemps },
    ).catch(() => null);
    setEcran("fin");
    if (!f) return setErreur(formatEpisode() ? "Le film n’a pas pu se faire. Rejoue-le." : "Ce téléphone ne sait pas filmer l’épisode.");
    const d = await appel("depot", { n: 1, type: f.type });
    if (!d?.jeton || !d.seau || !d.chemin || !d.fichier) return;
    if (!(await deposer(d.seau, d.chemin, d.jeton, f))) return setErreur("L’épisode n’a pas pu partir. Rejoue-le.");
    if (!(await appel("valider-episode", { n: 1, fichier: d.fichier }))) return;
    const l = await appel("lien-episode", { n: 1 });
    if (l?.lien) setLien(new URL(l.lien, window.location.origin).toString());
  };

  const envoyer = () => {
    const n = numeroWhatsApp(numero);
    const texte = `${prenom.trim()}, voici ton épisode 1 : ${lien}`;
    window.open(`https://wa.me/${n}?text=${encodeURIComponent(texte)}`, "_blank", "noopener");
  };

  useEffect(() => () => void tour.current++, []);

  const lirePhoto = async (f: File | undefined, poser: (v: string) => void) => {
    if (f) poser(await reduireSelfie(f).catch(() => ""));
  };
  const coeur = serie?.personnages.filter((p) => (COEUR as readonly string[]).includes(p.role)) ?? [];
  const pretInfos = prenom.trim().length >= 2 && metier.trim().length >= 2 && Boolean(selfie) && Boolean(lieu) && accord;

  return (
    <div className="demo">
      <style>{STYLES}</style>
      {ecran === "infos" && (
        <section className="e" data-demo-infos>
          <h1>Deux photos, et il devient la vedette</h1>
          <input className="champ" value={prenom} onChange={(e) => setPrenom(e.target.value)} placeholder="Son prénom" aria-label="Son prénom" autoComplete="off" data-demo-prenom />
          <input className="champ" value={metier} onChange={(e) => setMetier(e.target.value)} placeholder="Son métier" aria-label="Son métier" autoComplete="off" data-demo-metier />
          <input ref={entreeSelfie} type="file" accept="image/*" capture="user" hidden onChange={(e) => void lirePhoto(e.target.files?.[0], setSelfie)} data-demo-selfie />
          <input ref={entreeLieu} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void lirePhoto(e.target.files?.[0], setLieu)} data-demo-lieu />
          <div className="deux">
            <button type="button" className="cadre" onClick={() => entreeSelfie.current?.click()} style={selfie ? { backgroundImage: `url(${selfie})` } : undefined}>
              {selfie ? <span className="re">Refaire</span> : "📷 Lui"}
            </button>
            <button type="button" className="cadre" onClick={() => entreeLieu.current?.click()} style={lieu ? { backgroundImage: `url(${lieu})` } : undefined}>
              {lieu ? <span className="re">Refaire</span> : "📷 Chez lui"}
            </button>
          </div>
          <label className="accord">
            <input type="checkbox" checked={accord} onChange={(e) => setAccord(e.target.checked)} data-demo-accord />
            Il est d’accord pour que son visage joue dans son épisode.
          </label>
          <button type="button" className="btn" disabled={!pretInfos} onClick={() => void fabriquer()} data-demo-tourner>
            Tourner son épisode
          </button>
          <p className="mot">Environ 0,62 $ d’IA par démo.</p>
        </section>
      )}

      {ecran === "fabrique" && (
        <section className="e fab" style={lieu ? { backgroundImage: `linear-gradient(#0008,#000c), url(${lieu})` } : undefined} data-demo-fabrique>
          <div className="etat">{erreur || etat}</div>
          <div className="troupe">
            {coeur.map((p) => (p.image ? <img key={p.id} src={p.image} alt={p.nom} className={`perso ${p.role}`} /> : null))}
            {!coeur.some((p) => p.image) && selfie && <img src={selfie} alt="" className="selfie" />}
          </div>
          <div className="barre">
            <i style={{ width: `${avance}%` }} />
          </div>
          {erreur ? (
            <button type="button" className="btn" onClick={() => void fabriquer(Boolean(cle.current))} data-demo-reessayer>
              Réessayer
            </button>
          ) : (
            <p className="mot">Quelques minutes. Fais-le parler de son métier.</p>
          )}
        </section>
      )}

      {ecran === "pret" && (
        <section className="e" style={semaine?.photoUrl ? { backgroundImage: `linear-gradient(#0006,#000c), url(${semaine.photoUrl})` } : undefined} data-demo-pret>
          <h1>Tends-lui ton téléphone</h1>
          <p className="mot">Monte le son, et regarde sa tête.</p>
          <button type="button" className="gros" onClick={() => void jouer()} aria-label="Lancer l’épisode" data-demo-jouer>
            ▶
          </button>
        </section>
      )}

      {(ecran === "film" || ecran === "fin") && (
        <section className="e film">
          <canvas ref={toile} width={720} height={1280} className="toile" data-demo-toile />
          {ecran === "film" && (
            <div className="barre bas">
              <i style={{ width: `${temps * 100}%` }} />
            </div>
          )}
          {ecran === "fin" && (
            <div className="fin" data-demo-fin>
              {erreur && <div className="erreur">{erreur}</div>}
              <input className="champ" value={numero} onChange={(e) => setNumero(e.target.value)} inputMode="tel" placeholder="Son WhatsApp" aria-label="Son WhatsApp" autoComplete="off" data-demo-numero />
              <button type="button" className="btn" disabled={!lien || numeroWhatsApp(numero).length < 8} onClick={envoyer} data-demo-envoyer data-lien={lien}>
                {lien ? "Lui envoyer son épisode" : "L’épisode se range…"}
              </button>
              {erreur && (
                <button type="button" className="btn gris" onClick={() => (setErreur(""), void jouer())}>
                  ▶ Rejouer
                </button>
              )}
            </div>
          )}
        </section>
      )}

      <button type="button" className="hors" onClick={recommencer}>
        Recommencer
      </button>
    </div>
  );
}

const STYLES = `
.demo{position:fixed;inset:0;z-index:1000;background:#0d0a1a;color:#f4f0ff;font:16px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;overflow:auto}
.demo *{box-sizing:border-box}
.demo .e{min-height:100dvh;display:flex;flex-direction:column;gap:14px;justify-content:center;padding:24px 20px 80px;max-width:520px;margin:0 auto;background:center/cover no-repeat}
.demo h1{margin:0 0 6px;font-size:30px;line-height:1.1;text-shadow:0 2px 14px #0009}
.demo .champ{width:100%;background:#1a1430e6;border:1px solid #3a2e66;border-radius:16px;padding:15px;font-size:18px;color:inherit}
.demo .deux{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.demo .cadre{position:relative;aspect-ratio:3/4;border:2px dashed #8b5cf6;border-radius:20px;background:#1a1430 center/cover;color:#f4f0ff;font-size:18px;font-weight:800;cursor:pointer}
.demo .cadre .re{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);background:#0009;padding:6px 12px;border-radius:999px;font-size:13px}
.demo .accord{display:flex;gap:10px;align-items:flex-start;font-size:14px;color:#cfc8ea}
.demo .accord input{width:22px;height:22px;flex:none;margin:0}
.demo .btn{width:100%;border:0;border-radius:18px;padding:17px;font-size:18px;font-weight:800;color:#fff;background:linear-gradient(135deg,#8b5cf6,#ff3d8b);cursor:pointer;min-height:56px}
.demo .btn:disabled{opacity:.45}
.demo .btn.gris{background:#251c44;font-size:16px}
.demo .mot{margin:0;text-align:center;color:#cfc8ea;font-size:14px}
.demo .fab{justify-content:flex-end}
.demo .etat{font-size:24px;font-weight:900;text-align:center;text-shadow:0 2px 12px #000}
.demo .troupe{position:relative;height:42vh;display:flex;align-items:flex-end;justify-content:center;gap:2%}
.demo .troupe .perso{height:78%;object-fit:contain;animation:arrive .5s ease-out both;filter:drop-shadow(0 8px 10px #0009)}
.demo .troupe .perso.patron{height:100%;order:2}.demo .troupe .perso.ange{order:1}.demo .troupe .perso.demon{order:3}
.demo .troupe .selfie{height:60%;border-radius:20px;object-fit:cover;opacity:.8}
.demo .barre{height:8px;border-radius:99px;background:#ffffff22;overflow:hidden}
.demo .barre i{display:block;height:100%;background:linear-gradient(90deg,#8b5cf6,#ff3d8b);transition:width .6s}
.demo .gros{width:110px;height:110px;border-radius:50%;border:0;align-self:center;font-size:44px;color:#fff;background:linear-gradient(135deg,#8b5cf6,#ff3d8b);box-shadow:0 10px 40px #8b5cf688;cursor:pointer}
.demo .film{padding:0;justify-content:flex-start;max-width:none;align-items:center;background:#000}
.demo .toile{width:min(100vw,calc(100dvh * 9 / 16));aspect-ratio:9/16;height:auto}
.demo .barre.bas{position:fixed;left:0;right:0;bottom:0;border-radius:0}
.demo .fin{position:fixed;left:0;right:0;bottom:0;padding:22px 20px 70px;background:linear-gradient(#0000,#000e 30%);display:flex;flex-direction:column;gap:12px;max-width:520px;margin:0 auto}
.demo .erreur{color:#ffb4c8;text-align:center;font-size:14px}
.demo .hors{position:fixed;right:12px;bottom:12px;border:0;border-radius:999px;padding:10px 14px;background:#251c44cc;color:#cfc8ea;font-size:13px;cursor:pointer;z-index:5}
@keyframes arrive{from{opacity:0;transform:translateY(30px) scale(.8)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.demo *{animation:none!important;transition:none!important}}
`;
