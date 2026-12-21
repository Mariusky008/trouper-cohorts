"use client";

/**
 * 🎬 CLIKME PRO — « ＋ CRÉER » : LA SEMAINE (lot P2, `docs/univers/clikme-pro.md` § 11.3). La photo de la semaine →
 * l'histoire en quatre épisodes (« ↻ Autre histoire ») → chaque épisode : ses répliques, ses voix, son montage joué et
 * filmé dans le téléphone (`montage-episode.ts`), « ✓ Valider » (déposé sur le serveur) ou « ↻ Refaire l'épisode ».
 * (P4) Les quatre validés : « Tes 4 épisodes sont prêts », chacun avec 📤 Partager et ⬇️ Enregistrer (`partager.tsx`).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { env } from "@/lib/env";
import { PACK_CREDITS, fichesDeLEpisode, jaugeForte, MODELES } from "@/lib/direct/serie-pro";
import { PRIX_CREDITS, prendreDesCredits, refairesRestants } from "./credits";
import { texteAffiche } from "@/lib/direct/serie-pro-semaine";
import type { SeriePublique } from "@/lib/direct/serie-pro-serveur";
import type { SemainePublique } from "@/lib/direct/serie-pro-semaine-serveur";
import { reduireSelfie } from "./commun";
import { formatEpisode, monterEpisode, type PersoMontage } from "./montage-episode";
import { Partager } from "./partager";
import { InvitesSpectacle } from "./invites";

type Appel = (action: string, plus?: Record<string, unknown>, mot?: string) => Promise<Record<string, unknown> | null>;

/** Déposer l'épisode filmé à son adresse signée (il ne passe pas par Vercel). */
export async function deposer(seau: string, chemin: string, jeton: string, f: File): Promise<boolean> {
  const corps = new FormData();
  corps.append("cacheControl", "3600");
  corps.append("", f);
  const r = await fetch(`${env.supabaseUrl}/storage/v1/object/upload/sign/${seau}/${chemin}?token=${encodeURIComponent(jeton)}`, {
    method: "PUT",
    headers: { apikey: env.supabaseAnonKey, authorization: `Bearer ${env.supabaseAnonKey}`, "x-upsert": "true" },
    body: corps,
  }).catch(() => null);
  return Boolean(r?.ok);
}

export function SemaineEcran({ serie, appel, onFermer, depart }: { serie: SeriePublique; appel: Appel; onFermer: () => void; depart?: number }) {
  const [sem, setSem] = useState<SemainePublique | null | undefined>(undefined);
  const [ep, setEp] = useState<number | null>(depart || null);
  const appelSemaine = useCallback(
    async (action: string, plus: Record<string, unknown> = {}, mot = "") => {
      const j = await appel(action, plus, mot);
      if (j && "semaine" in j) setSem(j.semaine as SemainePublique | null);
      return j;
    },
    [appel],
  );
  const lu = useRef(false);
  useEffect(() => {
    if (lu.current) return;
    lu.current = true;
    void appel("semaine").then((j) => setSem((j?.semaine as SemainePublique | null | undefined) ?? null));
  }, [appel]);
  const entree = useRef<HTMLInputElement>(null);

  const prendre = async (f?: File) => {
    if (!f) return;
    const photo = await reduireSelfie(f).catch(() => "");
    if (!photo) return;
    const j = await appelSemaine("photo", { photo }, "On range ta photo…");
    if (j) await appelSemaine("ecrire", {}, "Ta troupe écrit ta semaine…");
  };

  if (sem === undefined) return <div className="corps" />;
  const episode = ep ? sem?.episodes.find((e) => e.n === ep) : undefined;
  if (sem && episode) return <EcranEpisode serie={serie} sem={sem} n={episode.n} appel={appelSemaine} onRetour={() => setEp(null)} />;

  const aucunValide = !sem?.episodes.some((e) => e.etat === "valide");
  const tousPrets = Boolean(sem?.episodes.length) && sem!.episodes.every((e) => e.etat === "valide");
  return (
    <>
      <div className="haut">
        <button type="button" className="ret" onClick={onFermer} aria-label="Retour">
          ‹
        </button>
        <h2>{sem?.titre || "Ta semaine"}</h2>
      </div>
      <div className="corps">
        <input ref={entree} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void prendre(e.target.files?.[0])} data-photo-semaine />
        {sem?.photoUrl ? (
          <div className="scene" style={{ aspectRatio: "4/3", background: `#000 url(${sem.photoUrl}) center/cover` }} />
        ) : (
          <button type="button" className="c" style={{ marginTop: 10, minHeight: 160, justifyContent: "center" }} onClick={() => entree.current?.click()}>
            <span className="ic">📸</span>
            <span>
              <b>La photo de la semaine</b>
              <small>Un produit, ton comptoir, ton équipe… Ta troupe en fait 4 épisodes.</small>
            </span>
          </button>
        )}
        {sem && sem.photoUrl && !sem.episodes.length && (
          <button type="button" className="btn" onClick={() => void appelSemaine("ecrire", {}, "Ta troupe écrit ta semaine…")}>
            Écrire ma semaine
          </button>
        )}
        {sem?.episodes.map((e) => (
          <button type="button" key={e.n} className="c" style={{ marginTop: 10 }} onClick={() => setEp(e.n)} data-episode={e.n}>
            <span className="ic" style={{ fontSize: 22, fontWeight: 900 }}>
              {e.n}
            </span>
            <span>
              <b>{e.titre}</b>
              <small>
                {e.jour} · {e.repliques.length} répliques
              </small>
            </span>
            <span className={`prix ${e.etat === "valide" ? "ok" : "att"}`}>{e.partage ? "✓ Partagé" : e.etat === "valide" ? "✓ Prêt" : "À monter"}</span>
          </button>
        ))}
        {tousPrets && sem && (
          <div data-tous-prets>
            <div className="lab">🎉 Tes 4 épisodes sont prêts</div>
            <p className="sous" style={{ marginTop: 0 }}>
              Publie-les quand tu veux, où tu veux. Le mieux : dans l’ordre de l’histoire, un par jour.
            </p>
            {sem.episodes.map((e) => (
              <div key={e.n} style={{ marginTop: 12 }}>
                <small className="sous" style={{ display: "block", marginBottom: 6 }}>
                  <b style={{ color: "var(--txt)" }}>
                    {e.n}. {e.titre}
                  </b>{" "}
                  · {e.jour}
                  {e.partage ? " · ✓ partagé" : ""}
                </small>
                <Partager e={e} commerce={serie.commerce.nom} appel={appelSemaine} petit />
              </div>
            ))}
          </div>
        )}
        {sem?.episodes.length ? (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
            {aucunValide && (
              <button type="button" className="puce" onClick={() => void appelSemaine("ecrire", {}, "Ta troupe écrit une autre histoire…")} data-autre-histoire>
                ↻ Autre histoire
              </button>
            )}
            {aucunValide && (
              <button type="button" className="puce" onClick={() => entree.current?.click()}>
                📸 Autre photo
              </button>
            )}
          </div>
        ) : null}
      </div>
    </>
  );
}

function EcranEpisode({ serie, sem, n, appel, onRetour }: { serie: SeriePublique; sem: SemainePublique; n: number; appel: Appel; onRetour: () => void }) {
  const e = sem.episodes.find((x) => x.n === n)!;
  const toile = useRef<HTMLCanvasElement>(null);
  const [fichier, setFichier] = useState<File | null>(null);
  const [joue, setJoue] = useState(false);
  const [nbFiches, setNbFiches] = useState(0);
  const reste = refairesRestants(serie);
  const [temps, setTemps] = useState(0);
  const [mot, setMot] = useState("");
  const invites = (sem.invites ?? []).flatMap((i) => i.persos);
  const nom = (id: string) => serie.personnages.find((p) => p.id === id)?.nom ?? invites.find((p) => p.id === id)?.nom ?? "?";

  // ★ (P3) le tournage du spectacle avance : le téléphone redemande toutes les 15 s
  const enTournage = e.spectacle?.etat === "commande";
  useEffect(() => {
    if (!enTournage) return;
    const t = window.setInterval(() => void appel("spectacle-suivre"), 15_000);
    return () => window.clearInterval(t);
  }, [enTournage, appel]);

  const monter = async () => {
    let ici = e;
    if ([...e.repliques, ...(e.precedemment ?? [])].some((r) => !r.son)) {
      const j = await appel("voix", { n }, "Ta troupe enregistre ses voix…");
      const s = j?.semaine as SemainePublique | undefined;
      if (!s) return;
      ici = s.episodes.find((x) => x.n === n) ?? e;
    }
    if (!toile.current) return;
    setJoue(true);
    setFichier(null);
    setMot("");
    const persos: PersoMontage[] = [
      ...serie.personnages.map((p) => ({ id: p.id, nom: p.nom, role: p.role, calme: p.rushes.calme, parle: p.rushes.parle, image: p.image })),
      // ⭐🏘️ les invités de l'épisode spectacle
      ...invites.map((p) => ({ id: p.id, nom: p.nom, role: p.role, calme: p.rushes?.calme, parle: p.rushes?.parle, image: p.image })),
    ];
    // 🪪 un nouveau venu dans la série : sa fiche d'identité, juste avant sa première réplique
    const fiches = fichesDeLEpisode(
      serie,
      sem.id,
      n,
      ici.repliques.map((r) => r.qui),
      sem.episodes.filter((x) => x.n < n).flatMap((x) => x.repliques.map((r) => r.qui)),
    ).flatMap((id) => {
      const p = serie.personnages.find((x) => x.id === id);
      return p ? [{ id, metier: p.metier || MODELES[p.role].libelle, jauge: jaugeForte(p.jauges) }] : [];
    });
    setNbFiches(fiches.length);
    const f = await monterEpisode(
      toile.current,
      {
        photo: sem.photoUrl ?? "",
        persos,
        repliques: ici.repliques.map((r) => ({ qui: r.qui, texte: texteAffiche(r.texte, serie.ton), son: r.son })),
        commerce: serie.commerce.nom,
        n,
        jour: e.jour,
        titre: e.titre,
        aSuivre: e.aSuivre,
        // (P3) « Précédemment » sur une image de l'épisode d'avant ; ★ la scène animée du spectacle
        ...(ici.precedemment?.length ? { precedemment: { repliques: ici.precedemment.map((r) => ({ qui: r.qui, texte: texteAffiche(r.texte, serie.ton), son: r.son })), capture: sem.episodes.find((x) => x.n === n - 1)?.video } } : {}),
        ...(e.spectacleVideo ? { spectacle: e.spectacleVideo } : {}),
        fiches,
      },
      { filmer: true, onTemps: setTemps },
    ).catch(() => null);
    setJoue(false);
    setFichier(f);
    if (!f) setMot(formatEpisode() ? "Le film n’a pas pu se faire. Rejoue-le." : "Ce téléphone ne sait pas filmer l’épisode.");
  };

  const valider = async () => {
    if (!fichier) return;
    setMot("");
    const d = await appel("depot", { n, type: fichier.type }, "On garde ton épisode…");
    if (!d?.jeton) return;
    const ok = await deposer(String(d.seau), String(d.chemin), String(d.jeton), fichier);
    if (!ok) return setMot("L’épisode n’a pas pu partir. Réessaie.");
    if (await appel("valider-episode", { n, fichier: d.fichier }, "On garde ton épisode…")) onRetour();
  };

  return (
    <>
      <div className="haut">
        <button type="button" className="ret" onClick={onRetour} aria-label="Retour">
          ‹
        </button>
        <h2>{e.titre}</h2>
        <span className="etape">
          {e.jour} · {n} / 4
        </span>
      </div>
      <div className="corps">
        <div style={{ position: "relative", width: "100%", maxWidth: 300, margin: "0 auto", aspectRatio: "9/16", borderRadius: 18, overflow: "hidden", background: "#000" }}>
          {e.etat === "valide" && e.video && !joue && !fichier ? (
            <video src={e.video} controls playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} data-episode-video />
          ) : (
            <canvas ref={toile} width={720} height={1280} style={{ width: "100%", height: "100%" }} data-montage data-fiches={nbFiches} />
          )}
          {joue && <div style={{ position: "absolute", left: 0, bottom: 0, height: 4, width: `${temps * 100}%`, background: "var(--rose)" }} />}
        </div>
        {n === 1 && !joue && !fichier && e.etat !== "valide" && (
          <div className="ligne" data-spectacle={e.spectacle?.etat ?? "aucun"}>
            <span style={{ fontSize: 26 }}>★</span>
            <div style={{ flex: 1 }}>
              <b>{e.spectacle?.etat === "pret" ? "Ta scène animée est prête" : e.spectacle?.etat === "commande" ? "Ta scène se tourne…" : "L’épisode spectacle"}</b>
              <small>
                {e.spectacle?.etat === "pret"
                  ? "Ta troupe joue dans ta photo. Monte l’épisode."
                  : e.spectacle?.etat === "commande"
                    ? "Quelques minutes. Tu peux revenir plus tard."
                    : e.spectacle?.etat === "rate"
                      ? (e.spectacle.erreur ?? "Le tournage a échoué.")
                      : "Ta troupe entre dans ta photo et la scène s’anime. Un par semaine, et 2 Refaire gratuits par mois."}
              </small>
            </div>
            {(!e.spectacle || e.spectacle.etat === "rate") && (
              <button type="button" className="puce" onClick={() => void appel("spectacle", {}, "Ta troupe entre dans ta photo…")} data-tourner>
                {e.spectacle ? "Réessayer" : "Tourner"}
              </button>
            )}
            {enTournage && <i className="charge" />}
          </div>
        )}
        {n === 1 && !joue && e.etat !== "valide" && e.spectacle?.etat === "pret" && (
          <div className="ligne" data-refaire-spectacle>
            <span style={{ fontSize: 22 }}>🎟️</span>
            <div style={{ flex: 1 }}>
              <b>La scène ne te plaît pas ?</b>
              <small>{reste.gratuits > 0 ? `${reste.gratuits} Refaire gratuit${reste.gratuits > 1 ? "s" : ""} ce mois-ci` : reste.credits > 0 ? `1 crédit (il t’en reste ${reste.credits})` : `Tes Refaire gratuits du mois sont pris`}</small>
            </div>
            {reste.gratuits > 0 || reste.credits > 0 ? (
              <button type="button" className="puce" onClick={() => void appel("spectacle", {}, "Ta troupe rejoue la scène…").then(() => setFichier(null))} data-refaire-scene>
                ↻ Refaire
              </button>
            ) : (
              <button type="button" className="puce" onClick={() => void prendreDesCredits(appel)} data-acheter-credits>
                {PACK_CREDITS} crédits · {PRIX_CREDITS}
              </button>
            )}
          </div>
        )}
        {n === 1 && !joue && !fichier && e.etat !== "valide" && <InvitesSpectacle sem={sem} commerce={serie.commerce.nom} appel={appel} onReecrire={() => void appel("ecrire", { n }, "Ta troupe réécrit l’épisode avec ses invités…").then(() => setFichier(null))} />}
        {!joue && !fichier && (
          <div style={{ marginTop: 12 }}>
            {e.precedemment?.map((r, i) => (
              <p key={`p${i}`} className="sous" style={{ margin: "6px 0" }}>
                <i>Précédemment</i> · <b>{nom(r.qui)}</b> : {texteAffiche(r.texte, serie.ton)}
              </p>
            ))}
            {e.repliques.map((r, i) => (
              <p key={i} className="sous" style={{ margin: "6px 0", color: "var(--txt)" }}>
                <b>{nom(r.qui)}</b> : {texteAffiche(r.texte, serie.ton)}
              </p>
            ))}
            {e.aSuivre && <p className="sous">À suivre : {e.aSuivre}</p>}
          </div>
        )}
        {mot && <div className="erreur">{mot}</div>}
      </div>
      <div className="bas">
        {fichier ? (
          <>
            <button type="button" className="btn" onClick={() => void valider()} data-valider-episode>
              ✓ Valider
            </button>
            <button type="button" className="btn gris petit" onClick={() => void monter()}>
              ▶ Rejouer
            </button>
          </>
        ) : (
          !joue && (
            <>
              {e.etat === "valide" && e.video && <Partager e={e} commerce={serie.commerce.nom} appel={appel} />}
              <button type="button" className={e.etat === "valide" ? "btn gris petit" : "btn"} disabled={enTournage} onClick={() => void monter()} data-monter>
                {e.etat === "valide" ? "▶ Remonter l’épisode" : "▶ Monter l’épisode"}
              </button>
            </>
          )
        )}
        {!joue && e.etat !== "valide" && (
          <button type="button" className="btn gris petit" onClick={() => void appel("ecrire", { n }, "Ta troupe réécrit l’épisode…").then(() => setFichier(null))} data-refaire-episode>
            ↻ Refaire l’épisode
          </button>
        )}
      </div>
    </>
  );
}
