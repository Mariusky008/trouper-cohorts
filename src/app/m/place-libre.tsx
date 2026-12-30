"use client";

/**
 * 🪑 LA PLACE DE L'AMI SANS MINI-MOI (`docs/univers/album.md` § 25, maquette https://claude.ai/artifact/TmGD7NPNX8CK5rYtYY1ZcD) : un petit
 * matelas de nuage, à la hauteur où l'autre est assis, des rayons qui tombent dessus, son prénom dans le coton. Touché : ce qu'il faut
 * faire pour s'y asseoir (chez l'ami), l'inviter ou lui offrir son Mini-moi (chez celui qui lui écrit).
 */
import { useState, type ReactNode } from "react";
import { CREDITS_MINI, PRIX_MINI_CENTIMES, costume, deQui } from "@/lib/direct/mini-clikme";
import type { EtatCadeau } from "@/lib/direct/mini-lettres";
import { SECONDES, creditsDuFilm, enCredits, enCreditsEtEuros, enEuros } from "@/lib/direct/mini-film";
import { Trace } from "./ecrans";
import { resteEnMots, useOffre } from "./premiers";

export type PourVenir = "place" | "film" | "geste";
const PRIX = `${(PRIX_MINI_CENTIMES / 100).toFixed(2).replace(".", ",")} €`;

/** `mienne` : c'est à celui qui regarde de s'y asseoir ; `bouton` vide : rien à faire, on attend. */
export function PlaceLibre({ prenom, mienne, bouton, faire }: { prenom: string; mienne?: boolean; bouton: string; faire: () => void }) {
  const mots = mienne ? ["Ta place", prenom] : ["La place", deQui(prenom)];
  return (
    <button type="button" className={mienne ? "pm-place" : "pm-place lui"} aria-label={bouton ? `${mots.join(" ")} : ${bouton}` : mots.join(" ")} disabled={!bouton} onClick={faire} data-place={mienne ? "mienne" : "sienne"}>
      <span className="rayons" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/mini/decors/place.webp" alt="" />
      <i className="lueur" aria-hidden="true" />
      <span className="mots" aria-hidden="true">
        {mots[0]}
        {/* (un long prénom rapetisse, il ne déborde pas du matelas) */}
        <span style={{ fontSize: Math.min(17, Math.floor(200 / Math.max(1, mots[1].length))) }}>{mots[1]}</span>
      </span>
      {bouton ? (
        <span className="faire" aria-hidden="true">
          {bouton}
        </span>
      ) : null}
    </button>
  );
}

function Feuille({ titre, fermer, children, ...plus }: { titre: string; fermer: () => void; children: ReactNode }) {
  return (
    <div className="pm-feuille pm-verre pm-la-place" role="dialog" aria-label={titre} {...plus}>
      <button type="button" className="ferme" aria-label="Fermer" onClick={fermer} data-fermer-place>
        <Trace t="croix" taille={20} />
      </button>
      <h2>{titre}</h2>
      {children}
    </div>
  );
}

/** Chez l'ami : trois étapes, et son selfie. `partir` : ce qu'on garde avant de quitter la conversation. */
export function PrendreMaPlace({ de, image, code, fermer, partir }: { /** celui qui l'attend */ de: string; image: string; /** 🎁 déjà payé */ code: string; fermer: () => void; partir: () => void }) {
  const offre = useOffre();
  return (
    <Feuille titre={code ? `${de} t’offre ta place` : `Assieds-toi à côté ${deQui(de)}`} fermer={fermer} data-prendre-ma-place={code ? "offerte" : "payante"}>
      <ol className="etapes">
        <li>
          <i>
            <Trace t="visage" taille={34} />
          </i>
          Un selfie
        </li>
        <li>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <i><img src={costume("normal")} alt="" /></i>
          Ton Mini-moi
        </li>
        <li>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <i className="deux"><img src={image} alt="" /><img src={costume("normal")} alt="" /></i>
          Tu t’assois
        </li>
      </ol>
      <a className="pm-btn" href={code ? `/m?code=${code}#selfie` : "/m#selfie"} onClick={partir} data-creer-le-mien>
        {code || offre?.reste ? "Faire mon selfie, c’est offert" : `Faire mon selfie, ${PRIX}`}
      </a>
      <button type="button" className="pm-plus-tard" onClick={fermer}>
        Plus tard, je préfère écrire
      </button>
    </Feuille>
  );
}

/** Chez celui qui lui écrit : l'inviter, ou lui offrir son Mini-moi. `offrir` rend les mots à montrer, ou rien : c'est offert. */
export function GarderSaPlace({ pour, prenom, cadeau, gratuit, dejaMini, invite, lien, inviter, caisse, offrir, fermer }: { /** ce qui l'a ouverte : sa place, un film, un geste à deux */ pour: PourVenir; prenom: string; cadeau: EtatCadeau; /** 🥇 il lui reste le trio gratuit d'un des 50 premiers, à donner à un ami */ gratuit: boolean; /** il en a un, sans être encore son ami */ dejaMini: boolean; /** WhatsApp s'est déjà ouvert pour l'inviter */ invite: boolean; /** son lien, pour le lui renvoyer */ lien: string; inviter: () => void; /** 🪙 ses crédits ; `null` : pas encore lus */ caisse: { solde: number | null; enAvoir: () => void }; offrir: (gratuit: boolean) => Promise<string>; fermer: () => void }) {
  const offre = useOffre();
  const [paye, setPaye] = useState(false);
  const [part, setPart] = useState(false);
  const [erreur, setErreur] = useState("");
  if (cadeau === "offert")
    return (
      <Feuille titre="C’est offert" fermer={fermer} data-garder-sa-place="offerte">
        <p className="pm-sous">Il ne manque que le selfie {deQui(prenom)}.</p>
        {lien ? <LuiDire texte={`Je t’offre ton Mini-moi, ta place t’attend : ${lien}`} mot={`Le dire à ${prenom}`} /> : null}
      </Feuille>
    );
  const solde = caisse.solde;
  if (paye) {
    const assez = gratuit || (solde !== null && solde >= CREDITS_MINI);
    return (
      <Feuille titre={`Offrir son Mini-moi à ${prenom}`} fermer={fermer} data-garder-sa-place="payer">
        <p className="pm-sous">
          {gratuit ? "C’est gratuit, et c’est le seul que tu peux offrir ainsi." : `${enCreditsEtEuros(CREDITS_MINI)}. ${solde === null ? "" : assez ? `Tu en as ${solde}, il t’en restera ${solde - CREDITS_MINI}.` : `Tu en as ${solde}, il t’en manque ${CREDITS_MINI - solde}.`}`}
        </p>
        {erreur ? (
          <p className="pm-erreur" role="alert" style={{ margin: 0 }}>
            {erreur}
          </p>
        ) : null}
        <button
          type="button"
          className="pm-btn"
          disabled={(!gratuit && solde === null) || part}
          onClick={() => {
            if (!assez) return caisse.enAvoir();
            setErreur("");
            setPart(true);
            void offrir(gratuit).then((refus) => {
              setPart(false);
              setErreur(refus);
            });
          }}
          data-payer-cadeau={gratuit ? "gratuit" : assez ? "credits" : "en-avoir"}
        >
          {part ? "Un instant…" : gratuit ? "Offrir gratuitement" : solde === null || assez ? `Offrir pour ${enCredits(CREDITS_MINI)}` : "Avoir des crédits"}
        </button>
      </Feuille>
    );
  }
  // (🥇 tant qu'il reste des places offertes, son ami n'a qu'à venir : rien à payer pour lui)
  const places = !gratuit && !dejaMini && offre?.reste ? offre : null;
  return (
    <Feuille titre={pour === "film" ? `Un film avec ${prenom}` : pour === "geste" ? "Ça se joue à deux" : `Faire venir ${prenom}`} fermer={fermer} data-garder-sa-place="inviter" data-pour={pour}>
      <p className="pm-sous">
        {pour === "film" ? `${SECONDES} secondes, vous deux dedans, dès ${enEuros(creditsDuFilm("normale"))}. ` : ""}
        {dejaMini ? `${prenom} a déjà un Mini-moi : il ne manque que « Devenir amis », dans votre conversation, sur son téléphone.` : pour === "place" ? "Pour s’asseoir là, il faut un Mini-moi : un selfie suffit." : "Il faut d’abord son Mini-moi."}
      </p>
      {places ? (
        <p className="pm-gratuit" data-places-gratuites={places.reste}>
          C’est gratuit en ce moment. {resteEnMots(places)}
        </p>
      ) : null}
      {/* (rien ne part sans lui : WhatsApp s'ouvre avec le message prêt, il le relit et l'envoie) */}
      <LuiDire texte={lien ? `Viens t’asseoir à côté de moi sur ClikMe, ta place t’attend${places ? `, et ton Mini-moi est offert aux ${places.total} premiers` : ""} : ${lien}` : "Viens t’asseoir à côté de moi sur ClikMe ! Rouvre le lien que je t’avais envoyé, ta place t’attend."} mot={invite ? "Relancer par WhatsApp" : `${dejaMini ? "Le dire" : "L’inviter"} par WhatsApp`} faire={inviter} />
      {cadeau === "possible" && !places ? (
        <>
          <button type="button" className="pm-btn b" disabled={!gratuit && !offre} onClick={() => setPaye(true)} data-offrir={gratuit ? "gratuit" : "credits"}>
            Lui offrir son Mini-moi, {gratuit ? "gratuit" : enCreditsEtEuros(CREDITS_MINI)}
          </button>
          {gratuit ? <p className="pm-gratuit">Il t’en reste un gratuit à offrir.</p> : solde ? <p className="pm-gratuit" data-mes-credits>Tu as {enCredits(solde)}.</p> : null}
        </>
      ) : null}
    </Feuille>
  );
}
const LuiDire = ({ texte, mot, faire }: { texte: string; mot: string; faire?: () => void }) => (
  <a onClick={faire} className="pm-btn" href={`https://wa.me/?text=${encodeURIComponent(texte)}`} target="_blank" rel="noreferrer" data-lui-dire>
    <Trace t="whatsapp" taille={20} />
    {mot}
  </a>
);

export const STYLES_PLACE = `
.pm-voisin:has(>.pm-place){margin-left:-4px}
.pm-place{position:relative;display:block;width:166px;height:118px;border:0;padding:0;background:none;color:inherit;cursor:pointer;pointer-events:auto;-webkit-tap-highlight-color:transparent}
.pm-place:disabled{cursor:default}
.pm-place>img{position:absolute;left:0;top:12px;width:100%;height:auto;filter:brightness(.96) drop-shadow(0 5px 7px #2a183033)}
.pm-place .lueur{position:absolute;left:0;top:12px;width:100%;aspect-ratio:600/247;background:radial-gradient(42% 42% at 50% 46%,#ffedb8a0,#ffe09a60 55%,#ffd27a00)}
.pm-place .mots{position:absolute;left:14px;right:14px;top:29px;display:flex;flex-direction:column;align-items:center;font:900 17px/1.02 var(--pm-texte),sans-serif;color:#5a3719;text-shadow:0 1px 0 #fffaf0;white-space:nowrap;transform:perspective(320px) rotateX(32deg)}
.pm-place .faire{position:absolute;left:50%;bottom:0;transform:translateX(-50%);height:36px;padding:0 15px;border-radius:99px;background:#ffe27a;color:#1c1026;font:900 15px/36px var(--pm-texte),sans-serif;white-space:nowrap;box-shadow:0 4px 12px #0004}
.pm-place.lui .faire{background:#1c102680;color:#fff;font-weight:800;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:none}
.pm-pose.rebord .pm-place>img{display:none}
.pm-pose.rebord .pm-place .lueur{top:30px;aspect-ratio:auto;height:44px;background:radial-gradient(50% 50% at 50% 50%,#ffe9ade0,#ffd77a80 45%,#ffd27a00)}
.pm-pose.rebord .pm-place .mots{top:9px;color:#fff6dd;text-shadow:0 1px 3px #000,0 0 9px #000c}
.pm-place:focus-visible{outline:3px solid #ffe27a;outline-offset:2px;border-radius:24px}
.pm-place .rayons{position:absolute;left:0;right:0;bottom:54px;height:306px;pointer-events:none;filter:blur(6px);-webkit-mask:linear-gradient(#0000,#000 26%,#000 80%,#0000 99%);mask:linear-gradient(#0000,#000 26%,#000 80%,#0000 99%)}
.pm-place .rayons i{position:absolute;inset:0;background:linear-gradient(#fffbe9,#fff0cf);animation:pm-rayon 6s ease-in-out infinite alternate}
.pm-place .rayons i:nth-child(1){clip-path:polygon(77% 0,82% 0,86% 100%,62% 100%);opacity:.36}
.pm-place .rayons i:nth-child(2){clip-path:polygon(70% 0,74% 0,54% 100%,41% 100%);opacity:.3;animation-delay:-2s}
.pm-place .rayons i:nth-child(3){clip-path:polygon(61% 0,67% 0,34% 100%,14% 100%);opacity:.34;animation-delay:-4s}
.pm-place .rayons i:nth-child(4){clip-path:polygon(60% 0,83% 0,88% 100%,12% 100%);opacity:.16;animation:none}
@keyframes pm-rayon{to{opacity:.18}}
.pm-la-place .ferme{position:absolute;right:8px;top:8px;width:44px;height:44px;border:0;border-radius:50%;background:none;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center}
.pm-la-place h2{padding:0 34px;margin:0;text-wrap:balance;overflow-wrap:anywhere}
.pm-la-place .pm-sous{margin:0;text-align:center;text-wrap:balance}
.pm-la-place .pm-gratuit{margin:0;text-align:center;text-wrap:balance;color:#ffe27a;font:800 15px/1.35 var(--pm-texte),sans-serif}
.pm-la-place .pm-btn{display:flex;align-items:center;justify-content:center;gap:8px;text-align:center;text-decoration:none}
.pm-la-place .etapes{display:flex;justify-content:center;gap:10px;margin:4px 0;padding:0;list-style:none}
.pm-la-place .etapes li{flex:1;max-width:110px;display:flex;flex-direction:column;align-items:center;gap:8px;font:800 14px/1.2 var(--pm-texte),sans-serif;text-align:center}
.pm-la-place .etapes i{display:flex;align-items:center;justify-content:center;width:72px;height:72px;border-radius:50%;background:#ffffff1f;overflow:hidden}
.pm-la-place .etapes img{height:112px;width:auto;margin-top:46px}
.pm-la-place .etapes .deux img{height:62px;margin:6px -5px 0}
.pm-plus-tard{border:0;background:none;color:#ffffffc7;min-height:44px;cursor:pointer;font:700 15px var(--pm-texte),sans-serif}
@media (prefers-reduced-motion:reduce){.pm-place .rayons i{animation:none}}
`;
