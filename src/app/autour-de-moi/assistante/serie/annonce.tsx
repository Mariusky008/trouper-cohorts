"use client";

/**
 * 📣 CLIKME PRO — LES ANNONCES (lot P5, `docs/univers/clikme-pro.md` § 11.4). Quoi et qui (ses mots, un à trois Mini-moi,
 * où, la voix, la photo) → ce qu'ils disent (« ✨ L'IA écrit » trois dialogues à partir de ses seuls mots, ou « ✍️ J'écris »)
 * → la scène (au bord : rien à fabriquer ; dans la scène : une image ; animée : une vidéo) → l'aperçu monté dans le
 * téléphone → « ✓ Garder » (épinglée 7 jours dans « Ma série ») → Partager, Enregistrer.
 *
 * ⚡ L'ANNONCE EXPRESS (27 décembre 2026, maquette validée) : une phrase toute prête (« Il me reste une place
 * aujourd'hui à 15 h »), modifiable, dite par son Mini-moi au bord de la photo, tout de suite : rien à fabriquer, aucune
 * IA. Son Démon peut ajouter une petite phrase (écrite d'avance, modifiable). Épinglée jusqu'à minuit.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { MINI_MOI_PAR_ANNONCE, OU_ANNONCE, type OuAnnonce, type VoixAnnonce } from "@/lib/direct/serie-pro-annonce";
import type { AnnoncePublique } from "@/lib/direct/serie-pro-annonce-serveur";
import { texteAffiche } from "@/lib/direct/serie-pro-semaine";
import type { SeriePublique } from "@/lib/direct/serie-pro-serveur";
import { Rond, reduireSelfie } from "./commun";
import { formatEpisode, monterEpisode, type PersoMontage } from "./montage-episode";
import { Partager } from "./partager";
import { deposer } from "./semaine";

type Appel = (action: string, plus?: Record<string, unknown>, mot?: string) => Promise<Record<string, unknown> | null>;
type Quotas = { scene: number; animee: number };

const VOIX: { cle: VoixAnnonce; nom: string }[] = [
  { cle: "ia", nom: "🔊 Leurs voix" },
  { cle: "moi", nom: "🎙️ Ma voix" },
  { cle: "bulles", nom: "💬 Bulles seules" },
];

/** `depart` : la liste (« Mes annonces »), l'express ou l'annonce complète (les deux cartes de « ＋ Créer »). */
export function AnnonceEcran({ serie, appel, onFermer, depart = "liste" }: { serie: SeriePublique; appel: Appel; onFermer: () => void; depart?: "liste" | "express" | "complete" }) {
  const [liste, setListe] = useState<AnnoncePublique[] | undefined>(undefined);
  const [quotas, setQuotas] = useState<Quotas>({ scene: 0, animee: 0 });
  const [ouverte, setOuverte] = useState<AnnoncePublique | null>(null);
  const [nouvelle, setNouvelle] = useState(depart === "complete");
  const [rapide, setRapide] = useState(depart === "express");
  const appelA = useCallback(
    async (action: string, plus: Record<string, unknown> = {}, mot = "") => {
      const j = await appel(action, plus, mot);
      if (j?.quotas) setQuotas(j.quotas as Quotas);
      if (j && "annonce" in j) setOuverte((j.annonce as AnnoncePublique | null) ?? null);
      if (j && "annonces" in j) setListe(j.annonces as AnnoncePublique[]);
      return j;
    },
    [appel],
  );
  const lu = useRef(false);
  useEffect(() => {
    if (lu.current) return;
    lu.current = true;
    void appel("annonces").then((j) => {
      setListe((j?.annonces as AnnoncePublique[] | undefined) ?? []);
      if (j?.quotas) setQuotas(j.quotas as Quotas);
      if (!(j?.annonces as unknown[] | undefined)?.length) setNouvelle(true);
    });
  }, [appel]);

  if (liste === undefined) return <div className="corps" />;
  if (ouverte)
    return (
      <EcranAnnonce
        key={ouverte.id}
        serie={serie}
        a={ouverte}
        appel={appelA}
        onRetour={() => {
          setOuverte(null);
          setNouvelle(false);
          setRapide(false);
          void appelA("annonces");
        }}
      />
    );
  if (rapide) return <Express serie={serie} appel={appelA} onRetour={onFermer} />;
  if (nouvelle) return <Nouvelle serie={serie} quotas={quotas} appel={appelA} onRetour={() => (liste.length ? setNouvelle(false) : onFermer())} />;
  return (
    <>
      <div className="haut">
        <button type="button" className="ret" onClick={onFermer} aria-label="Retour">
          ‹
        </button>
        <h2>Mes annonces</h2>
      </div>
      <div className="corps">
        <button type="button" className="btn" onClick={() => setRapide(true)} data-nouvelle-express>
          ⚡ Une annonce express
        </button>
        <button type="button" className="btn gris petit" onClick={() => setNouvelle(true)} data-nouvelle-annonce>
          📣 Une annonce complète
        </button>
        {liste.map((a) => (
          <button type="button" key={a.id} className="c" style={{ marginTop: 10 }} onClick={() => setOuverte(a)} data-annonce={a.id}>
            <span className="ic">{a.express ? "⚡" : OU_ANNONCE.find((x) => x.cle === a.ou)?.emoji}</span>
            <span>
              <b>{a.texte.length > 60 ? `${a.texte.slice(0, 59)}…` : a.texte}</b>
              <small>{new Date(a.creee).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</small>
            </span>
            <span className={`prix ${a.video ? "ok" : "att"}`}>{a.partage ? "✓ Partagée" : a.video ? (a.epinglee ? "📌 Épinglée" : "✓ Prête") : "À finir"}</span>
          </button>
        ))}
      </div>
    </>
  );
}

// ─── 1. quoi et qui ──────────────────────────────────────────────────────────────────────────────────────────────────────

function Nouvelle({ serie, quotas, appel, onRetour }: { serie: SeriePublique; quotas: Quotas; appel: Appel; onRetour: () => void }) {
  const prets = serie.personnages.filter((p) => p.fabrication === "pret" && (!p.reel || (p.accord && !p.accord.retire)));
  const [texte, setTexte] = useState("");
  const [qui, setQui] = useState<string[]>(prets.filter((p) => p.role === "patron").map((p) => p.id));
  const [ou, setOu] = useState<OuAnnonce>("bord");
  const [voix, setVoix] = useState<VoixAnnonce>("ia");
  const [photo, setPhoto] = useState("");
  const [photoSemaine, setPhotoSemaine] = useState<string | null | undefined>(undefined);
  const entree = useRef<HTMLInputElement>(null);
  const lu = useRef(false);
  useEffect(() => {
    if (lu.current) return;
    lu.current = true;
    void appel("semaine").then((j) => setPhotoSemaine(((j?.semaine as { photoUrl?: string } | null | undefined)?.photoUrl as string | undefined) ?? null));
  }, [appel]);

  // un 4e toucher remplace le plus ancien
  const toucher = (id: string) => setQui((q) => (q.includes(id) ? q.filter((x) => x !== id) : [...q, id].slice(-MINI_MOI_PAR_ANNONCE)));
  const reste = (o: OuAnnonce) => (o === "bord" ? null : quotas[o]);
  const fond = photo || photoSemaine || "";
  return (
    <>
      <div className="haut">
        <button type="button" className="ret" onClick={onRetour} aria-label="Retour">
          ‹
        </button>
        <h2>Une annonce</h2>
      </div>
      <div className="corps">
        <div className="lab">Ce que tu veux dire</div>
        <textarea className="champ" rows={3} maxLength={300} value={texte} onChange={(e) => setTexte(e.target.value)} placeholder="Nouveauté, horaires, fermeture, événement…" aria-label="Ton annonce" data-texte-annonce />
        <div className="lab">Qui le dit ({qui.length} / {MINI_MOI_PAR_ANNONCE})</div>
        <div className="choix-mm">
          {prets.map((p) => (
            <button type="button" key={p.id} className={qui.includes(p.id) ? "on" : ""} onClick={() => toucher(p.id)} data-qui={p.role}>
              <Rond p={p} />
              {p.nom}
            </button>
          ))}
        </div>
        <small className="sous">{qui.length > 1 ? "Ils en discutent." : "Un seul : un message."}</small>
        <div className="lab">Où</div>
        <div className="cartes">
          {OU_ANNONCE.map((o) => {
            const r = reste(o.cle);
            return (
              <button type="button" key={o.cle} className={`c${ou === o.cle ? " on" : ""}`} disabled={r === 0} style={r === 0 ? { opacity: 0.45 } : undefined} onClick={() => setOu(o.cle)} data-ou={o.cle}>
                <span className="ic">{o.emoji}</span>
                <span>
                  <b>{o.nom}</b>
                  <small>{o.dit}</small>
                </span>
                <span className="prix">{r === null ? "Illimité" : `${r} ce mois`}</span>
              </button>
            );
          })}
        </div>
        <div className="lab">La voix</div>
        <div className="puces">
          {VOIX.map((v) => (
            <button type="button" key={v.cle} className={`puce${voix === v.cle ? " on" : ""}`} onClick={() => setVoix(v.cle)} data-voix-annonce={v.cle}>
              {v.nom}
            </button>
          ))}
        </div>
        <div className="lab">La photo</div>
        <input
          ref={entree}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) setPhoto(await reduireSelfie(f).catch(() => ""));
          }}
          data-photo-annonce
        />
        {fond ? (
          <div className="ligne">
            <span style={{ width: 54, height: 54, borderRadius: 12, background: `#000 url(${fond}) center/cover`, flex: "none" }} />
            <div style={{ flex: 1 }}>
              <b>{photo ? "Ta photo" : "La photo de la semaine"}</b>
            </div>
            <button type="button" className="puce" onClick={() => entree.current?.click()}>
              📸 Une autre
            </button>
          </div>
        ) : (
          <button type="button" className="c" onClick={() => entree.current?.click()}>
            <span className="ic">📸</span>
            <span>
              <b>Prendre une photo</b>
              <small>Ton lieu, ton travail, ton équipe…</small>
            </span>
          </button>
        )}
      </div>
      <div className="bas">
        <button
          type="button"
          className="btn"
          disabled={texte.trim().length < 3 || !qui.length || !fond}
          onClick={() => void appel("annonce-nouvelle", { texte, qui, ou, voix, ...(photo ? { photo } : {}) }, "On prépare ton annonce…")}
          data-continuer-annonce
        >
          Continuer
        </button>
      </div>
    </>
  );
}

// ─── ⚡ l'annonce express ────────────────────────────────────────────────────────────────────────────────────────────────

type Modele = { cle: string; ic: string; nom: string; quand?: boolean; heure?: boolean; phrase: (o: { jour: string; heure: string }) => string; etiquette: (o: { jour: string; heure: string }) => string; demon: string };
/** Les phrases toutes prêtes : il les touche, elles se remplissent, il peut tout changer. Aucun fait ajouté. */
export const MODELES_EXPRESS: Modele[] = [
  {
    cle: "place",
    ic: "🕒",
    nom: "Une place se libère",
    quand: true,
    heure: true,
    phrase: (o) => `Il me reste une place ${o.jour} à ${o.heure}. Premier qui m’écrit, premier servi !`,
    etiquette: (o) => (o.jour === "demain" ? `Demain · ${o.heure}` : `1 place · ${o.heure}`),
    demon: "Moi je dis : fonce. Elle ne restera pas longtemps.",
  },
  { cle: "ferme", ic: "🚪", nom: "Fermé", quand: true, phrase: (o) => `C’est fermé ${o.jour}. On se retrouve très vite !`, etiquette: (o) => `Fermé ${o.jour}`, demon: "Même les meilleurs ont besoin d’une pause." },
  { cle: "retard", ic: "⏰", nom: "Petit retard", phrase: () => "J’ai un petit quart d’heure de retard. Merci de votre patience !", etiquette: () => "Petit retard", demon: "Profitez-en pour souffler un peu." },
  { cle: "horaires", ic: "📅", nom: "Nouveaux horaires", phrase: () => "Nouveaux horaires : ", etiquette: () => "Nouveaux horaires", demon: "Plus aucune excuse pour ne pas venir !" },
  { cle: "libre", ic: "✍️", nom: "Autre chose", phrase: () => "", etiquette: () => "", demon: "Je n’ai rien à ajouter. Pour une fois." },
];
const JOURS_EXPRESS = ["aujourd’hui", "demain"];
const HEURES_EXPRESS = ["9 h", "10 h", "11 h", "14 h", "15 h", "16 h", "17 h", "18 h"];

function Express({ serie, appel, onRetour }: { serie: SeriePublique; appel: Appel; onRetour: () => void }) {
  const prets = serie.personnages.filter((p) => p.fabrication === "pret" && (!p.reel || (p.accord && !p.accord.retire)));
  const patron = prets.find((p) => p.role === "patron") ?? prets[0];
  const demon = prets.find((p) => p.role === "demon");
  const [cle, setCle] = useState("place");
  const [jour, setJour] = useState(JOURS_EXPRESS[0]);
  const [heure, setHeure] = useState("15 h");
  const m = MODELES_EXPRESS.find((x) => x.cle === cle)!;
  const [texte, setTexte] = useState(m.phrase({ jour, heure }));
  const [change, setChange] = useState(false);
  const [avecDemon, setAvecDemon] = useState(false);
  const [ligneDemon, setLigneDemon] = useState(m.demon);
  const [voix, setVoix] = useState<VoixAnnonce>("ia");
  const [photo, setPhoto] = useState("");
  const [photoSemaine, setPhotoSemaine] = useState<string | null | undefined>(undefined);
  const prendre = useRef<HTMLInputElement>(null);
  const galerie = useRef<HTMLInputElement>(null);
  const lu = useRef(false);
  useEffect(() => {
    if (lu.current) return;
    lu.current = true;
    void appel("semaine").then((j) => setPhotoSemaine(((j?.semaine as { photoUrl?: string } | null | undefined)?.photoUrl as string | undefined) ?? null));
  }, [appel]);

  // une phrase toute prête se remplit à chaque toucher (tant qu'il ne l'a pas changée à la main)
  const choisir = (o: { cle?: string; jour?: string; heure?: string }) => {
    const n = MODELES_EXPRESS.find((x) => x.cle === (o.cle ?? cle))!;
    const j = o.jour ?? jour;
    const h = o.heure ?? heure;
    if (o.cle) setCle(o.cle);
    if (o.jour) setJour(o.jour);
    if (o.heure) setHeure(o.heure);
    setTexte(n.phrase({ jour: j, heure: h }));
    setChange(false);
    if (o.cle) setLigneDemon(n.demon);
  };
  const lirePhoto = async (f?: File) => {
    if (f) setPhoto(await reduireSelfie(f).catch(() => ""));
  };
  const fond = photo || photoSemaine || "";
  const etiquette = change || cle === "libre" ? "" : m.etiquette({ jour, heure });
  const pret = texte.trim().length >= 3 && Boolean(patron) && Boolean(fond);
  const dire = () => {
    if (!patron) return;
    const qui = [patron.id, ...(avecDemon && demon && ligneDemon.trim() ? [demon.id] : [])];
    const lignes = [{ qui: patron.id, texte: texte.trim() }, ...(qui.length > 1 && demon ? [{ qui: demon.id, texte: ligneDemon.trim() }] : [])];
    void appel("annonce-nouvelle", { texte: texte.trim(), qui, ou: "bord", voix, express: true, etiquette, lignes, ...(photo ? { photo } : {}) }, "Ton Mini-moi se prépare…");
  };
  return (
    <>
      <div className="haut">
        <button type="button" className="ret" onClick={onRetour} aria-label="Retour">
          ‹
        </button>
        <h2>⚡ Qu’est-ce qu’on annonce ?</h2>
      </div>
      <div className="corps" data-express>
        <div className="puces">
          {MODELES_EXPRESS.map((x) => (
            <button type="button" key={x.cle} className={`puce${cle === x.cle ? " on" : ""}`} onClick={() => choisir({ cle: x.cle })} data-modele-express={x.cle}>
              {x.ic} {x.nom}
            </button>
          ))}
        </div>
        {m.quand && (
          <>
            <div className="lab">Quand</div>
            <div className="puces">
              {JOURS_EXPRESS.map((j) => (
                <button type="button" key={j} className={`puce${jour === j ? " on" : ""}`} onClick={() => choisir({ jour: j })} data-jour-express={j === "demain" ? "demain" : "aujourdhui"}>
                  {j === "demain" ? "Demain" : "Aujourd’hui"}
                </button>
              ))}
            </div>
          </>
        )}
        {m.heure && (
          <>
            <div className="lab">À quelle heure</div>
            <div className="puces">
              {HEURES_EXPRESS.map((h) => (
                <button type="button" key={h} className={`puce${heure === h ? " on" : ""}`} onClick={() => choisir({ heure: h })} data-heure-express={h.replace(" h", "")}>
                  {h}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="lab">{cle === "libre" ? "Ta phrase" : "Ta phrase (tu peux la changer)"}</div>
        <textarea
          className="champ"
          rows={3}
          maxLength={140}
          value={texte}
          onChange={(e) => (setTexte(e.target.value), setChange(true))}
          placeholder={`Ce que ${patron?.nom || "ton Mini-moi"} doit dire…`}
          aria-label="Ta phrase"
          data-texte-express
        />
        <div className="lab">La photo</div>
        <input ref={prendre} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void lirePhoto(e.target.files?.[0])} data-photo-express />
        <input ref={galerie} type="file" accept="image/*" hidden onChange={(e) => void lirePhoto(e.target.files?.[0])} />
        <div className="ligne">
          {fond ? <span style={{ width: 54, height: 54, borderRadius: 12, background: `#000 url(${fond}) center/cover`, flex: "none" }} /> : <span style={{ fontSize: 26 }}>📸</span>}
          <div style={{ flex: 1 }}>
            <b>{photo ? "Ta photo" : fond ? "La photo de la semaine" : "Il faut une photo"}</b>
            <small>{patron?.nom || "Ton Mini-moi"} s’assoit au bord.</small>
          </div>
        </div>
        <div className="puces">
          <button type="button" className="puce" onClick={() => prendre.current?.click()} data-prendre-express>
            📷 Prendre
          </button>
          <button type="button" className="puce" onClick={() => galerie.current?.click()}>
            🖼️ Mes photos
          </button>
          {photo && photoSemaine && (
            <button type="button" className="puce" onClick={() => setPhoto("")}>
              ↺ Celle de la semaine
            </button>
          )}
        </div>
        <div className="lab">La voix</div>
        <div className="puces">
          {VOIX.map((v) => (
            <button type="button" key={v.cle} className={`puce${voix === v.cle ? " on" : ""}`} onClick={() => setVoix(v.cle)} data-voix-express={v.cle}>
              {v.cle === "ia" ? "🔊 Sa voix" : v.nom}
            </button>
          ))}
        </div>
        {demon && (
          <>
            <div className="ligne">
              <Rond p={demon} />
              <div style={{ flex: 1 }}>
                <b>{demon.nom || "Ton Démon"} ajoute son grain de sel</b>
                <small>Une petite phrase en plus, que tu peux changer.</small>
              </div>
              <button type="button" className={`puce${avecDemon ? " on" : ""}`} aria-pressed={avecDemon} onClick={() => setAvecDemon(!avecDemon)} data-demon-express>
                {avecDemon ? "Oui" : "Non"}
              </button>
            </div>
            {avecDemon && <input className="champ" maxLength={140} value={ligneDemon} onChange={(e) => setLigneDemon(e.target.value)} aria-label="Ce que dit ton Démon" data-ligne-demon />}
          </>
        )}
      </div>
      <div className="bas">
        <button type="button" className="btn" disabled={!pret} onClick={dire} data-dire-express>
          ▶ {patron?.nom || "Mon Mini-moi"} le dit
        </button>
      </div>
    </>
  );
}

// ─── 2 à 4 : ce qu'ils disent, la scène, l'aperçu, garder et partager ──────────────────────────────────────────────────

function EcranAnnonce({ serie, a, appel, onRetour }: { serie: SeriePublique; a: AnnoncePublique; appel: Appel; onRetour: () => void }) {
  const nom = (id: string) => serie.personnages.find((p) => p.id === id)?.nom ?? "?";
  const [ecrire, setEcrire] = useState(!a.repliques.length);
  const [lignes, setLignes] = useState<Record<string, string>>({});
  const [mode, setMode] = useState<"ia" | "moi">("ia");
  const toile = useRef<HTMLCanvasElement>(null);
  const [fichier, setFichier] = useState<File | null>(null);
  const [joue, setJoue] = useState(false);
  const [temps, setTemps] = useState(0);
  const [mot, setMot] = useState("");
  const [enreg, setEnreg] = useState<{ i: number; r: MediaRecorder } | null>(null);
  const titre = a.texte.length > 48 ? `${a.texte.slice(0, 47)}…` : a.texte;

  // 🎬 l'animée se tourne : le téléphone redemande toutes les 15 s
  const enTournage = a.animee?.etat === "commande" || a.scene?.etat === "commande";
  useEffect(() => {
    if (a.animee?.etat !== "commande") return;
    const t = window.setInterval(() => void appel("annonce-suivre", { id: a.id }), 15_000);
    return () => window.clearInterval(t);
  }, [a.animee?.etat, a.id, appel]);

  const sceneManque = (a.ou === "scene" && a.scene?.etat !== "pret") || (a.ou === "animee" && a.animee?.etat !== "pret");
  const voixManque = a.voix === "moi" && a.repliques.some((r) => !r.son);

  // 🎙️ sa voix, réplique par réplique
  const enregistrer = async (i: number) => {
    if (enreg) {
      enreg.r.stop();
      return;
    }
    setMot("");
    const flux = await navigator.mediaDevices?.getUserMedia({ audio: true }).catch(() => null);
    if (!flux) return setMot("Le micro n’est pas permis. Autorise-le, puis réessaie.");
    const type = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find((x) => MediaRecorder.isTypeSupported?.(x)) ?? "";
    const r = new MediaRecorder(flux, type ? { mimeType: type } : undefined);
    const morceaux: Blob[] = [];
    r.ondataavailable = (x) => x.data.size && morceaux.push(x.data);
    r.onstop = async () => {
      flux.getTracks().forEach((x) => x.stop());
      setEnreg(null);
      const b = new Blob(morceaux, { type: r.mimeType || "audio/webm" });
      const d = await appel("annonce-depot", { id: a.id, quoi: "voix", i, type: b.type }, "On garde ta voix…");
      if (!d?.jeton) return;
      if (!(await deposer(String(d.seau), String(d.chemin), String(d.jeton), new File([b], "voix", { type: b.type })))) return setMot("Ta voix n’a pas pu partir. Réessaie.");
      await appel("annonce-ma-voix", { id: a.id, i, fichier: d.fichier }, "On garde ta voix…");
    };
    r.start();
    setEnreg({ i, r });
  };

  const monter = async () => {
    let ici = a;
    if (a.voix === "ia" && a.repliques.some((r) => !r.son)) {
      const j = await appel("annonce-voix", { id: a.id }, "Ta troupe enregistre ses voix…");
      if (!j?.annonce) return;
      ici = j.annonce as AnnoncePublique;
    }
    if (!toile.current) return;
    setJoue(true);
    setFichier(null);
    setMot("");
    const persos: PersoMontage[] = serie.personnages.map((p) => ({ id: p.id, nom: p.nom, role: p.role, calme: p.rushes.calme, parle: p.rushes.parle, image: p.image }));
    const f = await monterEpisode(
      toile.current,
      {
        photo: ici.photoUrl ?? "",
        persos,
        repliques: ici.repliques.map((r) => ({ qui: r.qui, texte: texteAffiche(r.texte, serie.ton), son: ici.voix === "bulles" ? undefined : r.son })),
        commerce: serie.commerce.nom,
        n: 0,
        jour: "",
        titre,
        aSuivre: "",
        annonce: true,
        ...(ici.etiquette ? { etiquette: `⚡ ${ici.etiquette}` } : ici.express ? { etiquette: "⚡ Annonce express" } : {}),
        ...(ici.ou === "scene" && ici.sceneUrl ? { fond: ici.sceneUrl } : {}),
        ...(ici.ou === "animee" && ici.animeeUrl ? { spectacle: ici.animeeUrl } : {}),
      },
      { filmer: true, onTemps: setTemps },
    ).catch(() => null);
    setJoue(false);
    setFichier(f);
    if (!f) setMot(formatEpisode() ? "Le film n’a pas pu se faire. Rejoue-le." : "Ce téléphone ne sait pas filmer l’annonce.");
  };

  const garder = async () => {
    if (!fichier) return;
    const d = await appel("annonce-depot", { id: a.id, quoi: "video", type: fichier.type }, "On garde ton annonce…");
    if (!d?.jeton) return;
    if (!(await deposer(String(d.seau), String(d.chemin), String(d.jeton), fichier))) return setMot("L’annonce n’a pas pu partir. Réessaie.");
    if (await appel("annonce-valider", { id: a.id, fichier: d.fichier }, "On garde ton annonce…")) setFichier(null);
  };

  const entete = (
    <div className="haut">
      <button type="button" className="ret" onClick={onRetour} aria-label="Retour">
        ‹
      </button>
      <h2>📣 L’annonce</h2>
    </div>
  );

  // ─── ce qu'ils disent ───
  if (ecrire && !a.video)
    return (
      <>
        {entete}
        <div className="corps">
          <p className="sous" style={{ marginTop: 0 }}>
            « {a.texte} »
          </p>
          <div className="puces">
            <button type="button" className={`puce${mode === "ia" ? " on" : ""}`} onClick={() => setMode("ia")}>
              ✨ L’IA écrit
            </button>
            <button type="button" className={`puce${mode === "moi" ? " on" : ""}`} onClick={() => setMode("moi")} data-j-ecris>
              ✍️ J’écris
            </button>
          </div>
          {mode === "ia" ? (
            <>
              <p className="sous">Trois façons de le dire, avec tes seuls mots : jamais un prix, une date ou une promotion que tu n’as pas écrits.</p>
              {(a.propositions ?? []).map((pr, k) => (
                <button
                  type="button"
                  key={k}
                  className="c"
                  style={{ marginTop: 10, display: "block" }}
                  onClick={async () => (await appel("annonce-texte", { id: a.id, k }, "On garde ce texte…")) && setEcrire(false)}
                  data-proposition={k}
                >
                  {pr.map((r, i) => (
                    <small key={i} style={{ display: "block", margin: "3px 0", color: "var(--txt)" }}>
                      <b style={{ display: "inline", fontSize: 13 }}>{nom(r.qui)}</b> : {texteAffiche(r.texte, serie.ton)}
                    </small>
                  ))}
                </button>
              ))}
              <button type="button" className="btn gris petit" onClick={() => void appel("annonce-proposer", { id: a.id }, "Ta troupe cherche comment le dire…")} data-proposer>
                {a.propositions?.length ? "↻ Trois autres" : "✨ Proposer trois dialogues"}
              </button>
            </>
          ) : (
            <>
              {a.qui.map((id) => (
                <div key={id}>
                  <div className="lab">{nom(id)}</div>
                  <input className="champ" maxLength={140} value={lignes[id] ?? ""} onChange={(e) => setLignes({ ...lignes, [id]: e.target.value })} aria-label={`Ce que dit ${nom(id)}`} data-ligne={id} />
                </div>
              ))}
              <button
                type="button"
                className="btn"
                disabled={!a.qui.some((id) => lignes[id]?.trim())}
                onClick={async () => (await appel("annonce-texte", { id: a.id, lignes: a.qui.map((id) => ({ qui: id, texte: lignes[id] ?? "" })) }, "On garde ton texte…")) && setEcrire(false)}
                data-garder-lignes
              >
                C’est ça
              </button>
            </>
          )}
        </div>
      </>
    );

  // ─── la scène, l'aperçu, garder, partager ───
  return (
    <>
      {entete}
      <div className="corps">
        <div style={{ position: "relative", width: "100%", maxWidth: 300, margin: "0 auto", aspectRatio: "9/16", borderRadius: 18, overflow: "hidden", background: "#000" }}>
          {a.video && !joue && !fichier ? (
            <video src={a.video} controls playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} data-annonce-video />
          ) : (
            <canvas ref={toile} width={720} height={1280} style={{ width: "100%", height: "100%" }} data-montage-annonce />
          )}
          {joue && <div style={{ position: "absolute", left: 0, bottom: 0, height: 4, width: `${temps * 100}%`, background: "var(--rose)" }} />}
        </div>
        {a.ou !== "bord" && !a.video && (
          <div className="ligne" data-scene-annonce={a.ou === "animee" ? (a.animee?.etat ?? "aucune") : (a.scene?.etat ?? "aucune")}>
            <span style={{ fontSize: 26 }}>{a.ou === "animee" ? "🎬" : "🖼️"}</span>
            <div style={{ flex: 1 }}>
              <b>{sceneManque ? (enTournage ? "Ta scène se fabrique…" : a.ou === "animee" ? "Ta scène animée" : "Ta troupe dans ta photo") : "Ta scène est prête"}</b>
              <small>
                {a.animee?.etat === "rate" || a.scene?.etat === "rate"
                  ? (a.animee?.erreur ?? a.scene?.erreur ?? "La fabrication a échoué.")
                  : enTournage
                    ? "Quelques minutes. Tu peux revenir plus tard."
                    : sceneManque
                      ? a.ou === "animee"
                        ? "Ils bougent dans ta photo. Une par mois."
                        : "Posés dans ta photo, avec leur ombre."
                      : "Regarde l’aperçu."}
              </small>
            </div>
            {sceneManque && !enTournage && (
              <button type="button" className="puce" onClick={() => void appel("annonce-scene", { id: a.id }, "Ta troupe entre dans ta photo…")} data-fabriquer-scene>
                Fabriquer
              </button>
            )}
            {enTournage && <i className="charge" />}
          </div>
        )}
        {!joue && !fichier && (
          <div style={{ marginTop: 12 }}>
            {a.repliques.map((r, i) => (
              <div key={i} style={{ display: "flex", gap: 8, alignItems: "center", margin: "6px 0" }}>
                <p className="sous" style={{ margin: 0, color: "var(--txt)", flex: 1 }}>
                  <b>{nom(r.qui)}</b> : {texteAffiche(r.texte, serie.ton)}
                </p>
                {a.voix === "moi" && !a.video && (
                  <button type="button" className={`puce${enreg?.i === i ? " on" : ""}`} disabled={Boolean(enreg && enreg.i !== i)} onClick={() => void enregistrer(i)} data-ma-voix={i}>
                    {enreg?.i === i ? "⏹ Stop" : r.son ? "✓ 🎙️" : "🎙️"}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        {a.video && !fichier && !joue && (
          <div className="puces" style={{ marginTop: 10 }}>
            <button type="button" className={`puce${a.epinglee ? " on" : ""}`} onClick={() => void appel("annonce-epingler", { id: a.id, oui: !a.epinglee })} data-epingler>
              📌 {a.epinglee ? (a.express ? "Épinglée jusqu’à minuit" : "Épinglée dans Ma série") : "Épingler 7 jours"}
            </button>
            <button type="button" className="puce" onClick={async () => (await appel("annonce-effacer", { id: a.id }, "On efface…")) && onRetour()} data-effacer-annonce>
              🗑️ Effacer
            </button>
          </div>
        )}
        {mot && <div className="erreur">{mot}</div>}
      </div>
      <div className="bas">
        {fichier ? (
          <>
            <button type="button" className="btn" onClick={() => void garder()} data-garder-annonce>
              ✓ Garder
            </button>
            <button type="button" className="btn gris petit" onClick={() => void monter()}>
              ▶ Rejouer
            </button>
          </>
        ) : (
          !joue && (
            <>
              {a.video && <Partager e={{ n: 0, id: a.id, titre, video: a.video }} commerce={serie.commerce.nom} appel={appel} />}
              <button type="button" className={a.video ? "btn gris petit" : "btn"} disabled={sceneManque || voixManque || Boolean(enreg)} onClick={() => void monter()} data-monter-annonce>
                {a.video ? "▶ Remonter l’annonce" : "▶ Voir l’annonce"}
              </button>
              {!a.video && (
                <button type="button" className="btn gris petit" onClick={() => setEcrire(true)}>
                  ✍️ Changer le texte
                </button>
              )}
            </>
          )
        )}
      </div>
    </>
  );
}
