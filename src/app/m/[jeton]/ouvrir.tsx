"use client";

/**
 * 🔓 OUVRIR UN CADENAS (`docs/univers/album.md` § 33 : ce qu'il va avoir se montre en plein écran, `creer.tsx`) : je reviens au
 * comptoir, je paie, je l'essaie ; puis « Il est à toi ».
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CREDITS_RIRE, PRIX_MINI_CENTIMES, RIRE_MINI, ROLES_MINI, SUPER_MINI, TRIO, codeDansTexte, codeLisible, creditsPour, enEurosSeulement, estRoleRire, estRoleSuper, lotDe, mouvementMini, nomCible, nomLot, roleMini, tousAuPrix, type CarnetPublic, type Cible, type RoleMini, type RoleRire } from "@/lib/direct/mini-clikme";
import { enCredits, enCreditsEtEuros, enEuros as creditsEnEuros } from "@/lib/direct/mini-film";
import { appelMini } from "../appel";
import { Eclats, PleineScene } from "../pleine";
import { quandPret } from "@/lib/direct/mini-super";
import { EnVitrine, enEuros } from "./creer";
import { DelaiSuper, useDelaiSuper } from "./delai-super";

const jourDe = (d: string) => new Date(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });
/** Ceux qu'il n'a pas, ni payés. */
const fermesDe = (c: Pick<CarnetPublic, "roles" | "droits">) => ROLES_MINI.map((r) => r.cle).filter((r) => !c.roles.some((x) => x.cle === r) && !c.droits.includes(r));
/** 🤡 Ceux pour rire qui ne sont pas à lui (celui de son essai compte). */
const rireFermesDe = (c: Pick<CarnetPublic, "roles" | "droits"> & { rire?: CarnetPublic["rire"] }) => RIRE_MINI.map((r) => r.cle).filter((r) => (c.rire?.essai?.role === r || !c.roles.some((x) => x.cle === r)) && !c.droits.includes(r));
/** Ceux qui se vendent avec ce rôle, et qu’il n’a pas. */
const fermesAvecLui = (c: Parameters<typeof rireFermesDe>[0], role: Cible): RoleMini[] => (estRoleRire(role) ? rireFermesDe(c) : estRoleSuper(role) ? SUPER_MINI.map((r) => r.cle) : fermesDe(c));
const imagesDe = (c: Pick<CarnetPublic, "roles">) => Object.fromEntries(c.roles.map((r) => [r.cle, r.image])) as Partial<Record<RoleMini, string>>;
const EN_LETTRES = ["", "un", "deux", "trois", "quatre", "cinq", "six"];

/** 📍 « Je reviens » : le QR du comptoir, et le chemin. */
export function JeReviens({ c, role, retour }: { c: CarnetPublic; role: Cible; retour: () => void }) {
  const outils = useRef<HTMLDivElement | null>(null);
  const r = c.revenir;
  if (!r) return null;
  return (
    <PleineScene decor={mouvementMini(role) ? "normal" : (role as RoleMini)} retour={retour} outils={outils} vue={<EnVitrine c={c} cible={role} dit="Viens me chercher !" bas={outils} />}>
      <div className="pm-cr-mots" data-je-reviens>
        <h1>Je reviens chez {r.commerce.replace(/^chez\s+/i, "")}</h1>
        <p style={{ color: "#ffe27a", fontWeight: 800 }}>{r.quand ? `À partir de ${jourDe(r.quand)}` : "Dès maintenant"}</p>
        <p>Sur place, vise le QR du comptoir avec l’appareil photo de ton téléphone.</p>
      </div>
      <a className="pm-cr-btn or" href={r.chemin} target="_blank" rel="noreferrer">
        Voir le chemin
      </a>
    </PleineScene>
  );
}

/** 🐣 Le tout premier (`naissance.tsx`, `entree.tsx`) : la page de paiement s'ouvre, ou les mots à montrer. */
export async function acheterLePremier(jeton: string, role: RoleMini, accord: "majeur" | "parent"): Promise<string> {
  const r = await appelMini<{ url: string }>({ jeton, action: "acheter", role, renonce: true, accord });
  if (r.erreur !== undefined || !r.url) return r.erreur ?? "Le paiement ne répond pas. Réessaie dans un instant.";
  window.location.assign(r.url);
  return "";
}

/** `premier` : ses tout premiers Mini-moi, sans avis chez un pro (le trio). Le trio se paie en euros ; le reste, avec ses crédits (`caisse`). */
export function Payer({ c, role, premier, code: recu = "", tous: dabordTous = false, caisse, retour, acheter, offrir, attente, erreur, children }: { c: Pick<CarnetPublic, "roles" | "role" | "droits"> & { rire?: CarnetPublic["rire"] }; role: Cible; premier?: boolean; /** 🎁 (le code déjà dans son lien) */ code?: string; offrir: (code: string) => void; children?: ReactNode; retour?: () => void; /** les euros : la page de paiement */ acheter: (accord: "majeur" | "parent") => void; /** 🪙 les crédits ; `solde` `null` : pas encore lu */ caisse?: { solde: number | null; prendre: (tous: boolean) => void; enAvoir: (ilFaut: number, tous: boolean) => void }; /** « tous » déjà choisi */ tous?: boolean; attente: string; erreur: string }) {
  const fermes = fermesAvecLui(c, role);
  const lot = mouvementMini(role) ? [] : lotDe(fermes, role as RoleMini, premier);
  const unSuper = estRoleSuper(role);
  const delai = useDelaiSuper(unSuper);
  const euros = premier || enEurosSeulement(role) || !caisse;
  const [tous, setTous] = useState(dabordTous && !euros);
  const [renonce, setRenonce] = useState(false);
  const [accord, setAccord] = useState<"majeur" | "parent" | null>(null);
  const [code, setCode] = useState(recu);
  const outils = useRef<HTMLDivElement | null>(null);
  const [vu, setVu] = useState<{ code: string; refus: string } | null>(null);
  const entier = codeDansTexte(code);
  // (🎁 0 € seulement quand le code est vérifié : alors rien à payer, donc ni âge ni délai à accepter)
  const offert = Boolean(entier && vu?.code === entier && !vu.refus);
  const refus = entier && vu?.code === entier ? vu.refus : "";
  useEffect(() => {
    if (!entier) return;
    let parti = false;
    void appelMini({ action: "voir-code", code: entier }).then((r) => {
      if (!parti) setVu({ code: entier, refus: r.erreur ?? "" });
    });
    return () => {
      parti = true;
    };
  }, [entier]);
  const prix = [{ tous: false, nom: lot.length > 1 ? nomLot(lot) : nomCible(role), credits: creditsPour(role, false) }, ...(!euros && !mouvementMini(role) && tousAuPrix(fermes) ? [{ tous: true, nom: `Les ${EN_LETTRES[fermes.length]}`, credits: creditsPour(role, true) }] : [])];
  const enMots = (n: number) => (euros ? enEuros(PRIX_MINI_CENTIMES) : enCredits(n));
  const ilFaut = creditsPour(role, tous);
  const solde = caisse?.solde ?? null;
  const assez = solde !== null && solde >= ilFaut;
  const nomme = offert ? "Offert avec ton code" : "Payé une fois, sans abonnement";
  return (
    <PleineScene decor={lot.length > 1 || mouvementMini(role) ? "normal" : (role as RoleMini)} retour={retour} attente={attente} outils={outils} vue={<EnVitrine c={c} cible={role} trio={lot.length > 1} dit={premier ? "Il nous manque ta tête !" : lot.length > 1 ? "On arrive !" : "Tu ne le regretteras pas."} bas={outils} />}>
      <div className="pm-cr-panneau">
        {erreur ? (
          <p className="pm-cr-erreur" role="alert">
            {erreur}
          </p>
        ) : null}
        {(offert ? prix.slice(0, 1) : prix).map((p) => (
          <button key={p.nom} type="button" className={prix.length > 1 && !offert ? "pm-cr-prix" : "pm-cr-prix seul"} aria-pressed={offert || tous === p.tous} onClick={() => setTous(p.tous)} data-prix={euros ? PRIX_MINI_CENTIMES : p.credits}>
            <span>{p.nom}</span>
            <span>
              {offert ? <s style={{ opacity: 0.6, marginRight: 10 }}>{enMots(p.credits)}</s> : null}
              {offert ? enEuros(0) : enMots(p.credits)}
              {offert || euros ? null : <small style={{ display: "block", color: "#fff", textAlign: "right" }}>soit {creditsEnEuros(p.credits)}</small>}
            </span>
          </button>
        ))}
        {unSuper ? <DelaiSuper jours={delai} /> : null}
        <small>{nomme}</small>
        {offert ? null : !euros ? (
          <p className="pm-cr-dit" role="status" data-mes-credits={solde ?? ""}>
            {solde === null ? "On compte tes crédits…" : assez ? `Tu as ${enCredits(solde)}, il t’en restera ${solde - ilFaut}.` : `Tu en as ${solde}, il t’en manque ${ilFaut - solde}.`}
          </p>
        ) : (
          <>
            <div className="pm-cr-choix" role="group" aria-label="Ton âge">
              <button type="button" aria-pressed={accord === "majeur"} onClick={() => setAccord("majeur")} data-accord="majeur">
                J’ai 18 ans ou plus
              </button>
              <button type="button" aria-pressed={accord === "parent"} onClick={() => setAccord("parent")} data-accord="parent">
                Un parent est d’accord
              </button>
            </div>
            <label className="pm-cr-case">
              <input type="checkbox" checked={renonce} onChange={(e) => setRenonce(e.target.checked)} data-renonce />
              <span>Je le veux tout de suite : je perds donc mon délai de 14 jours pour changer d’avis.</span>
            </label>
          </>
        )}
        <button type="button" className="pm-cr-btn or" disabled={!offert && (Boolean(code.trim()) || (euros ? !renonce || !accord : solde === null) || (unSuper && typeof delai !== "number"))} onClick={() => (offert ? offrir(entier) : !euros ? (assez ? caisse?.prendre(tous) : caisse?.enAvoir(ilFaut, tous)) : accord && acheter(accord))} data-payer={offert || euros ? "" : assez ? "credits" : "en-avoir"}>
          {offert ? "L’avoir gratuitement" : euros ? `Payer ${enEuros(PRIX_MINI_CENTIMES)}` : solde === null || assez ? `Prendre pour ${enCredits(ilFaut)}` : "Avoir des crédits"}
        </button>
        <input
          className="pm-cr-code"
          value={code}
          placeholder="J’ai un code"
          aria-label="Mon code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          onChange={(e) => {
            // (il colle souvent tout le message reçu : on n'en garde que le code)
            const t = e.target.value;
            const dedans = t.trim().length > 9 ? codeDansTexte(t) : "";
            setCode(dedans ? codeLisible(dedans) : t.toUpperCase().slice(0, 40));
          }}
          data-mon-code
        />
        {code.trim() && !offert ? (
          <p className="pm-cr-dit" data-mot-code>
            {refus || (entier ? "On regarde ton code…" : "Ton code a huit lettres ou chiffres, comme ABCD-2345.")}
          </p>
        ) : null}
        {children}
      </div>
    </PleineScene>
  );
}

/** « demain, 15 h 25 » */
export const jusqua = (fin: string) => {
  const jour = (d: Date) => d.toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" });
  const heure = new Date(fin).toLocaleTimeString("fr-FR", { hour: "numeric", minute: "2-digit", timeZone: "Europe/Paris" }).replace(":", " h ");
  return `${jour(new Date(fin)) === jour(new Date()) ? "ce soir" : "demain"}, ${heure}`;
};
/** 🤡 Un Mini-moi pour rire, avant (sans visage), ou après son essai (le sien) : l'essayer un jour, le garder. */
export function PourRire({ c, role, retour, essayer, garder, attente, erreur }: { c: CarnetPublic; role: RoleRire; retour: () => void; essayer: () => void; garder: () => void; attente: string; erreur: string }) {
  const r = roleMini(role);
  const vu = c.rire.essai?.role === role ? c.rire.essai : null;
  const outils = useRef<HTMLDivElement | null>(null);
  return (
    <PleineScene decor={role} retour={retour} attente={attente} erreur={erreur} outils={outils} vue={<EnVitrine c={c} cible={role} dit={vu ? "Tu m’as déjà oublié ?" : r.salut} bas={outils} />}>
      <div className="pm-cr-mots">
        <h1 data-pour-rire={role}>{r.nom}</h1>
        <p>{vu ? "Son jour avec toi est fini." : c.rire.peut ? "Avec ta tête, gratuit pendant un jour. Tu peux en essayer un seul." : "Avec ta tête."}</p>
      </div>
      {c.rire.peut ? (
        <button type="button" className="pm-cr-btn" onClick={essayer} data-essayer>
          L’essayer
        </button>
      ) : null}
      {c.vente ? (
        <button type="button" className={c.rire.peut ? "pm-cr-btn verre" : "pm-cr-btn or"} onClick={garder} data-le-garder>
          Le garder pour {enCreditsEtEuros(CREDITS_RIRE)}
        </button>
      ) : null}
    </PleineScene>
  );
}

/** 🎉 Il est sorti ; un du trio : les trois, et ceux qui enfilent encore leur costume (le serveur les finit sans lui : on le dit). Puis la messagerie. */
export function IlEstAToi({ c, role, retrouver, ecrire, voir }: { c: CarnetPublic; role: RoleMini; /** 🔗 il parlait à quelqu'un avant de le créer : il y retourne d'abord */ retrouver?: { prenom: string; faire: () => void }; ecrire: () => void; voir: () => void }) {
  const r = c.roles.find((x) => x.cle === role) ?? c.roles[0];
  const images = imagesDe(c);
  const trio = TRIO.includes(r.cle) && TRIO.every((x) => images[x] || c.seFabriquent.includes(x));
  const reste = TRIO.filter((x) => c.seFabriquent.includes(x));
  const essai = c.rire.essai?.role === r.cle ? c.rire.essai : null;
  const outils = useRef<HTMLDivElement | null>(null);
  return (
    <PleineScene
      decor={trio ? "normal" : r.cle}
      outils={outils}
      vue={
        <>
          <EnVitrine c={{ ...c, roles: trio ? c.roles : [r] }} cible={r.cle} trio={trio} dit={trio ? (reste.length ? "Et voilà le premier !" : "Ça va chauffer !") : roleMini(r.cle).salut} bas={outils} />
          <Eclats />
        </>
      }
    >
      <div className="pm-cr-mots">
        <h1 data-il-est-a-toi={r.cle} data-trio-complet={trio && !reste.length ? "" : undefined}>
          {trio && !reste.length ? "Ton trio est à toi !" : essai ? "Il est avec toi !" : "Il est à toi !"}
        </h1>
        {essai ? (
          <p data-jusqua>Jusqu’à {jusqua(essai.fin)}</p>
        ) : trio && reste.length ? (
          <p role="status" data-trio-arrive>
            {nomLot(reste)} {reste.length > 1 ? "enfilent leur" : "enfile son"} costume. N’attends pas : {reste.length > 1 ? "ils te rejoindront tout seuls" : "il te rejoindra tout seul"}, même si tu fermes la page.
          </p>
        ) : estRoleSuper(r.cle) && c.pouvoirs?.entraine ? (
          <p role="status" data-il-s-entraine>
            Il apprend ses pouvoirs. {quandPret(c.pouvoirs.jours)} Tu peux fermer la page.
          </p>
        ) : c.droits.length ? (
          <p style={{ color: "#ffe27a", fontWeight: 800 }}>{c.droits.length > 1 ? `Encore ${c.droits.length} à ouvrir` : `Encore un à ouvrir : ${roleMini(c.droits[0]).nom}`}</p>
        ) : null}
        <p data-communique>
          Il t’accompagne dans ta messagerie. <b>Communique différemment avec tes amis.</b>
        </p>
      </div>
      {retrouver ? (
        <button type="button" className="pm-cr-btn" onClick={retrouver.faire} data-retrouver-son-ami>
          Retrouver {retrouver.prenom}
        </button>
      ) : null}
      <button type="button" className={retrouver ? "pm-cr-btn verre" : "pm-cr-btn"} onClick={ecrire} data-vers-messages>
        Ouvrir ma messagerie
      </button>
      <button type="button" className="pm-cr-lien" onClick={voir} data-voir-mes-mini-moi>
        Voir mes Mini-moi
      </button>
    </PleineScene>
  );
}
