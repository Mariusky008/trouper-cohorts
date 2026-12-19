"use client";

/**
 * 🎬 LE PORTAIL (lot AM3, `docs/univers/inviter-ajouter-partager.md`, maquette validée le 17 décembre 2026, écrans 3-4) :
 * ce que voit l'invité en ouvrant le lien, sans compte. La figurine de qui l'invite arrive par le portail, lui montre la
 * chaise à son prénom en néon, son vrai dernier post avec « ta place » au bord, puis « Crée ta figurine pour lui répondre ».
 * Les répliques sont celles qu'il a écrites (bulles BD : jamais une voix inventée). ≈ 15 s, « Passer » à tout moment.
 * Avec une figurine sur ce téléphone, il s'assoit tout de suite ; sans, l'invitation le suit (adresse + mémoire du
 * téléphone) jusqu'au bout de l'inscription.
 * 📰 (lot F4, `docs/univers/fil-mini-moi.md`, 19 décembre 2026) : le Mini-moi qui invite est vivant (son rush : moi, moi qui
 * rit, son Ange ou son Démon, celui qu'il a choisi) ; le rond lumineux derrière (le « portail ») est retiré : personne ne
 * le comprenait.
 */
import { useEffect, useState } from "react";
import { DUREES_PORTAIL, PHRASES_PORTAIL as P, TEMPS_PORTAIL, type BandeAnnonceVue } from "@/lib/direct/amis";
import { MEMOIRE_INVITATION } from "@/lib/direct/mes-bandes";
import { RushEnBoucle } from "@/app/univers/visage/figurine-vivante";

const CHAISE = (
  <svg viewBox="0 0 120 170" width="120" height="170" aria-hidden="true">
    <path d="M28 10 Q60 0 92 10 L92 84 L28 84 Z" fill="rgba(255,46,154,.14)" stroke="#ffb3d6" strokeWidth="4" strokeLinejoin="round" />
    <path d="M14 84 H106 Q110 84 110 90 V100 H10 V90 Q10 84 14 84Z" fill="rgba(242,196,107,.2)" stroke="#ffb3d6" strokeWidth="4" />
    <path d="M22 100 L16 166 M98 100 L104 166 M38 100 L36 146 M82 100 L84 146" stroke="#ffb3d6" strokeWidth="5" strokeLinecap="round" />
  </svg>
);

export function Portail({ x, post, aUneFigurine, univers = false }: { x: BandeAnnonceVue | null; post: { photo: string; texte: string } | null; aUneFigurine: boolean; /** l'atelier du selfie ouvert à tous (`universPourTous`) */ univers?: boolean }) {
  const [e, setE] = useState(0);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  const [calme, setCalme] = useState(false);
  useEffect(() => {
    const m = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const lire = () => setCalme(Boolean(m?.matches));
    lire();
    m?.addEventListener?.("change", lire);
    return () => m?.removeEventListener?.("change", lire);
  }, []);
  // (les trois premiers temps passent seuls ; jamais avec « moins d'animations »)
  useEffect(() => {
    if (calme || e >= DUREES_PORTAIL.length) return;
    const t = window.setTimeout(() => setE((v) => (v === e ? v + 1 : v)), DUREES_PORTAIL[e]);
    return () => window.clearTimeout(t);
  }, [e, calme]);

  if (!x)
    return (
      <main className="po po-fin">
        <p>{P.partie}</p>
        <a className="po-cta" href="/collection">
          ClikMe
        </a>
        <style>{STYLES_PORTAIL}</style>
      </main>
    );

  const hote = x.hote.prenom || "Ton ami";
  const sansPost = !post;
  const suivant = () => setE((v) => Math.min(TEMPS_PORTAIL - 1, sansPost && v === 3 ? 5 : v + 1));
  const bulle = e === 0 ? "" : e === 1 ? x.repliques[0] : e === 2 ? x.repliques[1] : e === 3 ? x.repliques[2] : e === 4 ? x.repliques[3] : x.repliques[4];

  async function venir() {
    setErreur("");
    if (!aUneFigurine) {
      try {
        window.localStorage.setItem(MEMOIRE_INVITATION, x!.table);
      } catch {
        /* rien : l'adresse la porte aussi */
      }
      // (🐞 l'audit du 18/12 : tout droit au selfie, l'invitation dans l'adresse — l'inscription le ramène à sa place)
      window.location.assign(univers ? `/univers/figurine?invite=${encodeURIComponent(x!.table)}${x!.pour ? `&prenom=${encodeURIComponent(x!.pour)}` : ""}` : `/collection?bande-amis=${encodeURIComponent(x!.table)}#groupes`);
      return;
    }
    setOccupe(true);
    const r = await fetch("/api/direct/bande-amis", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "rejoindre", bande: x!.table }) }).catch(() => null);
    const j = ((await r?.json().catch(() => null)) ?? {}) as { error?: string; procheSeulement?: true };
    setOccupe(false);
    if (!r?.ok) return setErreur(j.error || P.reseau);
    window.location.assign(j.procheSeulement ? "/collection#proches" : "/collection#groupes");
  }

  const classe = `po-hote${e === 1 ? " arrive" : ""}${e >= 5 ? " rit" : ""}`;
  const figurine = x.mini ? (
    <span className={`${classe} vivant ${x.mini.qui}`} role="img" aria-label={hote} data-mini={x.mini.qui}>
      <RushEnBoucle r={x.mini.rush} fond="transparent" style={{ width: "100%", aspectRatio: "9 / 16", display: "block" }} />
    </span>
  ) : x.hote.figurine ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={classe} src={x.hote.figurine} alt={hote} draggable={false} />
  ) : null;

  return (
    <main className={`po e${e}${calme ? " calme" : ""}`} data-portail={e} onClick={() => e < 3 && suivant()}>
      {e < 5 && (
        <button
          type="button"
          className="po-passer"
          onClick={(ev) => {
            ev.stopPropagation();
            setE(5);
          }}
          data-passer
        >
          {P.passer}
        </button>
      )}

      {e === 0 && (
        <section className="po-scene">
          <h1 className="po-neon po-titre">{P.attendu(x.pour)}</h1>
        </section>
      )}

      {(e === 1 || e === 2 || e === 3) && (
        <section className="po-scene">
          <div className="po-sol">
            {figurine}
            {e >= 2 && (
              <span className="po-chaise">
                <b className="po-neon">{(x.pour || "TOI").toUpperCase()}</b>
                {CHAISE}
              </span>
            )}
          </div>
          {bulle && <p className="po-bulle">{bulle}</p>}
          {e === 3 && (
            <button
              type="button"
              className="po-cta po-neon-bord"
              onClick={(ev) => {
                ev.stopPropagation();
                suivant();
              }}
              data-entrer
            >
              {P.entrer}
            </button>
          )}
        </section>
      )}

      {e === 4 && post && (
        <section className="po-scene po-post">
          <small>{P.sonPost(hote)}</small>
          <div className="po-photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.photo} alt={P.sonPost(hote)} />
            <p className="po-bulle petite">{post.texte}</p>
            <div className="po-rebord">
              {figurine}
              <span className="po-place">{P.taPlace}</span>
            </div>
          </div>
          <p className="po-expl">{P.explication(hote)}</p>
          <p className="po-bulle">{bulle}</p>
          <button type="button" className="po-cta" onClick={suivant} data-et-toi>
            {P.etToi}
          </button>
        </section>
      )}

      {e === 5 && (
        <section className="po-scene">
          <div className="po-sol">
            {figurine}
            <span className="po-chaise assise">
              <b className="po-neon">{(x.pour || "TOI").toUpperCase()}</b>
              <span className="po-silhouette" aria-hidden="true" />
              {CHAISE}
            </span>
          </div>
          <p className="po-bulle">{bulle}</p>
          <h1 className="po-neon po-identite">{P.identite}</h1>
          <button type="button" className="po-cta" onClick={() => void venir()} disabled={occupe} data-creer>
            {aUneFigurine ? P.rejoindre(hote) : P.creer}
          </button>
          {!aUneFigurine && <small className="po-mini">{P.creerDit}</small>}
          {erreur && (
            <p className="po-erreur" role="alert">
              {erreur}
            </p>
          )}
          <button type="button" className="po-lien" onClick={() => setE(0)} data-revoir>
            {P.revoir}
          </button>
          <small className="po-mini">{P.prive}</small>
        </section>
      )}

      {e < 3 && <span className="po-toucher">{P.toucher}</span>}
      <style>{STYLES_PORTAIL}</style>
    </main>
  );
}

const STYLES_PORTAIL = `
body{margin:0;background:#0b0806}
.po{position:relative;min-height:100dvh;max-width:520px;margin:0 auto;box-sizing:border-box;padding:calc(18px + env(safe-area-inset-top)) 18px calc(24px + env(safe-area-inset-bottom));display:flex;flex-direction:column;color:#fff4e6;font-family:var(--font-poppins,Poppins),system-ui,sans-serif;background:radial-gradient(120% 60% at 50% 30%,#4a1626,#1c1411 55%,#0b0806);overflow:hidden;-webkit-tap-highlight-color:transparent}
.po-fin{align-items:center;justify-content:center;gap:16px;text-align:center}
.po-neon{color:#ffe3f1;text-shadow:0 0 6px #FF2E9A,0 0 16px #FF2E9A,0 0 30px #F2C46B}
.po-passer{position:absolute;top:calc(12px + env(safe-area-inset-top));right:12px;z-index:3;min-height:44px;padding:0 14px;border:0;border-radius:22px;background:rgba(255,255,255,.1);color:#fff4e6;font:inherit;font-weight:700;cursor:pointer}
.po-scene{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center;animation:po-entre .5s ease-out}
@keyframes po-entre{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}
@keyframes po-pulse{50%{transform:scale(1.04);box-shadow:0 0 50px #FF2E9A,inset 0 0 60px #F2C46B,0 0 110px rgba(242,196,107,.6)}}
.po-titre{margin:0;font-size:28px;font-weight:900;line-height:1.15;text-wrap:balance}
.po-sol{position:relative;display:flex;align-items:flex-end;justify-content:center;gap:12px;min-height:260px}
.po-hote{width:170px;height:auto;max-height:280px;object-fit:contain;filter:drop-shadow(0 10px 18px rgba(0,0,0,.5))}
.po-hote.vivant{display:block;height:auto;max-height:none}
.po-hote.vivant.ange{filter:drop-shadow(0 0 14px rgba(255,236,170,.55)) drop-shadow(0 10px 18px rgba(0,0,0,.5))}
.po-hote.vivant.demon{filter:drop-shadow(0 0 14px rgba(255,46,90,.5)) drop-shadow(0 10px 18px rgba(0,0,0,.5))}
.po-hote.arrive{animation:po-marche 1.6s cubic-bezier(.2,.8,.3,1)}
@keyframes po-marche{from{transform:translateX(-140%) rotate(-4deg)}60%{transform:translateX(6%) rotate(2deg)}to{transform:none}}
.po-hote.rit{animation:po-rit .9s ease-in-out 2}
@keyframes po-rit{25%{transform:translateY(-8px) rotate(-3deg)}75%{transform:translateY(-4px) rotate(3deg)}}
.po-chaise{position:relative;display:block;filter:drop-shadow(0 0 6px #FF2E9A) drop-shadow(0 0 16px #F2C46B);animation:po-entre .6s ease-out}
.po-chaise svg{display:block}
.po-chaise b{position:absolute;top:16px;left:0;right:0;font-size:13px;letter-spacing:1px;z-index:1}
.po-silhouette{position:absolute;left:30px;bottom:66px;width:60px;height:86px;border-radius:30px 30px 10px 10px;background:radial-gradient(circle at 50% 22%,rgba(255,227,241,.55) 0 15px,transparent 16px),radial-gradient(ellipse at 50% 100%,rgba(255,227,241,.4) 0 30px,transparent 31px);animation:po-pulse 2.2s ease-in-out infinite}
.po-bulle{max-width:340px;margin:0;padding:10px 14px;background:#fff4e6;color:#1a0f0a;border:3px solid #1a0f0a;border-radius:18px 18px 18px 4px;font-family:Bangers,Poppins,system-ui,sans-serif;font-size:21px;line-height:1.1;letter-spacing:.3px;animation:po-entre .4s ease-out}
.po-bulle.petite{position:absolute;top:10px;left:10px;right:10px;max-width:none;font-size:16px}
.po-cta{display:flex;align-items:center;justify-content:center;width:100%;max-width:380px;min-height:56px;border:0;border-radius:18px;background:linear-gradient(90deg,#FF2E9A,#F2C46B);color:#fff;font:inherit;font-size:17px;font-weight:900;text-decoration:none;cursor:pointer;box-shadow:0 8px 28px rgba(255,46,154,.4)}
.po-cta:disabled{opacity:.6}
.po-cta:focus-visible,.po-lien:focus-visible,.po-passer:focus-visible{outline:3px solid #fff;outline-offset:2px}
.po-neon-bord{letter-spacing:1px}
.po-post small{color:#cdb8a4;font-weight:700}
.po-photo{position:relative;width:100%;max-width:360px;border-radius:20px;overflow:hidden;background:#000}
.po-photo>img{display:block;width:100%;aspect-ratio:4/5;object-fit:cover}
.po-rebord{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:flex-end;justify-content:space-between;padding:0 10px 6px;background:linear-gradient(transparent,rgba(0,0,0,.55))}
.po-rebord .po-hote{width:96px;max-height:140px;animation:none}
.po-place{display:grid;place-items:center;width:84px;height:110px;border:2.5px dashed #F2C46B;border-radius:16px;color:#F2C46B;font-weight:900;font-size:14px;box-shadow:0 0 18px rgba(242,196,107,.45);animation:po-pulse 2.2s ease-in-out infinite}
.po-expl{margin:0;max-width:360px;font-size:15px;line-height:1.4;color:#e8d6c4}
.po-identite{margin:0;font-size:22px;font-weight:900;line-height:1.2}
.po-mini{max-width:360px;color:#cdb8a4;font-size:12.5px}
.po-lien{min-height:44px;border:0;background:none;color:#fff4e6;font:inherit;font-weight:700;cursor:pointer}
.po-erreur{margin:0;color:#ff9fb8;font-size:14px}
.po-toucher{align-self:center;color:#cdb8a4;font-size:13px;opacity:.8}
.po.calme *,.po.calme{animation:none!important}
@media (prefers-reduced-motion:reduce){.po *{animation:none!important}}
`;
