"use client";

/**
 * 🎬 UNE SCÈNE EN PLEIN ÉCRAN, ses boutons posés dessus (`docs/univers/album.md` § 33, maquette
 * https://claude.ai/artifact/2q9FouQD5sML5UFM45ysUo). Sur un ordinateur, la scène garde son format de téléphone et les boutons
 * passent à côté. « Créer », l'atelier, ce qui s'achète, un clip, un souvenir : tous la partagent.
 */
import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import type { RoleMini } from "@/lib/direct/mini-clikme";
import { EcranMini, Trace } from "./ecrans";

const STYLES = `
.pm-cr{position:fixed;inset:0;z-index:5;background:#160d1f;color:#fff;overflow:hidden;font:700 16px/1.35 var(--pm-texte),system-ui,sans-serif}
.pm-cr h1,.pm-cr-feuille h2{margin:0;font:800 22px/1.12 var(--pm-texte),sans-serif;text-wrap:balance}
.pm-cr p{margin:0}
.pm-cr button,.pm-cr-feuille button{-webkit-tap-highlight-color:transparent}
.pm-cr :focus-visible,.pm-cr-feuille :focus-visible{outline:3px solid #ffe27a;outline-offset:2px}
.pm-cr-vue,.pm-cadre,.pm-cr-defile{position:absolute;inset:0;overflow:hidden}
.pm-planche{position:absolute;left:50%;top:0;height:max(100%,177.78cqw);aspect-ratio:9/16;transform:translate(-50%,var(--dy,0));transition:transform .25s}
.pm-cadre{container-type:size}
.pm-planche canvas{display:block;width:100%;height:100%}
.pm-cr-vue>img.net,.pm-cr-vue>video.net{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 0}
.pm-cr-vue>img.trouble{position:absolute;inset:-30px;width:calc(100% + 60px);height:calc(100% + 60px);object-fit:cover;filter:blur(24px) brightness(.5)}
.pm-cr-vue>.pm-demi{position:absolute;left:0;right:0;top:64px}
.pm-cr-defile{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}
.pm-cr-defile::-webkit-scrollbar,.pm-cr-bande::-webkit-scrollbar{display:none}
.pm-cr-defile>section{position:relative;flex:0 0 100%;scroll-snap-align:center;scroll-snap-stop:always}
.pm-cr-ombre{position:absolute;inset:0;pointer-events:none;background:linear-gradient(#160d1fb0,#160d1f00 13%)}
.pm-cr-tete{position:absolute;z-index:3;left:0;right:0;top:env(safe-area-inset-top);min-height:64px;display:flex;align-items:center;gap:8px;padding:8px 12px 0}
.pm-cr-tete h1{flex:1;text-align:left;min-width:0;font-size:clamp(18px,5.4vw,22px);text-shadow:0 2px 10px #000a;overflow-wrap:anywhere}
.pm-cr-rond{width:48px;height:48px;border:0;border-radius:50%;background:#160d1f99;color:#fff;cursor:pointer;display:grid;place-items:center;flex:none;overflow:hidden;padding:0}
.pm-cr-rond[aria-pressed=true]{background:#ffe27a;color:#1c1026}
.pm-tete-mini{display:block;overflow:hidden;border-radius:50%;border:2px solid #ffe6a8;background:linear-gradient(#8a5a3c,#d99a6a);flex:none}
.pm-tete-mini.ange{background:linear-gradient(#5f9bd8,#bcdcf5)}.pm-tete-mini.demon{background:linear-gradient(#5a1230,#2c0d1d)}
.pm-tete-mini img{display:block;height:200%;max-width:none;margin:4% auto 0;position:relative;left:50%;transform:translateX(-50%)}
.pm-cr-rappel{position:absolute;z-index:3;left:50%;top:calc(66px + env(safe-area-inset-top));transform:translateX(-50%);max-width:calc(100% - 24px);min-height:44px;border:1px solid #ffffff3d;border-radius:99px;background:#1d1229c7;-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);color:#fff;cursor:pointer;padding:6px 18px;font:800 15px/1.15 var(--pm-texte),sans-serif;display:flex;align-items:center;gap:8px;width:max-content}
.pm-cr-rappel i{width:10px;height:10px;border-radius:50%;background:#ffd23f;flex:none}
.pm-cr-bas{position:absolute;z-index:3;left:0;right:0;bottom:0;padding:54px 12px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(#160d1f00,#160d1fcc 40%,#160d1ff2)}
.pm-cr-outils{display:flex;flex-direction:column;gap:10px}
.pm-cr-outils>.pm-cr-btn{align-self:stretch}
.pm-cr-btn{min-height:54px;border:0;border-radius:99px;padding:8px 26px;font:800 18px/1.15 var(--pm-texte),sans-serif;color:#fff;display:flex;align-items:center;justify-content:center;gap:9px;text-align:center;text-decoration:none;background:linear-gradient(180deg,#e8278a,#c41468);box-shadow:0 8px 22px #0006;cursor:pointer;flex:none}
.pm-cr-btn.or{background:linear-gradient(180deg,#fff3d6,#ffd98a);color:#1c1026}
.pm-cr-btn.verre{min-height:48px;background:#160d1f99;border:1.5px solid #ffffff4d;box-shadow:none;font-size:16px}
.pm-cr-btn:disabled{opacity:.5;cursor:default}
.pm-cr.idees .pm-cr-outils>.pm-cr-btn{align-self:center}
.pm-cr-rangee{display:flex;align-items:center;gap:10px}.pm-cr-rangee>.pm-cr-btn{flex:1;min-width:0}
.pm-cr-rangee>.pm-cr-rond,.pm-cr-rond.fin{width:54px;height:54px;border:1.5px solid #ffffff4d}
.pm-cr-pour{border-radius:50%;flex:none;width:40px;height:40px;overflow:hidden;border:2px solid #ffe6a8;background:#4a1740;color:#ffd23f;font:800 18px/36px var(--pm-texte),sans-serif;text-align:center}.pm-cr-pour img{display:block;height:200%;max-width:none;margin-top:4%;position:relative;left:50%;transform:translateX(-50%)}
.pm-cr-lien{align-self:center;border:0;background:none;color:#ffffffd9;text-decoration:underline;cursor:pointer;min-height:44px;padding:0 14px;font:700 15px var(--pm-texte),sans-serif}
.pm-cr-bande{display:flex;align-items:flex-start;gap:8px;overflow-x:auto;scrollbar-width:none;margin:0 -12px;padding:4px 14px;flex:none}
.pm-cr-bande.centre{justify-content:safe center}
.pm-cr-bande button{flex:none;width:66px;border:0;background:none;padding:0;cursor:pointer;text-align:center;color:#ffffffd9;font:800 13px/1.1 var(--pm-texte),sans-serif}
.pm-cr-bande button>.v{position:relative;display:grid;place-items:center;height:66px;margin-bottom:5px;border-radius:18px;overflow:hidden;border:2px solid #ffffff40;background:#2c1b3a center/cover;color:#ffe27a}
.pm-cr-bande .v>img{position:absolute;left:50%;top:10%;transform:translateX(-50%);max-width:none}
.pm-cr-bande [aria-pressed=true]{color:#fff}
.pm-cr-bande [aria-pressed=true]>.v{border-color:#ffe27a;box-shadow:0 0 0 2px #ffe27a}
.pm-cr-bande.petites button{width:54px}.pm-cr-bande.petites button>.v{height:54px;margin:0;border-radius:16px}
.pm-cr-bande.noms button{width:auto;min-height:44px;border-radius:99px;padding:0 16px;font-size:15px;color:#fff;background:#160d1f99;border:1.5px solid #ffffff4d}
.pm-cr-bande.noms [aria-pressed=true]{background:#ffe27a;color:#1c1026;border-color:#ffe27a}
.pm-dire{display:flex;align-items:center;gap:8px;border-radius:99px;padding:5px 6px 5px 7px;background:#1d1229b3;-webkit-backdrop-filter:blur(18px) saturate(1.3);backdrop-filter:blur(18px) saturate(1.3);border:1px solid #ffffff40}
.pm-dire input{flex:1;min-width:0;height:44px;border:0;border-radius:12px;background:none;color:#fff;font:700 17px var(--pm-texte),sans-serif;padding:0 6px}
.pm-cr .pm-dire input:focus-visible{outline:0}.pm-dire:focus-within{border-color:#ffe27a}
.pm-dire .pm-cr-rond{width:42px;height:42px}
.pm-dire .ecoute{background:#e8278a;animation:pm-bat .7s infinite alternate}@keyframes pm-bat{to{transform:scale(1.12)}}
.pm-dire .dite{background:#ffe27a;color:#1c1026}
.pm-cr-choix{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.pm-cr-choix button{min-height:50px;border-radius:18px;border:1.5px solid #ffffff4d;background:#160d1f80;color:#fff;cursor:pointer;font:800 15px/1.15 var(--pm-texte),sans-serif;padding:4px 8px}
.pm-cr-choix [aria-pressed=true]{background:#ffe27a;color:#1c1026;border-color:#ffe27a}
.pm-cr-dit{text-align:center;color:#ffe27a;font-weight:800;font-size:15px}
.pm-cr-erreur{margin:0;text-align:center;font-weight:800;color:#ffc2d8}
.pm-cr-mots{display:flex;flex-direction:column;gap:8px;text-align:center}
.pm-cr-mots h1{font-size:30px;line-height:1.05}
.pm-cr-mots p{color:#ffffffe0;text-wrap:balance}
.pm-cr small{font-size:14px;color:#ffffffd0;text-align:center}
.pm-cr-deux{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px}
.pm-cr-regle{display:flex;align-items:center;gap:12px;min-height:52px;border:1px solid #ffffff40;border-radius:20px;background:#1d1229b3;color:#fff;cursor:pointer;padding:6px 14px;text-align:left;font:800 16px/1.15 var(--pm-texte),sans-serif}
.pm-cr-regle small{display:block;text-align:left}
.pm-cr-filme{position:absolute;z-index:3;left:50%;top:calc(74px + env(safe-area-inset-top));transform:translateX(-50%);border-radius:99px;background:#e0187c;padding:7px 16px;font-weight:800}
.pm-cr-vide{position:absolute;inset:0;display:grid;place-items:center;border:0;background:#160d1fb8;color:#fff;cursor:pointer;font:800 20px var(--pm-texte),sans-serif}
.pm-cr-vide span{display:flex;flex-direction:column;align-items:center;gap:12px;margin-bottom:26%}
.pm-cr-vide i{width:86px;height:86px;border-radius:50%;border:3px dashed #ffe27a;color:#ffe27a;display:grid;place-items:center}
.pm-cr-fond{position:fixed;inset:0;z-index:20;background:#160d1f99;animation:pm-voit .2s}@keyframes pm-voit{from{opacity:0}}
.pm-cr-feuille{position:fixed;z-index:21;left:0;right:0;bottom:0;max-width:560px;margin:0 auto;max-height:min(88%,820px);overflow-y:auto;border-radius:30px 30px 0 0;padding:20px 16px calc(20px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:14px;background:#1d1229ee;-webkit-backdrop-filter:blur(20px) saturate(1.3);backdrop-filter:blur(20px) saturate(1.3);border:1px solid #ffffff2e;color:#fff;outline:0;font:700 16px/1.35 var(--pm-texte),sans-serif;animation:pm-monte .28s cubic-bezier(.2,.9,.3,1)}
@keyframes pm-monte{from{transform:translateY(60px);opacity:0}}
.pm-cr-feuille>*{flex:none}
.pm-cr-feuille h3{margin:4px 0 -4px;font:800 17px/1.2 var(--pm-texte),sans-serif;display:flex;justify-content:space-between;gap:10px}
.pm-cr-six{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.pm-cr-six.quatre{grid-template-columns:repeat(4,minmax(0,1fr))}
.pm-cr-six button{position:relative;height:122px;border-radius:20px;overflow:hidden;border:2px solid #ffffff33;background:#2c1b3a center/cover;color:#fff;cursor:pointer;display:flex;align-items:flex-end;justify-content:center;padding:0 2px 7px;font:800 14px/1.1 var(--pm-texte),sans-serif}
.pm-cr-six.super{grid-template-columns:1fr;margin-bottom:10px}
.pm-cr-six.super button{height:148px;border-color:#ffcf56;background-position:50% 40%;font-size:16px}
.pm-cr-six.super img{height:190px}
.pm-cr-six.super b{background:linear-gradient(180deg,#33260f,#140e06);color:#ffe9b0;border:1.500px solid #ffcf56;padding:4px 14px}
.pm-cr-six.quatre button{height:104px;font-size:12px}
.pm-cr-six img{position:absolute;left:50%;top:9px;height:150px;transform:translateX(-50%);max-width:none}
.pm-cr-six.quatre img{height:124px;top:6px}
.pm-cr-six b{position:relative;background:#160d1fd9;border-radius:99px;padding:3px 9px;font-weight:800;max-width:100%}
.pm-cr-six [aria-pressed=true]{border-color:#ffe27a;box-shadow:0 0 0 1px #ffe27a}
.pm-cr .pm-cadenas,.pm-cr-feuille .pm-cadenas{right:5px;bottom:5px;color:#ffe27a}
.pm-cr-six .pm-cadenas{bottom:auto;top:6px;right:6px}
.pm-cr-feuille .pm-mouv{margin:0}.pm-cr-feuille .pm-mouv button{height:74px;border:1px solid #ffffff3d;background:#ffffff14;border-radius:18px}
.pm-cr-feuille .pm-amis{margin:0}
.pm-cr-prix{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:52px;border-radius:18px;border:1.5px solid #ffffff40;background:#ffffff0f;color:#fff;cursor:pointer;padding:6px 16px;text-align:left;font:800 17px/1.15 var(--pm-texte),sans-serif}
.pm-cr-prix span:last-child{color:#ffe27a;font-size:20px;white-space:nowrap}
.pm-cr-prix[aria-pressed=true]{border-color:#ffe27a}
.pm-cr-prix.seul{border:0;background:none;padding:0;cursor:default;font-size:22px;min-height:34px}.pm-cr-prix.seul span:last-child{font-size:26px}
.pm-cr-case{display:flex;gap:11px;align-items:center;font-size:15px;line-height:1.3;cursor:pointer;min-height:44px}
.pm-cr-case input{width:26px;height:26px;flex:none;margin:0;accent-color:#e8278a}
.pm-cr-code{width:100%;height:48px;border-radius:16px;border:1px solid #ffffff4d;background:#ffffff14;color:#fff;text-align:center;font:700 16px var(--pm-texte),sans-serif;padding:0 14px}
.pm-cr-code::placeholder{color:#ffffffd0}
.pm-cr-panneau{border-radius:28px 28px 0 0;margin:0 -12px calc(-14px - env(safe-area-inset-bottom));padding:18px 16px calc(16px + env(safe-area-inset-bottom));background:#1d1229e0;-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);border:1px solid #ffffff2e;display:flex;flex-direction:column;gap:11px;max-height:74dvh;overflow-y:auto}
.pm-cr-panneau>*{flex:none}
.pm-cr-gens{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 6px}
.pm-cr-gens button{position:relative;border:0;background:none;color:#fff;cursor:pointer;padding:0;display:flex;flex-direction:column;align-items:center;gap:6px;font:800 14px/1.15 var(--pm-texte),sans-serif;min-width:0}
.pm-cr-gens .t{width:66px;height:66px;border-radius:50%;border:2.5px solid #ffe6a8;overflow:hidden;background:#4a1740;color:#ffd23f;display:block;font-size:26px;line-height:61px;text-align:center}
.pm-cr-gens .t img{display:block;height:200%;max-width:none;margin-top:4%;position:relative;left:50%;transform:translateX(-50%)}
.pm-cr-gens [aria-pressed=true] .t{border-color:#ff4fa3;box-shadow:0 0 0 3px #ff4fa3}
.pm-cr-gens i{position:absolute;right:calc(50% - 38px);top:44px;width:26px;height:26px;border-radius:50%;background:#d0156f;display:grid;place-items:center;border:2px solid #1d1229}
.pm-cr-gens .nom{max-width:100%;overflow:hidden;text-overflow:ellipsis}
.pm-cr-envoi{display:flex;gap:14px;align-items:center}
.pm-cr-envoi>img,.pm-cr-envoi>video{width:72px;height:96px;border-radius:14px;object-fit:cover;border:2px solid #fff;flex:none}
.pm-cr-dehors{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px;border-top:1px solid #ffffff26;padding-top:14px}
.pm-cr-dehors button{min-height:52px;border:0;border-radius:18px;background:#ffffff1f;color:#fff;cursor:pointer;font:800 14px/1.1 var(--pm-texte),sans-serif;display:flex;align-items:center;justify-content:center;gap:7px;padding:4px 6px}
.pm-eclats i{position:absolute;z-index:2;left:50%;top:34%;width:9px;height:14px;pointer-events:none;animation:pm-jaillit 1.3s cubic-bezier(.1,.7,.4,1) both}@keyframes pm-jaillit{to{transform:translate(var(--x),var(--y)) rotate(400deg);opacity:0}}
@media (max-height:690px) and (max-width:899px){.pm-cr-outils{gap:8px}.pm-cr-bande button{width:58px;font-size:12.5px}.pm-cr-bande button>.v{height:52px;border-radius:15px;margin-bottom:3px}.pm-cr-btn{min-height:48px;font-size:17px}.pm-cr-mots h1{font-size:25px}.pm-cr-panneau{gap:8px;padding-top:14px}}
@media (min-width:900px){
.pm-cr{background:none;display:flex;align-items:center;justify-content:center;gap:clamp(40px,6vw,96px);padding:24px 40px}
.pm-cr.chez{left:404px;padding:24px;gap:clamp(20px,3vw,72px);contain:paint}
.pm-cr.chez .pm-cr-vue{height:auto;width:min(54%,calc((100dvh - 48px)*.5625),495px)}.pm-cr.chez .pm-cr-tete h1{font-size:clamp(20px,2vw,30px)}.pm-cr.chez .pm-cr-cote{width:auto;flex:0 1 440px;min-width:0}
.pm-cr-vue{position:relative;inset:auto;flex:none;height:min(100%,880px);aspect-ratio:9/16;border-radius:34px;box-shadow:0 24px 70px #0009;background:#160d1f}
.pm-cr-cote{width:min(440px,44vw);max-height:100%;overflow-y:auto;display:flex;flex-direction:column;gap:20px;padding:6px}
.pm-cr-tete,.pm-cr-bas,.pm-cr-rappel{position:static;transform:none}
.pm-cr-tete{padding:0;min-height:48px}.pm-cr-tete h1{font-size:30px}
.pm-cr-rappel{align-self:flex-start}
.pm-cr-bas{background:none;padding:0}
.pm-cr-outils{gap:16px}
.pm-cr.idees .pm-cr-outils>.pm-cr-btn{align-self:stretch;order:2}
.pm-cr-bande{flex-wrap:wrap;margin:0;padding:3px;gap:12px}
.pm-cr.idees .pm-cr-bande{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}.pm-cr.idees .pm-cr-bande button{width:auto}.pm-cr.idees .pm-cr-bande button>.v{height:auto;aspect-ratio:1}
.pm-cr-mots,.pm-cr-mots h1{text-align:left}.pm-cr-mots h1{font-size:38px}
.pm-cr-bande.centre{justify-content:flex-start}
.pm-cr small{text-align:left}
.pm-cr-panneau{margin:0;border-radius:28px;max-height:none;padding:20px}
.pm-cr-feuille{bottom:auto;top:50%;transform:translateY(-50%);border-radius:30px;animation:pm-voit .2s}
}
@media (prefers-reduced-motion:reduce){.pm-cr *,.pm-cr-feuille,.pm-cr-fond{animation:none!important;transition:none!important}}
`;

type Pleine = {
  decor: RoleMini;
  /** ce qui remplit l'écran */
  vue: ReactNode;
  retour?: () => void;
  titre?: ReactNode;
  /** les boutons ronds, en haut à droite */
  droite?: ReactNode;
  rappel?: ReactNode;
  children: ReactNode;
  /** où commencent ses boutons (la scène remonte juste au-dessus) */
  outils?: RefObject<HTMLDivElement | null>;
  /** 💬 sur un ordinateur, « Messages » et le menu restent à gauche (sur un téléphone, la scène prend tout) */
  chez?: { nav: ReactNode; cote: ReactNode };
  /** l’accueil de « Créer » : ses idées en grand */
  idees?: boolean;
  attente?: string;
  erreur?: string;
  feuille?: ReactNode;
};
export function PleineScene({ decor, vue, retour, titre, droite, rappel, children, outils, chez, idees, attente, erreur, feuille }: Pleine) {
  return (
    <EcranMini
      plein
      decor={decor}
      titre={<span />}
      nav={chez?.nav}
      cote={chez?.cote}
      tchat={chez ? "liste creer sans-nav" : undefined}
      attente={attente}
      dessus={
        <>
          <style>{STYLES}</style>
          <div className={`pm-cr${chez ? " chez" : ""}${idees ? " idees" : ""}`}>
            <div className="pm-cr-vue">
              {vue}
              <i className="pm-cr-ombre" />
            </div>
            <div className="pm-cr-cote">
              <div className="pm-cr-tete">
                {retour ? (
                  <button type="button" className="pm-cr-rond" onClick={retour} aria-label="Retour">
                    <Trace t="retour" />
                  </button>
                ) : null}
                {titre ?? <span style={{ flex: 1 }} />}
                {droite}
              </div>
              {rappel}
              <div className="pm-cr-bas">
                <div className="pm-cr-outils" ref={outils}>
                  {erreur ? (
                    <p className="pm-cr-erreur" role="alert">
                      {erreur}
                    </p>
                  ) : null}
                  {children}
                </div>
              </div>
            </div>
          </div>
          {feuille}
        </>
      }
    >
      {null}
    </EcranMini>
  );
}

/** Sa tête, dans un rond. */
export function Tete({ src, role, taille = 48 }: { src: string; role?: RoleMini; taille?: number }) {
  return (
    <span className={`pm-tete-mini ${role ?? ""}`} style={{ width: taille, height: taille }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" />
    </span>
  );
}

/** Une feuille qui monte du bas (au milieu, sur un ordinateur). */
export function FeuilleEnBas({ nom, fermer, children, ...plus }: { nom: string; fermer: () => void; children: ReactNode }) {
  const boite = useRef<HTMLDivElement | null>(null);
  const ici = useRef(fermer);
  useEffect(() => {
    ici.current = fermer;
  });
  useEffect(() => {
    boite.current?.focus();
    const touche = (e: KeyboardEvent) => e.key === "Escape" && ici.current();
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, []);
  return (
    <>
      <style>{STYLES}</style>
      <div className="pm-cr-fond" onClick={fermer} />
      <div className="pm-cr-feuille" role="dialog" aria-modal="true" aria-label={nom} tabIndex={-1} ref={boite} {...plus}>
        {children}
      </div>
    </>
  );
}
/** 🎉 */
export const Eclats = () => (
  <span className="pm-eclats" aria-hidden="true">
    {Array.from({ length: 30 }, (_, i) => {
      const a = (i / 30) * 6.283;
      return <i key={i} style={{ "--x": `${Math.round(Math.cos(a) * (120 + (i % 3) * 50))}px`, "--y": `${Math.round(Math.sin(a) * (140 + (i % 4) * 45))}px`, background: ["#ff4fa3", "#ffd23f", "#4fd1ff", "#fff"][i % 4] } as React.CSSProperties} />;
    })}
  </span>
);
