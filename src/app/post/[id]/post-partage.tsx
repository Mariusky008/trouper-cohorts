"use client";

/**
 * 📤 LE POST PARTAGÉ, VU SANS COMPTE (lot AM7, `docs/univers/inviter-ajouter-partager.md`, maquette validée le 17 décembre
 * 2026, écran 8) : ma photo, ma figurine assise sur le bord bas avec ma phrase en bulle (jamais une voix), une place libre
 * qui brille à côté d'elle, puis « Crée ton Mini-moi pour t'asseoir ». Avec une figurine sur ce téléphone, on rejoint ma
 * table tout de suite ; sans, l'invitation suit (adresse + mémoire du téléphone) jusqu'au bout de l'inscription.
 */
import { useState } from "react";
import { PHRASES_PARTAGE as P, type PartageVue } from "@/lib/direct/amis";
import { MEMOIRE_INVITATION } from "@/lib/direct/mes-bandes";

export function PostPartage({ x, aUneFigurine }: { x: PartageVue | null; aUneFigurine: boolean }) {
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");

  if (!x)
    return (
      <main className="pp pp-fin">
        <p>{P.partie}</p>
        <a className="pp-cta" href="/collection">
          ClikMe
        </a>
        <style>{STYLES_POST_PARTAGE}</style>
      </main>
    );

  const hote = x.hote.prenom || "Ton ami";

  async function venir() {
    setErreur("");
    if (!aUneFigurine) {
      try {
        window.localStorage.setItem(MEMOIRE_INVITATION, x!.table);
      } catch {
        /* rien : l'adresse la porte aussi */
      }
      window.location.assign(`/collection?bande-amis=${encodeURIComponent(x!.table)}#groupes`);
      return;
    }
    setOccupe(true);
    const r = await fetch("/api/direct/bande-amis", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "rejoindre", bande: x!.table }) }).catch(() => null);
    const j = ((await r?.json().catch(() => null)) ?? {}) as { error?: string; procheSeulement?: true };
    setOccupe(false);
    if (!r?.ok) return setErreur(j.error || P.reseau);
    window.location.assign(j.procheSeulement ? "/collection#proches" : "/collection#groupes");
  }

  return (
    <main className="pp" data-post-partage={x.id}>
      <header className="pp-tete">
        <b>ClikMe</b>
        <span>{P.titreApercu(x.hote.prenom)}</span>
      </header>
      <div className="pp-photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/post/${x.id}/photo`} alt={P.titreApercu(x.hote.prenom)} />
        <p className="pp-bulle" data-bulle>
          {x.texte}
        </p>
        <div className="pp-rebord">
          {x.hote.figurine ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="pp-hote" src={`/post/${x.id}/figurine`} alt={hote} draggable={false} />
          ) : (
            <span />
          )}
          <button type="button" className="pp-place" onClick={() => void venir()} disabled={occupe} data-place>
            {P.placeLibre}
          </button>
        </div>
      </div>
      {/* 💬 (lot F5) la conversation partagée avec le post (prénom de qui a dit oui, silhouette sinon) */}
      {x.conversation?.length ? (
        <ol className="pp-conversation" data-conversation={x.conversation.length}>
          {x.conversation.map((m, i) => (
            <li key={i} className={m.auteur ? "auteur" : m.texte ? "invite" : "silhouette"}>
              {m.auteur ? <small>{hote}</small> : m.prenom ? <small>{m.prenom}</small> : null}
              {m.texte ? <span>{m.texte}</span> : <span aria-label="Une réponse">•••</span>}
            </li>
          ))}
        </ol>
      ) : null}
      <p className="pp-expl">{P.explication(hote)}</p>
      <button type="button" className="pp-cta" onClick={() => void venir()} disabled={occupe} data-creer>
        {aUneFigurine ? P.rejoindre(hote) : P.creer}
      </button>
      {!aUneFigurine && <small className="pp-mini">{P.creerDit}</small>}
      {erreur && (
        <p className="pp-erreur" role="alert">
          {erreur}
        </p>
      )}
      <style>{STYLES_POST_PARTAGE}</style>
    </main>
  );
}

const STYLES_POST_PARTAGE = `
body{margin:0;background:#0b0806}
.pp{min-height:100dvh;max-width:520px;margin:0 auto;box-sizing:border-box;padding:calc(14px + env(safe-area-inset-top)) 16px calc(24px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:14px;color:#fff4e6;font-family:var(--font-poppins,Poppins),system-ui,sans-serif;background:radial-gradient(120% 60% at 50% 30%,#4a1626,#1c1411 55%,#0b0806);text-align:center}
.pp-fin{justify-content:center;gap:16px}
.pp-tete{display:flex;flex-direction:column;gap:2px;font-size:14px;color:#e8d6c4}
.pp-tete b{font-size:18px;color:#ffe3f1;text-shadow:0 0 6px #FF2E9A,0 0 16px #FF2E9A}
.pp-photo{position:relative;width:100%;max-width:400px;border-radius:22px;overflow:hidden;background:#000;box-shadow:0 14px 40px rgba(0,0,0,.5)}
.pp-photo>img{display:block;width:100%;aspect-ratio:4/5;object-fit:cover}
.pp-bulle{position:absolute;top:12px;left:12px;right:12px;margin:0;padding:10px 14px;background:#fff4e6;color:#1a0f0a;border:3px solid #1a0f0a;border-radius:18px 18px 18px 4px;font-family:Bangers,Poppins,system-ui,sans-serif;font-size:19px;line-height:1.15;letter-spacing:.3px;text-align:left;animation:pp-entre .5s ease-out 1s both}
.pp-rebord{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:flex-end;justify-content:space-between;padding:0 12px 8px;background:linear-gradient(transparent,rgba(0,0,0,.55))}
.pp-hote{width:110px;max-height:160px;object-fit:contain;filter:drop-shadow(0 8px 14px rgba(0,0,0,.5));animation:pp-assise .9s cubic-bezier(.2,.8,.3,1) both}
@keyframes pp-assise{from{transform:translateY(60%);opacity:0}to{transform:none;opacity:1}}
@keyframes pp-entre{from{opacity:0;transform:scale(.95)}to{opacity:1;transform:none}}
.pp-place{display:grid;place-items:center;width:92px;height:120px;border:2.5px dashed #F2C46B;border-radius:16px;background:rgba(242,196,107,.08);color:#F2C46B;font:inherit;font-weight:900;font-size:15px;box-shadow:0 0 18px rgba(242,196,107,.45);cursor:pointer;animation:pp-brille 2.2s ease-in-out 1.6s infinite}
@keyframes pp-brille{50%{box-shadow:0 0 34px rgba(242,196,107,.8);transform:scale(1.04)}}
.pp-conversation{list-style:none;margin:0;padding:0;width:100%;max-width:400px;display:flex;flex-direction:column;gap:8px;text-align:left}
.pp-conversation li{max-width:82%;padding:8px 12px;border-radius:18px;font-size:15px;line-height:1.35}
.pp-conversation small{display:block;font-size:12px;font-weight:800;opacity:.8}
.pp-conversation .auteur{align-self:flex-end;background:linear-gradient(135deg,#ff2e9a,#d9367f);color:#fff;border-bottom-right-radius:4px}
.pp-conversation .invite{align-self:flex-start;background:rgba(255,255,255,.12);border-bottom-left-radius:4px}
.pp-conversation .silhouette{align-self:flex-start;background:rgba(255,255,255,.06);color:#cdb8a4;letter-spacing:3px}
.pp-expl{margin:0;max-width:380px;font-size:15px;line-height:1.4;color:#e8d6c4}
.pp-cta{display:flex;align-items:center;justify-content:center;width:100%;max-width:380px;min-height:56px;border:0;border-radius:18px;background:linear-gradient(90deg,#FF2E9A,#F2C46B);color:#fff;font:inherit;font-size:17px;font-weight:900;text-decoration:none;cursor:pointer;box-shadow:0 8px 28px rgba(255,46,154,.4)}
.pp-cta:disabled,.pp-place:disabled{opacity:.6}
.pp-cta:focus-visible,.pp-place:focus-visible{outline:3px solid #fff;outline-offset:2px}
.pp-mini{color:#cdb8a4;font-size:12.5px}
.pp-erreur{margin:0;color:#ff9fb8;font-size:14px}
@media (prefers-reduced-motion:reduce){.pp *{animation:none!important}}
`;
