"use client";

/**
 * 🪙 SES CRÉDITS, DANS LA BOUTIQUE (`docs/univers/album.md` § 22 ter, maquette https://claude.ai/artifact/BmCvbqVqnBitTZ9XSRejxv, validée le
 * 28 décembre 2026) : combien il en a, la liste des prix, et l'écran pour en avoir plus.
 */
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { CREDITS_MINI, CREDITS_QUATRE_RIRE, CREDITS_RIRE, CREDITS_SUPER, CREDITS_TOUS, MOUVEMENTS_MINI, RIRE_MINI, ROLES_MINI, SUPER_MINI, costume, enEurosSeulement, tousAuPrix, type CarnetPublic, type Cible, type RoleMini } from "@/lib/direct/mini-clikme";
import { QUALITES, SECONDES, enCredits, enEuros, type MesCredits } from "@/lib/direct/mini-film";
import { AcheterDesCredits, STYLES_ACHAT } from "../acheter";
import { appelMini } from "../appel";
import { Trace } from "../ecrans";
import { FeuilleEnBas } from "../pleine";

/** Ce qu'il allait prendre : il y revient après la page de paiement. */
export const pourPrendre = (x: Cible, tous: boolean) => `prendre-${x}${tous ? "-tous" : ""}`;

/** Ses crédits, relus chez le serveur chaque fois qu'un prix se montre (`actif` ; `ecran` : un autre écran s'ouvre) ; `null` : pas encore lus. */
export function useMesCredits(jeton: string, actif: boolean, ecran = "") {
  const [credits, setCredits] = useState<MesCredits | null>(null);
  const relire = useCallback(() => appelMini<{ credits: MesCredits }>({ jeton, action: "mes-credits" }).then((r) => void (r.erreur === undefined && r.credits && setCredits(r.credits))), [jeton]);
  useEffect(() => {
    if (!actif) return;
    const t = window.setTimeout(() => void relire(), 0);
    return () => window.clearTimeout(t);
  }, [relire, actif, ecran]);
  return { credits, setCredits, relire };
}

/** L'écran « Avoir des crédits », hors d'une conversation. */
export function AvoirDesCredits({ jeton, credits, ilFaut = 0, pour, retour, recu }: { jeton: string; credits: Pick<MesCredits, "solde" | "abonnement">; /** le prix de ce qu'il veut */ ilFaut?: number; /** où il revient, après la page de paiement */ pour: string; retour: () => void; /** 🎁 un code du propriétaire vient d'en donner */ recu: (c: MesCredits) => void }) {
  const [refus, setRefus] = useState("");
  // (l'écran d'achat se pose dans la page déjà dessinée, pas dans celle qui s'en va)
  const [la, setLa] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setLa(true), 0);
    return () => window.clearTimeout(t);
  }, []);
  if (!la) return null;
  return (
    <>
      <style>{STYLES_ACHAT}</style>
      <AcheterDesCredits
        quoi="mini"
        solde={credits.solde}
        ilFaut={ilFaut}
        abonnement={credits.abonnement}
        erreur={refus}
        retour={retour}
        payer={async (quoi, accord) => {
          setRefus("");
          const r = await appelMini<{ url: string }>({ jeton, action: typeof quoi === "number" ? "acheter-credits" : "s-abonner", ...(typeof quoi === "number" ? { credits: quoi } : { formule: quoi }), pour, accord, renonce: true });
          if (r.erreur !== undefined || !r.url) return setRefus(r.erreur ?? "Le paiement ne répond pas. Réessaie dans un instant.");
          window.location.assign(r.url);
        }}
        offrir={async (code) => {
          setRefus("");
          const r = await appelMini<{ credits: MesCredits }>({ jeton, action: "code-credits", code });
          if (r.erreur !== undefined || !r.credits) {
            setRefus(r.erreur ?? "Ça n’a pas marché. Réessaie.");
            return false;
          }
          recu(r.credits);
          return true;
        }}
      />
    </>
  );
}

/** « 13 crédits + » */
export const Solde = ({ credits, faire }: { credits: MesCredits | null; faire: () => void }) =>
  credits ? (
    <button type="button" className="pm-solde" onClick={faire} aria-label={`Tu as ${enCredits(credits.solde)}, en avoir plus`} data-mon-solde={credits.solde}>
      {enCredits(credits.solde)} <Trace t="plus" taille={16} />
    </button>
  ) : null;

/** 🛍️ La liste des prix : ce qui ne lui manque plus n'y est pas. */
export function Boutique({ c, credits, fermer, acheter, prendre, films }: { c: CarnetPublic; credits: MesCredits | null; fermer: () => void; acheter: () => void; prendre: (x: Cible, tous: boolean) => void; /** les films se tournent dans une conversation */ films: () => void }) {
  const pasALui = (r: RoleMini) => !c.droits.includes(r) && (c.rire.essai?.role === r || !c.roles.some((x) => x.cle === r));
  const fermes = ROLES_MINI.map((r) => r.cle).filter(pasALui);
  const dePlus = fermes.filter((r) => !enEurosSeulement(r));
  const rire = RIRE_MINI.map((r) => r.cle).filter(pasALui);
  const leSuper = SUPER_MINI.map((r) => r.cle).filter(pasALui)[0];
  const pas = MOUVEMENTS_MINI.find((m) => !c.droitsMouvement.includes(m.cle) && !c.mouvements.some((x) => x.cle === m.cle));
  const rang = (cle: string, nom: string, dit: string, n: number, faire: () => void, image = ""): ReactNode => (
    <button key={cle} type="button" className="pm-prix" onClick={faire} data-article={cle}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {image ? <img src={image} alt="" /> : null}
      <span>
        <b>{nom}</b>
        <small>{dit}</small>
      </span>
      <span className="p">
        <b>{enCredits(n)}</b>
        <small>{enEuros(n)}</small>
      </span>
    </button>
  );
  return (
    <FeuilleEnBas nom="La boutique" fermer={fermer} data-boutique>
      <style>{STYLES_BOUTIQUE}</style>
      <div className="pm-boutique-tete">
        <h2>La boutique</h2>
        <Solde credits={credits} faire={acheter} />
      </div>
      {dePlus.length || rire.length || pas || leSuper ? (
        <>
          <h3>Tes Mini-moi</h3>
          <div className="pm-rangs">
            {dePlus.length ? rang("mini", "Un Mini-moi de plus", "Avec ta tête", CREDITS_MINI, () => prendre(dePlus[0], false), costume(dePlus[0])) : null}
            {pas ? rang("mouvement", "Un mouvement", "Il marche dans ta rue", CREDITS_MINI, () => prendre(pas.cle, false)) : null}
            {dePlus.length && tousAuPrix(fermes) ? rang("tous", "Tous ceux qui te manquent", `Tes ${fermes.length} Mini-moi encore fermés`, CREDITS_TOUS, () => prendre(dePlus[0], true), costume("ange")) : null}
            {leSuper ? rang("super", "Le Super Mini-moi", "Il soulève les messages, les casse, ou les imite", CREDITS_SUPER, () => prendre(leSuper, false), costume(leSuper)) : null}
            {rire.length ? rang("rire", "Un Mini-moi pour rire", "80 ans, bébé, lundi matin ou diva", CREDITS_RIRE, () => prendre(rire[0], false), costume(rire[0])) : null}
            {tousAuPrix(rire) ? rang("quatre", "Les quatre pour rire", "80 ans, bébé, lundi matin et diva", CREDITS_QUATRE_RIRE, () => prendre(rire[0], true), costume(rire[2])) : null}
          </div>
        </>
      ) : null}
      <h3>Vos films à deux</h3>
      <div className="pm-rangs">{QUALITES.map((q) => rang(`film-${q.cle}`, q.cle === "haute" ? "Un film, haute qualité" : "Un film, qualité normale", q.cle === "haute" ? "Encore plus net, même de près" : `${SECONDES} secondes, avec un ami`, q.credits, films))}</div>
    </FeuilleEnBas>
  );
}

export const STYLES_SOLDE = `
.pm-solde{flex:none;min-height:44px;padding:0 14px 0 16px;border:0;border-radius:999px;background:#ffe27a;color:#160d1f;font:800 16px var(--pm-texte),sans-serif;white-space:nowrap;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
`;
const STYLES_BOUTIQUE = `${STYLES_SOLDE}
.pm-boutique-tete{display:flex;align-items:center;justify-content:space-between;gap:12px}
.pm-rangs{display:flex;flex-direction:column;gap:8px}
.pm-prix{display:flex;align-items:center;gap:12px;width:100%;min-height:68px;padding:8px 14px;border:0;border-radius:18px;background:#ffffff14;color:#fff;text-align:left;cursor:pointer;font-family:var(--pm-texte),sans-serif}
.pm-prix img{width:40px;height:52px;object-fit:contain;flex:none}
.pm-prix span{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.pm-prix b{font-size:16px;line-height:1.25;font-weight:800}
.pm-prix small{font-size:14px;line-height:1.3;font-weight:600;color:#e4d7ee}
.pm-prix .p{flex:none;align-items:flex-end;white-space:nowrap}
.pm-prix .p b{font-size:17px;color:#ffe27a}
`;
