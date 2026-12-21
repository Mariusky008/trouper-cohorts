"use client";

/**
 * ⭐ CLIKME PRO — LE LIEN DU CLIENT GUEST (maquette https://claude.ai/artifact/8r4E2gLUkHN1hRBUQfor5H, écran 3) : qui
 * l'invite et son rôle, son selfie avec son accord, son Mini-moi ; « Non merci », ou se retirer plus tard. Sans compte.
 * Le serveur : `/api/serie-pro/guest`.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { STYLES_SERIE, reduireSelfie } from "@/app/autour-de-moi/assistante/serie/commun";
import type { GuestPublic } from "@/lib/direct/serie-pro-invites-serveur";

export function Guest({ jeton }: { jeton: string }) {
  const [g, setG] = useState<GuestPublic | null | undefined>(undefined);
  const [photo, setPhoto] = useState("");
  const [accord, setAccord] = useState(false);
  const [erreur, setErreur] = useState("");
  const [attente, setAttente] = useState("");
  const entree = useRef<HTMLInputElement>(null);

  const appel = useCallback(
    async (action: string, plus: Record<string, unknown> = {}, mot = "") => {
      setErreur("");
      if (mot) setAttente(mot);
      try {
        const r = await fetch("/api/serie-pro/guest", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jeton, action, ...plus }) });
        const j = (await r.json().catch(() => ({}))) as { guest?: GuestPublic; error?: string };
        if (r.status === 404) return setG(null);
        if (!r.ok) return setErreur(j.error || "Ça n’a pas marché. Réessaie.");
        if (j.guest) setG(j.guest);
      } catch {
        setErreur("Pas de réseau. Réessaie.");
      } finally {
        if (mot) setAttente("");
      }
    },
    [jeton],
  );
  useEffect(() => {
    void appel("etat");
  }, [appel]);

  const clos = g && (g.etat === "refuse" || g.etat === "retire");
  return (
    <div className="sp">
      <style>{STYLES_SERIE}</style>
      {attente && (
        <div className="gen" role="status">
          <i className="charge" />
          {attente}
        </div>
      )}
      {g === null && (
        <div className="corps" style={{ textAlign: "center", paddingTop: 80 }}>
          <div className="titre-grand">Ce lien n’est plus valable.</div>
        </div>
      )}
      {g && clos && (
        <div className="corps" style={{ textAlign: "center", paddingTop: 80 }} data-guest-clos>
          <div className="titre-grand">C’est noté.</div>
          <p className="sous">Tu ne joues pas dans l’épisode de {g.commerce}. Ton Mini-moi est effacé.</p>
        </div>
      )}
      {g && !clos && (
        <>
          <div className="corps" style={{ textAlign: "center", paddingTop: 24 }}>
            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 0, marginBottom: 10 }}>
              {g.patron && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={g.patron} alt="" style={{ width: 96, height: 96, borderRadius: "50%", objectFit: "cover", objectPosition: "50% 10%", background: "#2a2150" }} />
              )}
              {g.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={g.image} alt="Ton Mini-moi" style={{ width: 96, height: 96, borderRadius: "50%", objectFit: "cover", objectPosition: "50% 10%", background: "#2a2150", marginLeft: -12 }} data-guest-mini-moi />
              ) : (
                <div style={{ width: 96, height: 96, borderRadius: "50%", border: "3px dashed var(--or)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--or)", fontWeight: 800, marginLeft: -12 }}>Toi&nbsp;?</div>
              )}
            </div>
            <span style={{ display: "inline-block", background: "var(--or)", color: "#0d0a1a", borderRadius: 999, padding: "5px 12px", fontSize: 13, fontWeight: 900 }}>⭐ GUEST STAR</span>
            {g.etat === "pret" ? (
              <>
                <div className="titre-grand" style={{ marginTop: 14 }}>
                  C’est fait, {g.prenom}&nbsp;!
                </div>
                <p className="sous">
                  Ton Mini-moi joue dans l’épisode de {g.commerce}. Ton rôle : « {g.role} ». Garde ce lien : il te permet de te retirer quand tu veux.
                </p>
              </>
            ) : (
              <>
                <div className="titre-grand" style={{ marginTop: 14 }}>
                  {g.prenom}, <em>{g.commerce}</em> t’invite dans son épisode
                </div>
                <p className="sous">Ton rôle : « {g.role} ». Un selfie, et ton Mini-moi entre dans la série. Sans compte.</p>
                <input ref={entree} type="file" accept="image/*" capture="user" hidden onChange={async (e) => setPhoto(await reduireSelfie(e.target.files?.[0] as File).catch(() => ""))} data-guest-photo />
                {photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photo} alt="Ton selfie" style={{ width: 140, height: 180, objectFit: "cover", borderRadius: 16, margin: "14px auto 0", display: "block" }} />
                ) : null}
                <button type="button" className="btn gris" onClick={() => entree.current?.click()} disabled={g.essaisRestants <= 0}>
                  🤳 {photo ? "Reprendre mon selfie" : "Prendre mon selfie"}
                </button>
                <label style={{ display: "flex", gap: 10, alignItems: "flex-start", textAlign: "left", fontSize: 14, marginTop: 14, lineHeight: 1.4 }}>
                  <input type="checkbox" checked={accord} onChange={(e) => setAccord(e.target.checked)} style={{ width: 22, height: 22, margin: 0, flex: "none", accentColor: "#ff3d8b" }} data-guest-accord />
                  J’accepte que mon Mini-moi joue dans cet épisode de {g.commerce}. Retirable à tout moment.
                </label>
              </>
            )}
            {erreur && <div className="erreur">{erreur}</div>}
          </div>
          <div className="bas">
            {g.etat === "pret" ? (
              !g.sorti && (
                <button type="button" className="btn gris petit" onClick={() => window.confirm("Te retirer de l’épisode ? Ton Mini-moi sera effacé.") && void appel("retirer")} data-guest-retirer>
                  Me retirer de l’épisode
                </button>
              )
            ) : (
              <>
                <button type="button" className="btn" disabled={!photo || !accord} onClick={() => void appel("selfie", { selfie: photo, accord: true }, "On fabrique ton Mini-moi…")} data-guest-jouer>
                  Je joue&nbsp;!
                </button>
                <button type="button" className="btn gris petit" onClick={() => void appel("refuser")} data-guest-refuser>
                  Non merci
                </button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
