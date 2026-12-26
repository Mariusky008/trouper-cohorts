"use client";

/**
 * 🔓 OUVRIR UN CADENAS (maquette https://claude.ai/artifact/JZvwP3zqYU1fTMP5GMCbkW, écrans 52 à 55) : un ami vient, je reviens
 * au comptoir, ou tout de suite en payant ; puis « Il est à toi ».
 */
import { useEffect, useState, type ReactNode } from "react";
import { PRIX_MINI_CENTIMES, PRIX_RIRE_CENTIMES, RIRE_MINI, ROLES_MINI, TRIO, codeDansTexte, codeLisible, costume, estRoleRire, lotDe, mouvementMini, nomCible, nomLot, prixDe, roleMini, tousAuPrix, type CarnetPublic, type Cible, type RoleMini, type RoleRire } from "@/lib/direct/mini-clikme";
import { appelMini } from "../appel";
import { EcranMini, LeTrio, SurLeSocle, Trace } from "../ecrans";

export const enEuros = (centimes: number) => `${(centimes / 100).toFixed(2).replace(".", ",")} €`;
/** Le costume sans visage ; ou lui, pour un mouvement. */
const imageCible = (c: Pick<CarnetPublic, "roles" | "role">, x: Cible) => (mouvementMini(x) ? (c.roles.find((r) => r.cle === c.role)?.image ?? costume("normal")) : costume(x as RoleMini));
const jourDe = (d: string) => new Date(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });
/** Ceux qu'il n'a pas, ni payés. */
const fermesDe = (c: Pick<CarnetPublic, "roles" | "droits">) => ROLES_MINI.map((r) => r.cle).filter((r) => !c.roles.some((x) => x.cle === r) && !c.droits.includes(r));
/** 🤡 Ceux pour rire qui ne sont pas à lui (celui de son essai compte). */
const rireFermesDe = (c: Pick<CarnetPublic, "roles" | "droits"> & { rire?: CarnetPublic["rire"] }) => RIRE_MINI.map((r) => r.cle).filter((r) => (c.rire?.essai?.role === r || !c.roles.some((x) => x.cle === r)) && !c.droits.includes(r));
const imagesDe = (c: Pick<CarnetPublic, "roles">) => Object.fromEntries(c.roles.map((r) => [r.cle, r.image])) as Partial<Record<RoleMini, string>>;
const EN_LETTRES = ["", "un", "deux", "trois", "quatre", "cinq", "six"];

function Facon({ rond, titre, sous, prix, premiere, onClick, ...plus }: { rond: ReactNode; titre: string; sous: string; prix: string; premiere?: boolean; onClick: () => void }) {
  return (
    <button type="button" className={`pm-facon${premiere ? " premiere" : ""}`} onClick={onClick} {...plus}>
      <span className="rond">{rond}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <b>{titre}</b>
        <small>{sous}</small>
      </span>
      <span className="prix">{prix}</span>
    </button>
  );
}

export function TroisFacons({ c, role, retour, inviter, revenir, payer, erreur }: { c: CarnetPublic; role: Cible; retour: () => void; inviter: () => void; revenir: () => void; payer: () => void; erreur: string }) {
  const chez = c.commerce.replace(/^chez\s+/i, "");
  const lot = mouvementMini(role) ? [] : lotDe(fermesDe(c), role as RoleMini);
  return (
    <EcranMini retour={retour} erreur={erreur}>
      <SurLeSocle src={imageCible(c, role)} nom={nomCible(role)} dit={mouvementMini(role) ? "Apprends-moi à marcher !" : "Sors-moi de là !"} />
      <h1 style={{ marginTop: 14 }}>{nomCible(role)}</h1>
      <div className="pm-facons">
        {c.commerce ? <Facon premiere rond={<Trace t="moi" taille={30} />} titre={`Un ami vient chez ${chez}`} sous="Garde-lui une place" prix="Gratuit" onClick={inviter} data-facon="ami" /> : null}
        {c.revenir ? (
          <Facon
            // eslint-disable-next-line @next/next/no-img-element
            rond={c.photo ? <img src={c.photo} alt="" /> : <Trace t="retour" taille={30} />}
            titre={`Je reviens chez ${chez}`}
            sous={c.revenir.quand ? `À partir de ${jourDe(c.revenir.quand)}` : "Une fois par semaine"}
            prix="Gratuit"
            onClick={revenir}
            data-facon="retour"
          />
        ) : null}
        {c.vente ? <Facon rond={<Trace t="euro" taille={30} />} titre="Tout de suite" sous={lot.length > 1 ? nomLot(lot) : "À toi pour toujours"} prix={enEuros(PRIX_MINI_CENTIMES)} onClick={payer} data-facon="achat" /> : null}
      </div>
    </EcranMini>
  );
}

/** 📍 « Je reviens » : le QR du comptoir, et le chemin. */
export function JeReviens({ c, role, retour }: { c: CarnetPublic; role: Cible; retour: () => void }) {
  const r = c.revenir;
  if (!r) return null;
  return (
    <EcranMini retour={retour}>
      <h1>Je reviens chez {r.commerce.replace(/^chez\s+/i, "")}</h1>
      <div className="pm-billet" data-je-reviens>
        <div className="pm-billet-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {c.photo ? <img src={c.photo} alt="" className="fond" /> : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageCible(c, role)} alt="" className="cache" />
          <span className="verrou">
            <Trace t="cadenas" taille={34} />
          </span>
        </div>
        <b>{r.quand ? `À partir de ${jourDe(r.quand)}` : "Dès maintenant"}</b>
        <span>Sur place, ouvre l’appareil photo de ton téléphone et vise le QR du comptoir.</span>
      </div>
      <div className="pm-pousse" />
      <a className="pm-btn" href={r.chemin} target="_blank" rel="noreferrer">
        Voir le chemin
      </a>
    </EcranMini>
  );
}

/** 🐣 Le tout premier (`naissance.tsx`, `entree.tsx`) : la page de paiement s'ouvre, ou les mots à montrer. */
export async function acheterLePremier(jeton: string, role: RoleMini, accord: "majeur" | "parent"): Promise<string> {
  const r = await appelMini<{ url: string }>({ jeton, action: "acheter", role, renonce: true, accord });
  if (r.erreur !== undefined || !r.url) return r.erreur ?? "Le paiement ne répond pas. Réessaie dans un instant.";
  window.location.assign(r.url);
  return "";
}

/** `premier` : ses tout premiers Mini-moi, sans avis chez un pro (le trio). */
export function Payer({ c, role, premier, code: recu = "", retour, acheter, offrir, attente, erreur, children }: { c: Pick<CarnetPublic, "roles" | "role" | "droits"> & { rire?: CarnetPublic["rire"] }; role: Cible; premier?: boolean; /** 🎁 (le code déjà dans son lien) */ code?: string; offrir: (code: string) => void; children?: ReactNode; retour?: () => void; acheter: (tous: boolean, accord: "majeur" | "parent") => void; attente: string; erreur: string }) {
  const fermes: RoleMini[] = estRoleRire(role) ? rireFermesDe(c) : fermesDe(c);
  const lot = mouvementMini(role) ? [] : lotDe(fermes, role as RoleMini, premier);
  const [tous, setTous] = useState(false);
  const [renonce, setRenonce] = useState(false);
  const [accord, setAccord] = useState<"majeur" | "parent" | null>(null);
  const [code, setCode] = useState(recu);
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
  const prix = [{ tous: false, nom: lot.length > 1 ? nomLot(lot) : nomCible(role), centimes: prixDe(role, false) }, ...(!premier && !mouvementMini(role) && tousAuPrix(fermes) ? [{ tous: true, nom: `Les ${EN_LETTRES[fermes.length]}`, centimes: prixDe(role, true) }] : [])];
  return (
    <EcranMini retour={retour} attente={attente} erreur={erreur}>
      {lot.length > 1 ? (
        <LeTrio images={imagesDe(c)} dit={premier ? "Il nous manque ta tête !" : "On arrive !"} />
      ) : (
        <SurLeSocle src={c.rire?.essai?.role === role ? c.rire.essai.image || imageCible(c, role) : imageCible(c, role)} nom={nomCible(role)} dit="Tu ne le regretteras pas." hauteur={172} boite={256} />
      )}
      <h1 style={{ marginTop: 14 }}>À toi pour toujours</h1>
      <p className="pm-sous">{offert ? "Offert avec ton code" : "Payé une fois, sans abonnement"}</p>
      <div className="pm-facons">
        {(offert ? prix.slice(0, 1) : prix).map((p) => (
          <button key={p.nom} type="button" className="pm-prix" aria-pressed={offert || tous === p.tous} onClick={() => setTous(p.tous)} data-prix={p.centimes}>
            <span>{p.nom}</span>
            <span>
              {offert ? <s style={{ opacity: 0.6, marginRight: 10 }}>{enEuros(p.centimes)}</s> : null}
              {enEuros(offert ? 0 : p.centimes)}
            </span>
          </button>
        ))}
      </div>
      <input className="pm-champ" style={{ marginTop: 14, textAlign: "center" }} value={code} placeholder="J’ai un code" aria-label="Mon code" autoComplete="off" autoCapitalize="characters" spellCheck={false} onChange={(e) => {
          // (il colle souvent tout le message reçu : on n'en garde que le code)
          const t = e.target.value;
          const dedans = t.trim().length > 9 ? codeDansTexte(t) : "";
          setCode(dedans ? codeLisible(dedans) : t.toUpperCase().slice(0, 40));
        }} data-mon-code />
      {code.trim() && !offert ? (
        <p className="pm-sous" style={{ marginTop: 8, fontSize: 15 }} data-mot-code>
          {refus || (entier ? "On regarde ton code…" : "Ton code a huit lettres ou chiffres, comme ABCD-2345.")}
        </p>
      ) : null}
      {offert ? null : (
        <>
          <div className="pm-deux" role="group" aria-label="Ton âge" style={{ marginTop: 16 }}>
            <button type="button" aria-pressed={accord === "majeur"} onClick={() => setAccord("majeur")} data-accord="majeur">
              J’ai 18 ans ou plus
            </button>
            <button type="button" aria-pressed={accord === "parent"} onClick={() => setAccord("parent")} data-accord="parent">
              Un parent est d’accord
            </button>
          </div>
          <label className="pm-case">
            <input type="checkbox" checked={renonce} onChange={(e) => setRenonce(e.target.checked)} data-renonce />
            <span>Je le veux tout de suite : je perds donc mon délai de 14 jours pour changer d’avis.</span>
          </label>
        </>
      )}
      <div className="pm-pousse" />
      <button type="button" className="pm-btn" disabled={!offert && (Boolean(code.trim()) || !renonce || !accord)} onClick={() => (offert ? offrir(entier) : accord && acheter(tous, accord))} data-payer>
        {offert ? "L’avoir gratuitement" : `Payer ${enEuros(prixDe(role, tous))}`}
      </button>
      {children}
    </EcranMini>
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
  return (
    <EcranMini retour={retour} attente={attente} erreur={erreur}>
      <SurLeSocle src={vu?.image || costume(role)} nom={r.nom} dit={vu ? "Tu m’as déjà oublié ?" : r.salut} hauteur={250} boite={370} />
      <h1 style={{ marginTop: 14 }} data-pour-rire={role}>
        {r.nom}
      </h1>
      <p className="pm-sous">{vu ? "Son jour avec toi est fini." : c.rire.peut ? "Avec ta tête, gratuit pendant un jour. Tu peux en essayer un seul." : "Avec ta tête."}</p>
      <div className="pm-pousse" />
      {c.rire.peut ? (
        <button type="button" className="pm-btn" onClick={essayer} data-essayer>
          L’essayer
        </button>
      ) : null}
      {c.vente ? (
        <button type="button" className={c.rire.peut ? "pm-btn b" : "pm-btn"} style={{ marginTop: 10 }} onClick={garder} data-le-garder>
          Le garder pour toujours : {enEuros(PRIX_RIRE_CENTIMES)}
        </button>
      ) : null}
    </EcranMini>
  );
}

/** 🎉 Il est sorti ; un du trio : les trois, et ceux qui enfilent encore leur costume (le serveur les finit sans lui : on le dit). Puis la messagerie. */
export function IlEstAToi({ c, role, ecrire, voir }: { c: CarnetPublic; role: RoleMini; ecrire: () => void; voir: () => void }) {
  const r = c.roles.find((x) => x.cle === role) ?? c.roles[0];
  const images = imagesDe(c);
  const trio = TRIO.includes(r.cle) && TRIO.every((x) => images[x] || c.seFabriquent.includes(x));
  const reste = TRIO.filter((x) => c.seFabriquent.includes(x));
  const essai = c.rire.essai?.role === r.cle ? c.rire.essai : null;
  return (
    <EcranMini>
      {trio ? <LeTrio images={images} attend={c.seFabriquent} dit={reste.length ? "Et voilà le premier !" : "Ça va chauffer !"} hauteur={236} /> : <SurLeSocle src={r.image} nom={roleMini(r.cle).nom} dit={roleMini(r.cle).salut} hauteur={250} boite={370} />}
      <h1 style={{ marginTop: 18 }} data-il-est-a-toi={r.cle} data-trio-complet={trio && !reste.length ? "" : undefined}>
        {trio && !reste.length ? "Ton trio est à toi" : essai ? "Il est avec toi !" : "Il est à toi"}
      </h1>
      {essai ? (
        <p className="pm-sous" data-jusqua>
          Jusqu’à {jusqua(essai.fin)}
        </p>
      ) : trio && reste.length ? (
        <p className="pm-sous" role="status" data-trio-arrive>
          {nomLot(reste)} {reste.length > 1 ? "enfilent leur" : "enfile son"} costume. N’attends pas : {reste.length > 1 ? "ils te rejoindront tout seuls" : "il te rejoindra tout seul"}, même si tu fermes la page.
        </p>
      ) : c.droits.length ? (
        <p className="pm-sous" style={{ color: "#ffd23f", fontWeight: 800 }}>
          {c.droits.length > 1 ? `Encore ${c.droits.length} à ouvrir` : `Encore un à ouvrir : ${roleMini(c.droits[0]).nom}`}
        </p>
      ) : null}
      <div className="pm-pousse" />
      <p className="pm-sous" style={{ marginBottom: 14 }} data-communique>
        Il t’accompagne dans ta messagerie.
        <br />
        <b>Communique différemment avec tes amis.</b>
      </p>
      <button type="button" className="pm-btn" onClick={ecrire} data-vers-messages>
        Ouvrir ma messagerie
      </button>
      <button type="button" className="pm-btn b" style={{ marginTop: 10 }} onClick={voir} data-voir-mes-mini-moi>
        Voir mes Mini-moi
      </button>
    </EcranMini>
  );
}
