"use client";

/**
 * 📺 COMMENTER UNE VIDÉO DU JOUR (lot R9 — `lib/direct/commentaires.ts`, maquette #r9 validée le 7 décembre 2026).
 *
 * 1. Choisis la vidéo (celles du jour de son fil). 2. Choisis ton moment : la vidéo joue en petit, la frise dessous (en
 * jaune, là où la salle a réagi), on glisse jusqu'à la seconde voulue. 3. « 💬 Commenter ce moment » : la vidéo s'arrête ;
 * 🪧 pancarte, ✍️ écrit ou 🎤 sa voix (30 s), et jusqu'à 5 gags. « ▶ Voir l'aperçu » : la vidéo repart deux secondes avant,
 * s'arrête, sa figurine surgit (le même écran que les autres verront), puis reprend. « Envoyer » : dans les vidéos du jour,
 * à cette seconde. La vidéo YouTube n'est jamais copiée.
 *
 * (8 décembre 2026) « 😂 Ta réaction » : sa vraie tête, comme dans les salons ; la pancarte devient une bulle de pensée ;
 * après l'envoi, une feuille « 📤 Où tu l'envoies ? » (le fil, c'est fait ; WhatsApp ; le partage du téléphone ; le lien) —
 * le lien est celui d'un moment (`/moment/<id>`, les grands moments), préparé dès l'envoi pour partir au premier toucher.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { ApercuVideo, STYLES_APERCU, allerALaSecondeDeLApercu, basculerPauseDeLApercu, pauserPourCommentaire, reprendreApresCommentaire, secondeDeLApercu, useApercuEnPause } from "../apercu-video";
import { CommentaireSurLaVideo, STYLES_COMMENTAIRE } from "../commentaire-moment";
import { STYLES_DUEL, VoixDuel, enDataUrl, type VoixPrete } from "../duel-eclair";
import Link from "next/link";
import { COMMENTAIRE, PHRASES_COMMENTAIRE as P, REACTIONS_COMMENTAIRE, SORTES_COMMENTAIRE, minuteDe, type CommentaireVu, type SorteCommentaire } from "@/lib/direct/commentaires";
import type { CleMoment } from "@/lib/direct/grands-moments";
import { useMaVivante } from "../figurine-qui-reagit";
import { RAYONS_GAGS, gagsDuRayon, type RayonGag } from "@/lib/direct/gags";
import { vignetteYouTube } from "@/lib/direct/tele";
import type { CarteVideo, DetailsVideo, FilVideos } from "@/lib/direct/fil-videos";

const ROUTE = "/api/direct/fil-videos";
/** (l'aperçu : au plus six secondes d'attente de la vidéo, puis la figurine surgit quand même) */
const APERCU_MAX_MS = 6000;

type Etape = "video" | "moment" | "comment" | "envoye";

export function CommenterUnMoment({ video: depart }: { video: string | null }) {
  const [fil, setFil] = useState<FilVideos | null>(null);
  const [panne, setPanne] = useState("");
  const [choisie, setChoisie] = useState<CarteVideo | null>(null);
  const [details, setDetails] = useState<DetailsVideo | null>(null);
  const [etape, setEtape] = useState<Etape>("video");
  const [t, setT] = useState(0);
  const glisse = useRef(false);
  const [sorte, setSorte] = useState<SorteCommentaire>("pancarte");
  const [texte, setTexte] = useState("");
  const [voix, setVoix] = useState<VoixPrete | null>(null);
  const [gags, setGags] = useState<string[]>([]);
  const [rayon, setRayon] = useState<RayonGag>("gestes");
  const [apercu, setApercu] = useState<number>(0);
  const [note, setNote] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [reaction, setReaction] = useState<CleMoment | null>(null);
  const vivante = useMaVivante();
  // (📤 après l'envoi : la feuille « Où tu l'envoies ? » et le lien du moment — `null` : en préparation, "" : raté)
  const [ou, setOu] = useState(false);
  const [lien, setLien] = useState<string | null>(null);
  const [copie, setCopie] = useState(false);

  // (les vidéos du jour : celles de son fil, sans les vidéos de figurines)
  useEffect(() => {
    let fini = false;
    fetch(ROUTE, { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { fil?: FilVideos; error?: string }) => {
        if (fini) return;
        if (!j.fil) return setPanne(j.error ?? P.aucune);
        const f = { ...j.fil, cartes: j.fil.cartes.filter((c) => !c.figurine) };
        setFil(f);
        const c = depart ? f.cartes.find((x) => x.id === depart) : undefined;
        if (c) {
          setChoisie(c);
          setEtape("moment");
        }
      })
      .catch(() => !fini && setPanne(P.aucune));
    return () => {
      fini = true;
    };
  }, [depart]);

  // (la frise et ses commentaires : un seul par personne)
  const id = choisie?.id ?? null;
  useEffect(() => {
    if (!id) return;
    let fini = false;
    fetch(`${ROUTE}?video=${encodeURIComponent(id)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { details?: DetailsVideo }) => !fini && setDetails(j.details ?? null))
      .catch(() => undefined);
    return () => {
      fini = true;
    };
  }, [id]);
  const mien = details?.commentaires?.find((c) => c.moi) ?? null;

  // (la seconde de la vidéo, sous le curseur, tant qu'on ne le tient pas)
  useEffect(() => {
    if (!id || etape !== "moment") return;
    const tic = window.setInterval(() => {
      if (glisse.current) return;
      const s = secondeDeLApercu(id);
      if (s !== null) setT(s);
    }, 250);
    return () => window.clearInterval(tic);
  }, [id, etape]);
  const enPause = useApercuEnPause(id ?? "");

  const choisir = (c: CarteVideo) => {
    setChoisie(c);
    setDetails(null);
    setT(0);
    setEtape("moment");
    setNote("");
  };
  const commenter = () => {
    if (!id) return;
    const s = secondeDeLApercu(id);
    if (s !== null) setT(Math.round(s * 10) / 10);
    pauserPourCommentaire(id);
    setEtape("comment");
    setNote("");
  };
  const duree = Math.max(1, choisie?.duree ?? 0);

  // (l'aperçu : la vidéo repart deux secondes avant, s'arrête à la seconde, la figurine surgit)
  // 🐛 (9 décembre 2026, le propriétaire : « quand j'appuie Voir l'aperçu, rien ne s'affiche ») — le bouton est tout en bas :
  // la vidéo était sortie de l'écran, son lecteur éteint (un seul aperçu à l'écran dans toute l'appli), et on attendait
  // une seconde qui ne venait jamais. La vidéo reste maintenant collée en haut pendant qu'on commente ; on attend que son
  // lecteur soit là, et au bout de six secondes au plus, la figurine surgit quand même.
  const attente = useRef(0);
  useEffect(() => () => window.clearInterval(attente.current), []);
  const voirApercu = () => {
    if (!id) return;
    window.clearInterval(attente.current);
    (document.activeElement as HTMLElement | null)?.blur?.();
    document.querySelector(".cmt-video")?.scrollIntoView({ block: "nearest" });
    setApercu(0);
    const depart = Date.now();
    let parti = false;
    const surgir = () => {
      window.clearInterval(attente.current);
      pauserPourCommentaire(id);
      setApercu(Date.now());
    };
    attente.current = window.setInterval(() => {
      const s = secondeDeLApercu(id);
      if (Date.now() - depart > APERCU_MAX_MS) return surgir();
      if (s === null) return;
      if (!parti) {
        reprendreApresCommentaire(id);
        parti = allerALaSecondeDeLApercu(id, Math.max(0, t - 2));
        return;
      }
      if (s >= t) surgir();
    }, 120);
  };
  const finApercu = useCallback(() => {
    setApercu(0);
    if (id) reprendreApresCommentaire(id);
  }, [id]);

  const pret = sorte === "voix" ? Boolean(voix) : texte.trim().length > 0;
  const max = sorte === "pancarte" ? COMMENTAIRE.signesPancarte : COMMENTAIRE.signesEcrit;
  const vu: Pick<CommentaireVu, "prenom" | "figurine" | "sorte" | "texte" | "son" | "duree" | "gags" | "t" | "vivante" | "reaction"> = {
    prenom: "Toi",
    figurine: fil?.moi.figurine ?? null,
    vivante,
    ...(reaction ? { reaction } : {}),
    sorte,
    texte: sorte === "voix" ? "" : texte.trim(),
    ...(sorte === "voix" && voix ? { son: voix.url, duree: voix.duree } : {}),
    gags,
    t,
  };

  // 📤 (9 décembre 2026, le propriétaire : « WhatsApp, Instagram… et Copier le lien restent grisés ») — le lien du moment
  // (son image faite par le serveur) prend plusieurs secondes : les choix attendaient, grisés. Il se prépare toujours dès
  // l'envoi, mais les choix marchent tout de suite : tant qu'il n'est pas prêt (ou s'il rate), c'est le lien
  // de la vidéo dans le fil (`/collection?salle=<vidéo>`) qui part ; WhatsApp, lui, l'attend quatre secondes au plus.
  const lienAttendu = useRef<Promise<string>>(Promise.resolve(""));
  const lienDuFil = id && typeof window !== "undefined" ? `${window.location.origin}/collection?salle=${encodeURIComponent(id)}` : "";
  const lienQuiPart = lien || lienDuFil;
  const preparerLeLien = (video: string) => {
    setLien(null);
    setCopie(false);
    lienAttendu.current = fetch("/api/direct/moment", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ video, titre: choisie?.titre ?? "", t, e: reaction ?? "rire", ...(sorte !== "voix" && texte.trim() ? { mot: texte.trim() } : {}) }),
    })
      .then((x) => (x.ok ? x.json() : null))
      .then((x: { lien?: string } | null) => (x?.lien ? (x.lien.startsWith("http") ? x.lien : `${window.location.origin}${x.lien}`) : ""))
      .catch(() => "")
      .then((l) => (setLien(l), l));
  };
  const versWhatsapp = (l: string) => `https://wa.me/?text=${encodeURIComponent(`${P.partage} ${l}`)}`;
  const envoyerWhatsapp = async () => {
    if (lien) return void window.open(versWhatsapp(lien), "_blank", "noopener");
    const l = await Promise.race([lienAttendu.current, new Promise<string>((ok) => window.setTimeout(() => ok(""), 4000))]);
    window.location.href = versWhatsapp(l || lienDuFil);
  };

  const envoyer = async () => {
    if (!id || !pret || envoi) return;
    setEnvoi(true);
    setNote("");
    try {
      const son = sorte === "voix" && voix ? await enDataUrl(voix.blob) : undefined;
      const r = await fetch(ROUTE, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "commenter", id, sorte, t, gags, ...(reaction ? { reaction } : {}), ...(sorte === "voix" ? { son, duree: voix?.duree } : { texte }) }),
      });
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) return setNote(j.error ?? "Ça n'a pas marché. Réessaie.");
      // (le lien du moment se prépare pendant qu'on choisit où l'envoyer)
      preparerLeLien(id);
      setOu(true);
    } catch {
      setNote("Ça n'a pas marché. Réessaie.");
    } finally {
      setEnvoi(false);
    }
  };
  const effacerLeMien = async () => {
    if (!id) return;
    const r = await fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "commentaire-effacer", id }) });
    if (r.ok) setDetails((d) => (d ? { ...d, commentaires: (d.commentaires ?? []).filter((c) => !c.moi) } : d));
    else setNote("Ça n'a pas marché. Réessaie.");
  };
  const toucherGag = (g: string) => setGags((l) => (l.includes(g) ? l.filter((x) => x !== g) : l.length >= COMMENTAIRE.gags ? l : [...l, g]));

  return (
    <main className="cmt" data-commenter={etape}>
      <style>{STYLES_APERCU + STYLES_COMMENTAIRE + STYLES_DUEL + STYLES_COMMENTER}</style>
      <header className="cmt-haut">
        <a href="/collection" className="cmt-retour" aria-label={P.retour}>
          ←
        </a>
        <h1>📺 {P.titre}</h1>
      </header>

      {etape === "video" && (
        <section>
          <h2>{P.choisirVideo}</h2>
          {!fil && !panne && <p className="cmt-note">…</p>}
          {(panne || (fil && !fil.cartes.length)) && <p className="cmt-note">{panne || P.aucune}</p>}
          <ul className="cmt-liste">
            {fil?.cartes.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => choisir(c)} data-commenter-video={c.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={vignetteYouTube(c.id)} alt="" loading="lazy" />
                  <span>
                    <b>{c.titre}</b>
                    <small>
                      {c.chaine} · {minuteDe(c.duree)}
                    </small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {choisie && (etape === "moment" || etape === "comment") && (
        <section>
          <div className="cmt-video">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="cmt-vignette" src={vignetteYouTube(choisie.id)} alt="" />
            <ApercuVideo id={choisie.id} />
            {apercu > 0 && <CommentaireSurLaVideo key={apercu} c={vu} onFin={finApercu} />}
          </div>
          <p className="cmt-titre">{choisie.titre}</p>

          {etape === "moment" && (
            <>
              {mien ? (
                <div className="cmt-deja">
                  <p>{P.dejaFait}</p>
                  <button type="button" onClick={() => void effacerLeMien()} data-commentaire-effacer>
                    {P.effacer}
                  </button>
                </div>
              ) : (
                <>
                  <h2>{P.choisirMoment}</h2>
                  <div className="cmt-frise">
                    {(details?.frise?.reperes ?? []).map((r) => (
                      <span key={r.t} style={{ left: `${Math.min(100, (r.t / duree) * 100)}%` }} aria-hidden="true">
                        {r.e}
                      </span>
                    ))}
                    {(details?.frise?.courbe ?? []).map((b) => (
                      <i key={`${b.t}-${b.cle}`} style={{ left: `${Math.min(100, (b.t / duree) * 100)}%`, height: `${8 + b.p * 22}px` }} aria-hidden="true" />
                    ))}
                  </div>
                  <input
                    className="cmt-curseur"
                    type="range"
                    min={0}
                    max={duree}
                    step={0.5}
                    value={Math.min(t, duree)}
                    aria-label={P.choisirMoment}
                    onPointerDown={() => (glisse.current = true)}
                    onChange={(e) => setT(Number(e.target.value))}
                    onPointerUp={(e) => {
                      glisse.current = false;
                      if (id) allerALaSecondeDeLApercu(id, Number((e.target as HTMLInputElement).value));
                    }}
                    onKeyUp={(e) => id && allerALaSecondeDeLApercu(id, Number((e.target as HTMLInputElement).value))}
                    data-commenter-curseur
                  />
                  <p className="cmt-sous">
                    <b>{minuteDe(t)}</b> · {P.momentSous}
                    <button type="button" className="cmt-pause" onClick={() => id && basculerPauseDeLApercu(id)}>
                      {enPause ? "▶" : "⏸"}
                    </button>
                  </p>
                  <button type="button" className="cmt-principal" onClick={commenter} data-commenter-moment>
                    {P.commenter} · {minuteDe(t)}
                  </button>
                </>
              )}
            </>
          )}

          {etape === "comment" && (
            <>
              <h2>
                {P.comment} <small>· {minuteDe(t)}</small>
              </h2>
              <div className="cmt-sortes" role="tablist">
                {SORTES_COMMENTAIRE.map((s) => (
                  <button key={s.cle} type="button" role="tab" aria-selected={sorte === s.cle} onClick={() => setSorte(s.cle)} data-commenter-sorte={s.cle}>
                    {s.e} {s.nom}
                  </button>
                ))}
              </div>
              {sorte === "voix" ? (
                <VoixDuel pret={voix} onPret={setVoix} />
              ) : (
                <label className="cmt-champ">
                  <span>{sorte === "pancarte" ? P.ecrisPancarte : P.ecrisEcrit}</span>
                  <textarea value={texte} maxLength={max} rows={sorte === "pancarte" ? 2 : 3} placeholder={P.place} onChange={(e) => setTexte(e.target.value)} data-commenter-texte />
                  <small>
                    {[...texte].length}/{max}
                  </small>
                </label>
              )}
              <h3>{P.reaction}</h3>
              <div className="cmt-reactions" role="radiogroup" aria-label={P.reaction}>
                {REACTIONS_COMMENTAIRE.map((x) => (
                  <button key={x.cle} type="button" role="radio" aria-checked={reaction === x.cle} onClick={() => setReaction((v) => (v === x.cle ? null : x.cle))} data-commenter-reaction={x.cle}>
                    <b>{x.e}</b>
                    <small>{x.nom}</small>
                  </button>
                ))}
              </div>
              <h3>{P.gags}</h3>
              <div className="cmt-rayons" role="tablist">
                {RAYONS_GAGS.map((r) => (
                  <button key={r.cle} type="button" role="tab" aria-selected={rayon === r.cle} onClick={() => setRayon(r.cle)}>
                    {r.nom}
                  </button>
                ))}
              </div>
              <div className="cmt-gags">
                {gagsDuRayon(rayon).map((g) => (
                  <button key={g.cle} type="button" aria-pressed={gags.includes(g.cle)} onClick={() => toucherGag(g.cle)} data-commenter-gag={g.cle}>
                    <b>{g.e}</b>
                    <small>{g.nom}</small>
                  </button>
                ))}
              </div>
              <button type="button" className="cmt-second" disabled={!pret} onClick={voirApercu} data-commenter-apercu>
                {P.apercu}
              </button>
              <p className="cmt-sous">{P.apercuSous(t)}</p>
              <button type="button" className="cmt-principal" disabled={!pret || envoi} onClick={() => void envoyer()} data-commenter-envoyer>
                {envoi ? "…" : P.envoyer}
              </button>
              <p className="cmt-sous">{P.envoyerSous}</p>
              <button type="button" className="cmt-lien" onClick={() => (id && reprendreApresCommentaire(id), setEtape("moment"))}>
                {P.recommencer}
              </button>
            </>
          )}
          {note && (
            <p className="cmt-note" role="status">
              {note}
            </p>
          )}
          {etape === "moment" && (
            <button type="button" className="cmt-lien" onClick={() => setEtape("video")}>
              ← {P.choisirVideo}
            </button>
          )}
        </section>
      )}

      {ou && (
        <div className="cmt-ou-fond" role="presentation" data-ou-envoyer>
          <div className="cmt-ou" role="dialog" aria-modal="true" aria-label={P.ouTitre}>
            <span className="cmt-ou-poignee" aria-hidden="true" />
            <p className="cmt-ou-titre">{P.ouTitre}</p>
            <div className="cmt-ou-choix fait">
              <i aria-hidden="true">✓</i>
              <span>
                <b>{P.ouFil}</b>
                <small>{P.ouFilSous(t)}</small>
              </span>
            </div>
            <button type="button" className="cmt-ou-choix" onClick={() => void envoyerWhatsapp()} data-ou-whatsapp>
              <i aria-hidden="true">💬</i>
              <span>
                <b>{P.ouWhatsapp}</b>
                <small>{P.ouWhatsappSous}</small>
              </span>
            </button>
            <button
              type="button"
              className="cmt-ou-choix"
              onClick={async () => {
                const l = lienQuiPart;
                if (!l) return;
                try {
                  if (navigator.share) return void (await navigator.share({ title: "ClikMe", text: P.partage, url: l }));
                } catch (e) {
                  if ((e as Error)?.name === "AbortError") return;
                }
                await navigator.clipboard?.writeText(`${P.partage} ${l}`).catch(() => undefined);
                setCopie(true);
              }}
              data-ou-reseaux
            >
              <i aria-hidden="true">📲</i>
              <span>
                <b>{P.ouReseaux}</b>
                <small>{P.ouReseauxSous}</small>
              </span>
            </button>
            <button type="button" className="cmt-ou-choix" onClick={() => lienQuiPart && void navigator.clipboard?.writeText(lienQuiPart).then(() => setCopie(true), () => undefined)} data-ou-copier>
              <i aria-hidden="true">🔗</i>
              <span>
                <b>{copie ? P.copie : P.ouCopier}</b>
              </span>
            </button>
            <Link className="cmt-second" href={`/collection?salle=${encodeURIComponent(id ?? "")}`} data-ou-voir>
              {P.ouVoir}
            </Link>
            <Link className="cmt-principal" href="/collection" data-ou-fini>
              {P.ouFini}
            </Link>
          </div>
        </div>
      )}

      {etape === "envoye" && (
        <section className="cmt-fin">
          <p>{P.envoye}</p>
          <a className="cmt-principal" href="/collection">
            {P.retour}
          </a>
        </section>
      )}
    </main>
  );
}

const STYLES_COMMENTER = `
.cmt{min-height:100dvh;max-width:560px;margin:0 auto;padding:12px 14px 40px;background:#120c09;color:#FFF4E6;font-family:system-ui,-apple-system,sans-serif}
.cmt-haut{display:flex;align-items:center;gap:10px;margin-bottom:10px}
.cmt-haut h1{font-size:18px;margin:0}
.cmt-retour{color:#FFF4E6;text-decoration:none;font-size:22px;padding:4px 8px}
.cmt h2{font-size:16px;margin:14px 0 8px}
.cmt h2 small{opacity:.7;font-weight:700}
.cmt h3{font-size:14px;margin:14px 0 6px}
.cmt-liste{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.cmt-liste button{display:flex;gap:10px;align-items:center;width:100%;padding:6px;border:0;border-radius:14px;background:#24180f;color:inherit;text-align:left;font:inherit;cursor:pointer}
.cmt-liste img{width:112px;aspect-ratio:16/9;object-fit:cover;border-radius:10px;flex:none}
.cmt-liste b{display:block;font-size:14px;line-height:1.25}
.cmt-liste small{opacity:.7;font-size:12px}
.cmt-video{position:relative;width:100%;aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:#000}
/* (pendant qu'on commente, la vidéo reste en haut de l'écran : son lecteur reste allumé, l'aperçu se voit) */
.cmt[data-commenter="comment"] .cmt-video{position:sticky;top:0;z-index:5;box-shadow:0 10px 24px rgba(0,0,0,.5)}
.cmt-vignette{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.cmt-titre{margin:6px 2px 0;font-size:13px;font-weight:700;opacity:.85}
.cmt-frise{position:relative;height:34px;margin:4px 9px 0}
.cmt-frise span{position:absolute;top:0;transform:translateX(-50%);font-size:16px}
.cmt-frise i{position:absolute;bottom:0;width:6px;transform:translateX(-50%);border-radius:3px 3px 0 0;background:#FFC23D;opacity:.8}
.cmt-curseur{width:100%;accent-color:#FF2E9A}
.cmt-sous{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:4px 0 8px;font-size:12.5px;opacity:.8}
.cmt-pause{margin-left:auto;border:0;border-radius:999px;background:#2c1f15;color:#fff;padding:6px 12px;font:inherit;cursor:pointer}
.cmt-principal{display:block;width:100%;margin-top:10px;padding:14px;border:0;border-radius:16px;background:#FF2E9A;color:#fff;font:inherit;font-weight:900;font-size:16px;text-align:center;text-decoration:none;cursor:pointer}
.cmt-principal:disabled,.cmt-second:disabled{opacity:.45;cursor:default}
.cmt-second{display:block;width:100%;box-sizing:border-box;text-align:center;text-decoration:none;margin-top:14px;padding:12px;border:2px solid #FFC23D;border-radius:16px;background:none;color:#FFC23D;font:inherit;font-weight:900;cursor:pointer}
.cmt-lien{display:block;margin:14px auto 0;border:0;background:none;color:#FFC23D;font:inherit;font-weight:800;cursor:pointer}
.cmt-sortes,.cmt-rayons{display:flex;gap:6px;flex-wrap:wrap}
.cmt-sortes button,.cmt-rayons button{border:0;border-radius:999px;padding:9px 14px;background:#2c1f15;color:#FFF4E6;font:inherit;font-weight:800;cursor:pointer}
.cmt-sortes button[aria-selected="true"],.cmt-rayons button[aria-selected="true"]{background:#FFF4E6;color:#120c09}
.cmt-champ{display:grid;gap:4px;margin-top:10px;font-size:13px;font-weight:700}
.cmt-champ textarea{width:100%;box-sizing:border-box;border:0;border-radius:12px;padding:10px;background:#fff8ec;color:#1b0a17;font:800 16px/1.3 system-ui,sans-serif;resize:none}
.cmt-champ small{justify-self:end;opacity:.6}
.cmt-gags{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:8px}
.cmt-gags button{display:grid;justify-items:center;gap:2px;padding:6px 2px;border:2px solid transparent;border-radius:12px;background:#24180f;color:inherit;font:inherit;cursor:pointer}
.cmt-gags button[aria-pressed="true"]{border-color:#FF2E9A;background:#3a1b2c}
.cmt-gags b{font-size:24px;line-height:1}
.cmt-gags small{font-size:10px;line-height:1.1;text-align:center;opacity:.85}
.cmt-deja{margin-top:12px;padding:12px;border-radius:14px;background:#24180f}
.cmt-deja p{margin:0 0 8px;font-size:14px}
.cmt-deja button{border:0;background:none;color:#FFC23D;font:inherit;font-weight:800;cursor:pointer;padding:0}
.cmt-note{margin:10px 0 0;font-size:13px;color:#FFC23D}
.cmt-fin{margin-top:30vh;text-align:center;font-size:16px;font-weight:800}
.cmt-reactions{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:4px}
.cmt-reactions button{display:grid;justify-items:center;gap:2px;padding:6px 2px;border:2px solid transparent;border-radius:12px;background:#24180f;color:inherit;font:inherit;cursor:pointer}
.cmt-reactions button[aria-checked="true"]{border-color:#FF2E9A;background:#3a1b2c}
.cmt-reactions b{font-size:24px;line-height:1}
.cmt-reactions small{font-size:10px;line-height:1.1;text-align:center;opacity:.85}
.cmt-ou-fond{position:fixed;inset:0;z-index:50;display:flex;align-items:flex-end;justify-content:center;background:rgba(6,3,2,.62);animation:cmt-fond .15s ease-out both}
.cmt-ou{width:min(100%,560px);box-sizing:border-box;display:grid;gap:8px;padding:10px 14px calc(16px + env(safe-area-inset-bottom));border-radius:24px 24px 0 0;background:#1d140e;box-shadow:0 -14px 40px rgba(0,0,0,.55);animation:cmt-monte .22s cubic-bezier(.2,.9,.3,1) both}
.cmt-ou-poignee{justify-self:center;width:42px;height:5px;border-radius:3px;background:rgba(255,244,230,.25)}
.cmt-ou-titre{margin:2px;font-size:18px;font-weight:900}
.cmt-ou-choix{display:flex;gap:12px;align-items:center;width:100%;box-sizing:border-box;padding:12px 14px;border:2px solid transparent;border-radius:16px;background:#2f2117;color:#FFF4E6;font:inherit;text-align:left;text-decoration:none;cursor:pointer}
.cmt-ou-choix i{font-style:normal;font-size:24px;width:30px;text-align:center}
.cmt-ou-choix span{display:grid;gap:2px}
.cmt-ou-choix b{font-size:15px}
.cmt-ou-choix small{font-size:12px;opacity:.75}
.cmt-ou-choix.fait{background:#16301f;border-color:#2f7a4b}
.cmt-ou-choix.fait i{color:#5be3a0;font-weight:900}
@keyframes cmt-fond{from{opacity:0}to{opacity:1}}
@keyframes cmt-monte{from{transform:translateY(40%)}to{transform:none}}
`;
