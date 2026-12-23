"use client";

/**
 * ⭐🏘️ CLIKME PRO — LES INVITÉS DE L'ÉPISODE SPECTACLE (maquette https://claude.ai/artifact/8r4E2gLUkHN1hRBUQfor5H ;
 * `lib/direct/serie-pro-invites.ts`).
 *
 *   · `InvitesSpectacle` : dans l'épisode spectacle, « ⭐ Inviter 1 client guest » et « 🏘️ Inviter un voisin », et où en est
 *     chaque invité (lien envoyé, prêt, relit ses répliques…) ;
 *   · `DemandesRecues` : dans Ma série du voisin, la demande reçue (Oui / Non merci), puis ses répliques à relire, puis
 *     l'épisode sorti à partager.
 */
import { useEffect, useState } from "react";
import { HOTE_PRO } from "@/lib/hote-pro";
import { ROLES_GUEST, SUJETS_QUARTIER, signatureVoisin } from "@/lib/direct/serie-pro-invites";
import type { SemainePublique } from "@/lib/direct/serie-pro-semaine-serveur";
import { FeuilleFigurant } from "./figurant";
import type { DemandePublique, Voisin } from "@/lib/direct/serie-pro-invites-serveur";

type Appel = (action: string, plus?: Record<string, unknown>, mot?: string) => Promise<Record<string, unknown> | null>;

const partagerLien = async (texte: string, url: string) => {
  const nav = navigator as Navigator & { share?: (d: { text: string; url: string }) => Promise<void> };
  if (nav.share) return nav.share({ text: texte, url }).catch(() => undefined);
  window.open(`https://wa.me/?text=${encodeURIComponent(`${texte} ${url}`)}`, "_blank", "noopener");
};

export function InvitesSpectacle({ sem, commerce, appel, onReecrire }: { sem: SemainePublique; commerce: string; appel: Appel; onReecrire: () => void }) {
  const [feuille, setFeuille] = useState<"client" | "voisin" | "figurant" | null>(null);
  const invites = (sem.invites ?? []).filter((i) => i.etat !== "retire");
  const e1 = sem.episodes.find((e) => e.n === 1);
  const client = invites.find((i) => i.sorte === "client" && i.etat !== "refuse");
  const voisin = invites.find((i) => i.sorte === "voisin" && i.etat !== "refuse");
  const joue = (ids: string[]) => Boolean(e1?.repliques.some((r) => ids.includes(r.qui)));
  return (
    <div style={{ marginTop: 12 }} data-invites>
      <div className="lab" style={{ marginTop: 6 }}>
        Ajoute du monde dans l’épisode
      </div>
      {invites.map((i) => {
        const ids = i.persos.map((p) => p.id);
        const dedans = joue(ids);
        const relu = i.sorte === "voisin" && e1 ? i.relu === signatureVoisin(e1.repliques, ids) : true;
        const etat =
          i.etat === "refuse"
            ? "a dit non"
            : i.sorte === "client"
              ? i.etat === "pret"
                ? dedans
                  ? "joue dans l’épisode ✓"
                  : "son Mini-moi est prêt"
                : i.phrase
                  ? "attend son oui"
                  : "lien envoyé, attend son selfie"
              : i.etat === "accepte"
                ? !dedans
                  ? "a dit oui"
                  : relu
                    ? "a relu ses répliques ✓"
                    : "relit ses répliques"
                : "attend sa réponse";
        const aReecrire = (i.sorte === "client" ? i.etat === "pret" : i.etat === "accepte") && !dedans;
        return (
          <div key={i.id} className="ligne" data-invite={i.sorte} data-invite-etat={i.etat}>
            <span style={{ fontSize: 24 }}>{i.sorte === "client" ? "⭐" : "🏘️"}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <b>{i.nom}</b>
              <small>
                {i.sorte === "client" ? `« ${i.phrase ?? i.role} »` : i.role} · {etat}
              </small>
              {aReecrire && e1?.etat !== "valide" && (
                <button type="button" className="puce" style={{ marginTop: 8 }} onClick={onReecrire} data-reecrire-invites>
                  ↻ Réécrire l’épisode avec {i.sorte === "client" ? i.nom : "sa troupe"}
                </button>
              )}
              {i.sorte === "client" && i.lien && i.etat === "invite" && (
                <button type="button" className="puce" style={{ marginTop: 8 }} onClick={() => void partagerLien(`${i.nom}, ${commerce} t’invite en guest star dans son épisode !`, `${window.location.origin}${i.lien}`)} data-renvoyer-lien>
                  📲 Renvoyer le lien
                </button>
              )}
            </div>
            {e1?.etat !== "valide" && i.etat !== "refuse" && (
              <button type="button" className="ret" aria-label={`Annuler l’invitation de ${i.nom}`} onClick={() => void appel("invite-annuler", { id: i.id })}>
                ✕
              </button>
            )}
          </div>
        );
      })}
      {!client && (
        <button type="button" className="ligne" style={{ width: "100%", textAlign: "left", cursor: "pointer", color: "var(--txt)", border: "1px solid #ffc83d66" }} onClick={() => setFeuille("client")} data-inviter-client>
          <span style={{ fontSize: 24 }}>⭐</span>
          <div>
            <b>Inviter 1 client guest</b>
            <small>Un habitué joue dans l’épisode · 1 par semaine</small>
          </div>
        </button>
      )}
      {!client && sem.figurants && (
        <button type="button" className="ligne" style={{ width: "100%", textAlign: "left", cursor: "pointer", color: "var(--txt)", border: "1px solid #ff5fae66" }} onClick={() => setFeuille("figurant")} data-trouver-figurant>
          <span style={{ fontSize: 24 }}>🎬</span>
          <div>
            <b>Trouver un figurant</b>
            <small>Un Mini-moi de ta ville · s’il dit oui</small>
          </div>
        </button>
      )}
      {!voisin && (
        <button type="button" className="ligne" style={{ width: "100%", textAlign: "left", cursor: "pointer", color: "var(--txt)", border: "1px solid #4fd1c566" }} onClick={() => setFeuille("voisin")} data-inviter-voisin>
          <span style={{ fontSize: 24 }}>🏘️</span>
          <div>
            <b>Inviter un voisin</b>
            <small>Un commerce de ta ville débarque · s’il dit oui</small>
          </div>
        </button>
      )}
      {feuille === "client" && <FeuilleClient commerce={commerce} appel={appel} onFermer={() => setFeuille(null)} />}
      {feuille === "figurant" && <FeuilleFigurant photo={sem.photoUrl ?? ""} appel={appel} onFermer={() => setFeuille(null)} />}
      {feuille === "voisin" && <FeuilleVoisin appel={appel} onFermer={() => setFeuille(null)} />}
    </div>
  );
}

function FeuilleClient({ commerce, appel, onFermer }: { commerce: string; appel: Appel; onFermer: () => void }) {
  const [prenom, setPrenom] = useState("");
  const [role, setRole] = useState<string>(ROLES_GUEST[1]);
  const [lien, setLien] = useState("");
  return (
    <div className="feuille" onClick={onFermer}>
      <div onClick={(e) => e.stopPropagation()} data-feuille-client>
        <div className="titre-grand" style={{ fontSize: 24 }}>
          ⭐ Ton guest star
        </div>
        {lien ? (
          <>
            <p className="sous">Envoie-lui son lien : un selfie, son accord, et son Mini-moi entre dans l’épisode. Sans compte.</p>
            <button type="button" className="btn" onClick={() => void partagerLien(`${prenom}, ${commerce} t’invite en guest star dans son épisode !`, lien)} data-envoyer-guest>
              📲 Envoyer par WhatsApp
            </button>
            <button type="button" className="btn gris petit" onClick={() => void navigator.clipboard?.writeText(lien)}>
              Copier le lien
            </button>
            <button type="button" className="btn gris petit" onClick={onFermer}>
              Fermer
            </button>
          </>
        ) : (
          <>
            <label className="lab" htmlFor="guest-prenom">
              Son prénom
            </label>
            <input id="guest-prenom" className="champ" value={prenom} maxLength={30} onChange={(e) => setPrenom(e.target.value)} data-guest-prenom />
            <div className="lab">Son rôle dans l’épisode</div>
            <div className="puces">
              {ROLES_GUEST.map((r) => (
                <button type="button" key={r} className={`puce${role === r ? " on" : ""}`} onClick={() => setRole(r)}>
                  {r}
                </button>
              ))}
            </div>
            <input className="champ" aria-label="Ou un autre rôle" value={role} maxLength={40} onChange={(e) => setRole(e.target.value)} />
            <button
              type="button"
              className="btn"
              disabled={!prenom.trim() || !role.trim()}
              onClick={async () => {
                const j = await appel("invite-client", { prenom, role }, "On prépare son invitation…");
                if (j?.lien) setLien(`${window.location.origin}${String(j.lien)}`);
              }}
              data-creer-guest
            >
              Créer son invitation
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function FeuilleVoisin({ appel, onFermer }: { appel: Appel; onFermer: () => void }) {
  const [voisins, setVoisins] = useState<Voisin[] | null>(null);
  const [choix, setChoix] = useState("");
  const [sujet, setSujet] = useState<string>(SUJETS_QUARTIER[0]);
  useEffect(() => {
    void appel("voisins").then((j) => setVoisins(((j?.voisins as Voisin[] | undefined) ?? []) as Voisin[]));
  }, [appel]);
  const lienPro = `https://${HOTE_PRO}`;
  return (
    <div className="feuille" onClick={onFermer}>
      <div onClick={(e) => e.stopPropagation()} data-feuille-voisin>
        <div className="titre-grand" style={{ fontSize: 24 }}>
          🏘️ Inviter un voisin
        </div>
        <div className="lab">Dans ta ville, sur ClikMe</div>
        {voisins === null && <i className="charge" />}
        {voisins?.length === 0 && <p className="sous">Aucun commerce de ta ville n’a encore sa série.</p>}
        {voisins?.map((v) => (
          <button type="button" key={v.slug} className="ligne" style={{ width: "100%", textAlign: "left", cursor: "pointer", color: "var(--txt)", border: `2px solid ${choix === v.slug ? "#4fd1c5" : "transparent"}` }} onClick={() => setChoix(v.slug)} data-voisin={v.slug}>
            {v.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={v.image} alt="" style={{ width: 46, height: 46, borderRadius: "50%", objectFit: "cover", objectPosition: "50% 10%", background: "#2a2150" }} />
            ) : (
              <span style={{ fontSize: 26 }}>🏪</span>
            )}
            <div>
              <b>{v.nom}</b>
              <small>
                {v.metier} · {v.troupe} personnages
              </small>
            </div>
          </button>
        ))}
        {voisins && voisins.length > 0 && (
          <>
            <div className="lab">Le sujet de quartier</div>
            <div className="puces">
              {SUJETS_QUARTIER.map((x) => (
                <button type="button" key={x} className={`puce${sujet === x ? " on" : ""}`} onClick={() => setSujet(x)}>
                  {x}
                </button>
              ))}
            </div>
            <input className="champ" aria-label="Ou un autre sujet" value={sujet} maxLength={50} onChange={(e) => setSujet(e.target.value)} />
            <p className="sous" style={{ fontSize: 13 }}>
              Vannes bon enfant : jamais sur son commerce ni ses produits. Il relit ses répliques avant le tournage.
            </p>
            <button type="button" className="btn" disabled={!choix || !sujet.trim()} onClick={async () => (await appel("invite-voisin", { voisin: choix, sujet }, "On envoie ta demande…")) && onFermer()} data-envoyer-voisin>
              Envoyer la demande
            </button>
          </>
        )}
        <button type="button" className="btn gris petit" onClick={() => void partagerLien("Viens faire la série de ton commerce avec moi sur ClikMe :", lienPro)}>
          Pas encore sur ClikMe ? Envoie-lui l’invitation
        </button>
      </div>
    </div>
  );
}

/** 🏘️ Chez le voisin : les demandes reçues. */
export function DemandesRecues({ appel }: { appel: Appel }) {
  const [demandes, setDemandes] = useState<DemandePublique[]>([]);
  const [textes, setTextes] = useState<Record<string, Record<number, string>>>({});
  useEffect(() => {
    void appel("demandes").then((j) => setDemandes(((j?.demandes as DemandePublique[] | undefined) ?? []) as DemandePublique[]));
  }, [appel]);
  const suite = (j: Record<string, unknown> | null) => j?.demandes && setDemandes(j.demandes as DemandePublique[]);
  return (
    <>
      {demandes.map((d) => (
        <div key={d.id} className="ligne" style={{ display: "block", border: "1px solid #4fd1c566" }} data-demande={d.id} data-demande-etat={d.etat}>
          <b>
            🏘️ {d.de.nom} veut ta troupe dans son épisode spectacle
          </b>
          <small style={{ display: "block", marginTop: 2 }}>Sujet : {d.sujet}</small>
          {d.etat === "attente" && (
            <div className="puces">
              <button type="button" className="puce on" onClick={async () => suite(await appel("demande-repondre", { id: d.id, oui: true }))} data-demande-oui>
                Oui, on tourne
              </button>
              <button type="button" className="puce" onClick={async () => suite(await appel("demande-repondre", { id: d.id, oui: false }))} data-demande-non>
                Non merci
              </button>
            </div>
          )}
          {d.etat === "accepte" && !d.ecrit && <small style={{ display: "block", marginTop: 6 }}>Tu as dit oui. {d.de.nom} écrit l’épisode : tu relis tes répliques ici avant le tournage.</small>}
          {d.etat === "accepte" && d.ecrit && !d.sorti && (
            <>
              <small style={{ display: "block", margin: "8px 0 4px" }}>{d.relu ? "✓ Tu as relu. Tu peux encore changer tes répliques." : "Tes répliques (tu peux les changer) :"}</small>
              {d.repliques.map((r) =>
                r.sien ? (
                  <label key={r.i} style={{ display: "block", marginTop: 6, fontSize: 14 }}>
                    <b style={{ color: "var(--rose)" }}>{r.nom}</b>
                    <input className="champ" style={{ marginTop: 4, fontSize: 15, padding: 10 }} value={textes[d.id]?.[r.i] ?? r.texte} maxLength={110} onChange={(e) => setTextes({ ...textes, [d.id]: { ...(textes[d.id] ?? {}), [r.i]: e.target.value } })} data-ma-replique={r.i} />
                  </label>
                ) : (
                  <p key={r.i} className="sous" style={{ margin: "6px 0", fontSize: 13 }}>
                    <b>{r.nom}</b> : {r.texte}
                  </p>
                ),
              )}
              <div className="puces">
                <button
                  type="button"
                  className="puce on"
                  onClick={async () => suite(await appel("demande-relire", { id: d.id, lignes: Object.entries(textes[d.id] ?? {}).map(([i, texte]) => ({ i: Number(i), texte })) }, "On garde tes répliques…"))}
                  data-demande-relire
                >
                  ✓ Ça me va
                </button>
                <button type="button" className="puce" onClick={async () => window.confirm("Retirer ta troupe de cet épisode ?") && suite(await appel("demande-retirer", { id: d.id }))} data-demande-retirer>
                  Retirer ma troupe
                </button>
              </div>
            </>
          )}
          {d.sorti && d.lien && (
            <a className="puce on" style={{ display: "inline-block", marginTop: 8, textDecoration: "none" }} href={`/serie-pro/episode/${d.lien}`} target="_blank" rel="noopener" data-demande-episode>
              ▶ Voir et partager l’épisode
            </a>
          )}
        </div>
      ))}
    </>
  );
}
