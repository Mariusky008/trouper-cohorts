"use client";

/**
 * 🎬 CLIKME PRO — « MA SÉRIE » (lot P1 : l'inscription et la troupe ; `docs/univers/clikme-pro.md` § 11 et 12, maquette
 * https://claude.ai/artifact/RandLkmhLbpae1FfXgzZ8a). Le serveur : `/api/site-internet/pro/serie`.
 *
 * L'inscription en six étapes : le commerce et son métier → le ton → la troupe (5 personnages compris : le patron, son
 * Ange, son Démon et 2 au choix) → le selfie du patron et son caractère → l'Ange et le Démon → la fabrication → la troupe
 * assise au bord, « Entrer dans ma série ». Puis l'appli : Ma série · ＋ Créer · Ma troupe · Compte.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { JAUGES_VISIBLES, MODELES, NOMS_JAUGES, PERSONNAGES_COMPRIS, ROLES_AJOUTABLES, TONS, VOIX, comprisRestants, nomDeVoix, refuseParGoogle, type Role, type Ton } from "@/lib/direct/serie-pro";
import { NUAGE } from "@/lib/direct/mini-decors";
import { photoDuMetier } from "@/lib/direct/serie-pro-metiers";
import type { SeriePublique } from "@/lib/direct/serie-pro-serveur";
import { JOURS } from "@/lib/direct/serie-pro-semaine";
import type { SemainePublique } from "@/lib/direct/serie-pro-semaine-serveur";
import { SemaineEcran } from "./semaine";
import { AnnonceEcran } from "./annonce";
import { AvisEcran, CLE_OUVRIR_AVIS } from "./avis";
import { OngletTroc } from "./troc";
import { TableEcran } from "./table";
import { onYMange, surRendezVous } from "@/lib/direct/mes-pros";
import { Partager } from "./partager";
import type { AnnoncePublique } from "@/lib/direct/serie-pro-annonce-serveur";
import { fichierRappels } from "./partager";
import { CLE_RETOUR } from "@/app/serie-pro/paye/retour";
import { CodePro } from "./code-pro";
import { LigneCredits } from "./credits";
import { BandeauAbonnement, LigneAbonnement } from "./abonnement";
import { DemandesRecues } from "./invites";
import { HOTE_PRO } from "@/lib/hote-pro";

/** (P6) La commande d'un personnage payé, gardée le temps du paiement : au retour, on reprend là (selfie, lien…). */
const CLE_ACHAT = "serie-pro-achat";
import { AttenteMiniMoi, EnFabrication, Fiche, Rond, STYLES_SERIE, etatEnMots, reduireSelfie, type PersonnagePublic, type Reglage } from "./commun";

const METIERS = [
  { e: "🥐", n: "Boulangerie" },
  { e: "☕", n: "Café" },
  { e: "🍕", n: "Restaurant" },
  { e: "💇", n: "Coiffure" },
  { e: "👗", n: "Vêtements" },
  { e: "🌸", n: "Fleuriste" },
  { e: "🔧", n: "Garage" },
  { e: "🧘", n: "Bien-être" },
  { e: "🌀", n: "Hypnothérapeute" },
  { e: "🔨", n: "Artisan" },
  { e: "🏋️", n: "Coach sportif" },
  { e: "💼", n: "Conseil" },
];

type Ecran =
  | { ou: "commerce" }
  | { ou: "ton" }
  | { ou: "troupe" }
  | { ou: "selfie"; id: string }
  | { ou: "fiche"; id: string }
  | { ou: "ajouter" }
  | { ou: "lien"; id: string; lien: string }
  | { ou: "angedemon" }
  | { ou: "fabrique" }
  | { ou: "app"; onglet: Onglet; fiche?: string };

type Onglet = "serie" | "creer" | "troc" | "troupe" | "compte";

/** `depart` : « selfie » quand il arrive de « Créer ma série » (pro.clikme.fr) : son commerce et son métier sont déjà
 * dits, le ton Décalé et la troupe de départ sont posés ; il commence par son selfie. */
export function MaSerie({ slug, token, nom, metier, depart }: { slug: string; token: string; nom: string; metier: string; depart?: string }) {
  const [serie, setSerie] = useState<SeriePublique | null | undefined>(undefined);
  const [ecran, setEcran] = useState<Ecran>({ ou: "commerce" });
  const [erreur, setErreur] = useState("");
  const [attente, setAttente] = useState("");
  /** ＋ Créer : la semaine (0 : la liste ; 1 à 4 : cet épisode), ou rien. */
  const [creer, setCreer] = useState<number | null>(null);
  /** ＋ Créer (un onglet depuis le 24 décembre 2026) : la carte que le doigt ou la souris vise, son Mini-moi en parle. */
  const [vise, setVise] = useState<Vise | null>(null);
  /** Ma troupe : le Mini-moi dont la fiche est ouverte. */
  const [choisi, setChoisi] = useState<string | null>(null);
  const [annonce, setAnnonce] = useState(false);
  const [departAnnonce, setDepartAnnonce] = useState<"liste" | "express" | "complete">("liste");
  /** ⭐ L'option avis (son invitation, ses avis). */
  const [avis, setAvis] = useState(false);
  /** 🍽️ Son menu du jour, sous la cloche (les métiers où l’on mange). */
  const [table, setTable] = useState<false | "metier" | "menu">(false);

  const appel = useCallback(
    async (action: string, plus: Record<string, unknown> = {}, mot = ""): Promise<{ serie?: SeriePublique | null; id?: string; lien?: string } | null> => {
      setErreur("");
      if (mot) setAttente(mot);
      try {
        const r = await fetch("/api/site-internet/pro/serie", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, token, action, ...plus }) });
        const j = (await r.json().catch(() => ({}))) as { error?: string; serie?: SeriePublique | null; id?: string; lien?: string };
        if (j.serie !== undefined) setSerie(j.serie);
        // (🎁 un code refusé se dit sous son champ : `code-pro.tsx`)
        if (!r.ok && action === "code") return j;
        if (!r.ok) {
          setErreur(j.error || "Ça n’a pas marché. Réessaie.");
          return null;
        }
        return j;
      } catch {
        setErreur("Pas de réseau. Réessaie.");
        return null;
      } finally {
        if (mot) setAttente("");
      }
    },
    [slug, token],
  );

  // au départ : où il en est
  const lu = useRef(false);
  useEffect(() => {
    if (lu.current) return;
    lu.current = true;
    void appel("etat").then(async (j) => {
      const s = j?.serie;
      if (!s) return;
      setEcran(s.lancee ? { ou: "app", onglet: "serie" } : { ou: "troupe" });
      // ⭐ retour du paiement de l'option avis : on rouvre ses avis
      try {
        if (s.lancee && window.sessionStorage.getItem(CLE_OUVRIR_AVIS)) {
          window.sessionStorage.removeItem(CLE_OUVRIR_AVIS);
          setAvis(true);
        }
      } catch {
        /* (sans mémoire, rien à rouvrir) */
      }
      // 🎬 il arrive de « Créer ma série » : droit à son selfie
      const patron = s.personnages.find((p) => p.role === "patron");
      if (depart === "selfie" && !s.lancee && patron?.fabrication === "attend-selfie") {
        setEcran({ ou: "selfie", id: patron.id });
        const u = new URL(window.location.href);
        u.searchParams.delete("depart");
        window.history.replaceState(null, "", u.toString());
      }
      // 💳 (P6) retour du paiement : le personnage payé est là, on reprend avec lui
      let achat: { commande?: string; mode?: string } = {};
      try {
        achat = JSON.parse(window.sessionStorage.getItem(CLE_ACHAT) || "{}");
      } catch {
        achat = {};
      }
      const paye = achat.commande ? s.personnages.find((x) => x.commande === achat.commande) : undefined;
      if (!paye) return;
      window.sessionStorage.removeItem(CLE_ACHAT);
      if (achat.mode === "ici") return setEcran({ ou: "selfie", id: paye.id });
      if (achat.mode === "lien") {
        const l = await appel("lien", { id: paye.id });
        if (l?.lien) return setEcran({ ou: "lien", id: paye.id, lien: l.lien });
      }
      setEcran(s.lancee ? { ou: "app", onglet: "troupe" } : { ou: "troupe" });
    });
  }, [appel]);

  // la fabrique avance tant qu'il y a quelqu'un à fabriquer (le téléphone la pousse, toutes les 12 s)
  const aFabriquer = Boolean(serie?.personnages.some((p) => p.fabrication === "a-fabriquer" || p.fabrication === "en-cours"));
  useEffect(() => {
    if (!aFabriquer) return;
    const t = window.setInterval(() => void appel("avancer"), 12_000);
    return () => window.clearInterval(t);
  }, [aFabriquer, appel]);

  if (serie === undefined)
    return (
      <Cadre>
        <div className="gen" style={{ position: "relative", minHeight: "60vh", background: "none" }}>
          <i className="charge" />
        </div>
      </Cadre>
    );

  const perso = (id: string) => serie?.personnages.find((p) => p.id === id);
  const commun = { serie: serie as SeriePublique, appel, setEcran };
  const voile = attente.startsWith("On fabrique") ? (
    <AttenteMiniMoi titre={attente.replace("On fabrique", "On sculpte")} />
  ) : attente ? (
    <div className="gen" role="status">
      <i className="charge" />
      {attente}
    </div>
  ) : null;
  const err = erreur ? <div className="erreur">{erreur}</div> : null;

  if (ecran.ou === "commerce" || !serie)
    return (
      <Cadre>
        <Commerce nom={serie?.commerce.nom ?? nom} metier={serie?.commerce.metier ?? metier} erreur={err} onOk={async (n, m) => (await appel("commencer", { nom: n, metier: m })) && setEcran({ ou: "ton" })} />
        {voile}
      </Cadre>
    );

  const p = "id" in ecran ? perso(ecran.id) : undefined;
  return (
    <Cadre app={ecran.ou === "app"} serie={serie} scene={ecran.ou === "app" ? sceneDe(ecran.onglet, serie, { vise, choisi, setChoisi, onAjouter: () => setEcran({ ou: "ajouter" }) }) : undefined}>
      {ecran.ou === "ton" && <ChoixTon ton={serie.ton} onRetour={() => setEcran({ ou: "commerce" })} onOk={async (t) => (await appel("reglages", { ton: t })) && setEcran({ ou: "troupe" })} />}
      {ecran.ou === "troupe" && <Troupe {...commun} onRetour={() => setEcran({ ou: "ton" })} />}
      {ecran.ou === "selfie" && p && (
        <Selfie p={p} patron={p.role === "patron"} erreur={err} onRetour={() => setEcran({ ou: "troupe" })} onEnvoyer={async (selfie) => Boolean(await appel("selfie", { id: p.id, selfie, accord: true }, `On fabrique ${p.role === "patron" ? "ton" : "son"} Mini-moi…`))} onSuite={() => setEcran({ ou: "fiche", id: p.id })} />
      )}
      {ecran.ou === "fiche" && p && (
        <EcranFiche
          p={p}
          ton={serie.ton}
          erreur={err}
          onRetour={() => setEcran(serie.lancee ? { ou: "app", onglet: "troupe" } : { ou: "troupe" })}
          onOk={async (v, nomEtMetier) => {
            if (!(await appel("fiche", { id: p.id, ...v, ...nomEtMetier }))) return;
            setEcran(serie.lancee ? { ou: "app", onglet: "troupe" } : p.role === "patron" ? { ou: "angedemon" } : { ou: "troupe" });
          }}
          onRetirer={ROLES_AJOUTABLES.includes(p.role) ? async () => (await appel("retirer", { id: p.id })) && setEcran(serie.lancee ? { ou: "app", onglet: "troupe" } : { ou: "troupe" }) : undefined}
          onSelfie={p.reel ? () => setEcran({ ou: "selfie", id: p.id }) : undefined}
          onRefaire={p.fabrication === "rate" ? async () => void (await appel("refaire", { id: p.id })) : undefined}
        />
      )}
      {ecran.ou === "ajouter" && (
        <Ajouter
          serie={serie}
          appel={appel}
          erreur={err}
          onRetour={() => setEcran(serie.lancee ? { ou: "app", onglet: "troupe" } : { ou: "troupe" })}
          onOk={async (o) => {
            if (comprisRestants(serie) <= 0) {
              // 💳 (P6) un personnage de plus : 9,90 € une fois, chez Stripe ; le téléphone garde où revenir
              const k = (await appel("acheter", { role: o.role, nom: o.nom, metier: o.metier, reel: o.mode !== "invente" }, "On ouvre le paiement…")) as { url?: string; commande?: string } | null;
              if (!k?.url) return;
              try {
                window.sessionStorage.setItem(CLE_RETOUR, `${window.location.pathname}${window.location.search}`);
                window.sessionStorage.setItem(CLE_ACHAT, JSON.stringify({ commande: k.commande, mode: o.mode }));
              } catch {
                /* (sans mémoire : la page de retour propose de revenir par son lien) */
              }
              window.location.assign(k.url);
              return;
            }
            const j = await appel("ajouter", { role: o.role, nom: o.nom, metier: o.metier, reel: o.mode !== "invente" });
            if (!j?.id) return;
            if (o.mode === "ici") return setEcran({ ou: "selfie", id: j.id });
            if (o.mode === "lien") {
              const l = await appel("lien", { id: j.id });
              if (l?.lien) return setEcran({ ou: "lien", id: j.id, lien: l.lien });
            }
            setEcran(serie.lancee ? { ou: "app", onglet: "troupe" } : { ou: "troupe" });
          }}
        />
      )}
      {ecran.ou === "lien" && p && <Lien p={p} lien={ecran.lien} commerce={serie.commerce.nom} onOk={() => setEcran(serie.lancee ? { ou: "app", onglet: "troupe" } : { ou: "troupe" })} />}
      {ecran.ou === "angedemon" && <AngeDemon {...commun} />}
      {ecran.ou === "fabrique" && <Fabrique serie={serie} onRetour={() => setEcran({ ou: "troupe" })} erreur={err} onSuite={async () => void ((await appel("lancer")) && setEcran({ ou: "app", onglet: "serie" }))} onRelancer={async (id) => void (await appel("refaire", { id }))} />}
      {ecran.ou === "app" && creer !== null && <SemaineEcran serie={serie} appel={appel as unknown as Parameters<typeof SemaineEcran>[0]["appel"]} depart={creer} onFermer={() => setCreer(null)} />}
      {ecran.ou === "app" && creer === null && !annonce && avis && <AvisEcran serie={serie} appel={appel as unknown as Parameters<typeof AvisEcran>[0]["appel"]} onFermer={() => setAvis(false)} />}
      {ecran.ou === "app" && creer === null && annonce && <AnnonceEcran serie={serie} appel={appel as unknown as Parameters<typeof AnnonceEcran>[0]["appel"]} depart={departAnnonce} onFermer={() => (setAnnonce(false), setDepartAnnonce("liste"))} />}
      {ecran.ou === "app" && table && <TableEcran rdv={table === "metier" && surRendezVous(serie.commerce.metier)} seul={table === "menu"} commerce={serie.commerce.nom || nom} rushes={serie.personnages.find((p) => p.role === "patron")?.rushes} appel={appel as unknown as Parameters<typeof TableEcran>[0]["appel"]} erreur={erreur} onFermer={() => (setErreur(""), setTable(false))} onAvis={() => (setTable(false), setAvis(true))} />}
      {ecran.ou === "app" && creer === null && !annonce && !avis && (
        <>
          {ecran.onglet === "serie" && <OngletSerie serie={serie} appel={appel} onCreer={(n = 0) => setCreer(n)} onAnnonces={() => setAnnonce(true)} onAvis={() => setAvis(true)} onMenu={() => setTable("metier")} onAjouter={() => setEcran({ ou: "ajouter" })} />}
          {ecran.onglet === "creer" && (
            <OngletCreer
              serie={serie}
              vise={vise}
              setVise={setVise}
              onSemaine={() => (setEcran({ ou: "app", onglet: "serie" }), setCreer(0))}
              onMenu={(quoi) => setTable(quoi ?? "metier")}
              onAnnonce={() => (setEcran({ ou: "app", onglet: "serie" }), setDepartAnnonce("complete"), setAnnonce(true))}
              onExpress={() => (setEcran({ ou: "app", onglet: "serie" }), setDepartAnnonce("express"), setAnnonce(true))}
              onAvis={() => (setEcran({ ou: "app", onglet: "serie" }), setAvis(true))}
              onPerso={() => setEcran({ ou: "ajouter" })}
            />
          )}
          {ecran.onglet === "troc" && <OngletTroc slug={slug} token={token} nom={serie.commerce.nom} metier={serie.commerce.metier} miniMoi={patronDe(serie)?.image ?? ""} />}
          {ecran.onglet === "troupe" && <OngletTroupe {...commun} choisi={choisi} setChoisi={setChoisi} />}
          {ecran.onglet === "compte" && <Compte {...commun} token={token} slug={slug} />}
          <Barre onglet={ecran.onglet} onOnglet={(onglet) => (setVise(null), setEcran({ ou: "app", onglet }))} />
        </>
      )}
      {voile}
    </Cadre>
  );
}

function Cadre({ children, app, serie, scene }: { children: React.ReactNode; app?: boolean; serie?: SeriePublique | null; scene?: Omit<ProprietesScene, "serie"> }) {
  return (
    <div className={`sp${app ? " app" : ""}`}>
      <style>{STYLES_SERIE}</style>
      {/* 🖥️ (sur ordinateur, comme « Moi » chez les particuliers, 24 décembre 2026) : le ciel et la troupe en grand à gauche */}
      <div className="decor-gauche" aria-hidden={!scene}>
        {serie ? (
          <>
            <Scene serie={serie} {...scene} taille={undefined} />
            <div className="titre-gauche">
              <small>Saison 1</small>
              <b>{serie.commerce.nom}</b>
            </div>
          </>
        ) : (
          <div className="ciel">
            <video src="/mini/decors/ange.mp4" poster="/mini/decors/ange.jpg" autoPlay muted loop playsInline aria-hidden="true" />
          </div>
        )}
      </div>
      {children}
    </div>
  );
}

function Haut({ titre, etape, onRetour }: { titre: string; etape?: string; onRetour?: () => void }) {
  return (
    <div className="haut">
      {onRetour && (
        <button type="button" className="ret" onClick={onRetour} aria-label="Retour">
          ‹
        </button>
      )}
      <h2>{titre}</h2>
      {etape && <span className="etape">{etape}</span>}
    </div>
  );
}

// ─── 1. le commerce ────────────────────────────────────────────────────────────────────────────────────────────────────

function Commerce({ nom, metier, erreur, onOk }: { nom: string; metier: string; erreur: React.ReactNode; onOk: (nom: string, metier: string) => void }) {
  const [n, setN] = useState(nom);
  const [m, setM] = useState(metier);
  const autre = Boolean(m) && !METIERS.some((x) => x.n === m);
  const [libre, setLibre] = useState(autre);
  return (
    <>
      <div className="haut">
        <h2 />
        <span className="etape">1 / 6</span>
      </div>
      <div className="corps">
        <div className="titre-grand">
          Ton entreprise devient <em>une série.</em>
          <br />
          Ton équipe en est la star.
        </div>
        <div className="lab">Ton entreprise</div>
        <input className="champ" value={n} onChange={(e) => setN(e.target.value)} placeholder="Chez Kilian" maxLength={60} aria-label="Ton entreprise" />
        <div className="lab">Ton métier</div>
        <div className="puces">
          {METIERS.map((x) => (
            <button
              type="button"
              key={x.n}
              className={`puce${m === x.n && !libre ? " on" : ""}`}
              onClick={() => {
                setLibre(false);
                setM(x.n);
              }}
            >
              {x.e} {x.n}
            </button>
          ))}
          <button type="button" className={`puce${libre ? " on" : ""}`} onClick={() => setLibre(true)}>
            ＋ Autre
          </button>
        </div>
        {libre && <input className="champ" value={autre ? m : ""} onChange={(e) => setM(e.target.value)} placeholder="Ton métier" maxLength={40} aria-label="Ton métier" />}
        {erreur}
      </div>
      <div className="bas">
        <button type="button" className="btn" disabled={!n.trim() || !m.trim()} onClick={() => onOk(n.trim(), m.trim())}>
          Continuer
        </button>
      </div>
    </>
  );
}

// ─── 2. le ton ─────────────────────────────────────────────────────────────────────────────────────────────────────────

function ChoixTon({ ton, onRetour, onOk }: { ton: Ton; onRetour: () => void; onOk: (t: Ton) => void }) {
  const [t, setT] = useState<Ton>(ton);
  return (
    <>
      <Haut titre="Le ton de ta série" etape="2 / 6" onRetour={onRetour} />
      <div className="corps">
        <div className="cartes">
          {TONS.map((x) => (
            <button type="button" key={x.cle} className={`c${t === x.cle ? " on" : ""}`} onClick={() => setT(x.cle)}>
              <span className="ic">{x.emoji}</span>
              <span>
                <b>{x.nom}</b>
                <small>{x.dit}</small>
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="bas">
        <button type="button" className="btn" onClick={() => onOk(t)}>
          Continuer
        </button>
      </div>
    </>
  );
}

// ─── 3. la troupe ──────────────────────────────────────────────────────────────────────────────────────────────────────

type Commun = { serie: SeriePublique; appel: (action: string, plus?: Record<string, unknown>, mot?: string) => Promise<unknown>; setEcran: (e: Ecran) => void };

/** ↻ Sous un personnage raté : pourquoi, et le relancer (son image est gardée, seules ses vidéos repartent). */
function Relancer({ persos, appel }: { persos: PersonnagePublic[]; appel: Commun["appel"] }) {
  const rates = persos.filter((x) => x.fabrication === "rate");
  if (!rates.length) return null;
  const relancer = async () => {
    for (const x of rates) await appel("refaire", { id: x.id });
  };
  return (
    <div className="relance" data-relance>
      {rates[0].erreur && <small>{rates[0].erreur}</small>}
      <button type="button" className="fab-relancer" onClick={() => void relancer()} data-relancer={rates.map((x) => x.role).join(" ")}>
        ↻ Relancer {rates.length > 1 ? "leurs" : "ses"} vidéos
      </button>
    </div>
  );
}

/** L'état d'un ou plusieurs personnages, à droite de sa carte : prêt, en cours, raté, à faire. */
function EtatCarte({ persos }: { persos: PersonnagePublic[] }) {
  if (!persos.length) return null;
  if (persos.some((x) => x.fabrication === "rate")) return <span className="prix att">raté</span>;
  if (persos.every((x) => x.fabrication === "pret")) return <span className="prix ok">✓ prêt</span>;
  if (persos.some((x) => x.fabrication === "attend-selfie")) return <span className="prix att">À faire</span>;
  return (
    <span className="prix">
      <i className="charge" />
    </span>
  );
}

function Troupe({ serie, setEcran, onRetour, appel }: Commun & { onRetour: () => void }) {
  const patron = serie.personnages.find((p) => p.role === "patron");
  const ad = serie.personnages.filter((p) => p.role === "ange" || p.role === "demon");
  const autres = serie.personnages.filter((p) => p.role !== "patron" && p.role !== "ange" && p.role !== "demon");
  const pris = serie.personnages.filter((p) => p.compris).length;
  const patronFait = patron && patron.fabrication !== "attend-selfie";
  return (
    <>
      <Haut titre="Ta troupe" etape="3 / 6" onRetour={onRetour} />
      <div className="corps">
        <p className="sous">Un selfie par personne. On en fait son Mini-moi.</p>
        <EnFabrication persos={serie.personnages} />
        <div className="note">
          ✅ {PERSONNAGES_COMPRIS} personnages compris : toi, ton Ange, ton Démon + 2 au choix. Au-delà : 9,90 € HT par personnage, une fois.
        </div>
        <div className="cartes">
          {patron && (
            <button type="button" className="c" onClick={() => setEcran(patronFait ? { ou: "fiche", id: patron.id } : { ou: "selfie", id: patron.id })}>
              <Rond p={patron} />
              <span>
                <b>📸 Toi, le patron</b>
                <small>{!patronFait ? "Ton selfie" : patron.fabrication === "pret" ? "Ton Mini-moi est prêt" : patron.fabrication === "rate" ? "Ses vidéos ont raté" : "Ton Mini-moi est fait, ses vidéos se préparent"}</small>
              </span>
              <EtatCarte persos={[patron]} />
            </button>
          )}
          {patron && <Relancer persos={[patron]} appel={appel} />}
          <div className="c" style={{ cursor: "default" }}>
            <span style={{ display: "flex" }}>
              {ad.map((x) => (
                <Rond key={x.id} p={x} />
              ))}
            </span>
            <span>
              <b>Ton Ange et ton Démon</b>
              <small>{patronFait ? "Faits avec ton visage, tout seuls" : "Faits avec ton visage, après ton selfie"}</small>
            </span>
            {patronFait ? <EtatCarte persos={ad} /> : <span className="prix">Après ton selfie</span>}
          </div>
          <Relancer persos={ad} appel={appel} />
          {autres.map((x) => {
            const e = etatEnMots(x);
            return [
              <button type="button" key={x.id} className="c" onClick={() => setEcran(x.reel && x.fabrication === "attend-selfie" && !x.lien ? { ou: "selfie", id: x.id } : { ou: "fiche", id: x.id })}>
                <Rond p={x} />
                <span>
                  <b>
                    {MODELES[x.role].emoji} {x.nom}
                  </b>
                  <small>{x.reel ? x.metier : `${MODELES[x.role].libelle} · personnage inventé`}</small>
                </span>
                <span className={`prix ${e.classe}`}>{e.charge ? <i className="charge" /> : e.mot}</span>
              </button>,
              <Relancer key={`r${x.id}`} persos={[x]} appel={appel} />,
            ];
          })}
          <button type="button" className="c" onClick={() => setEcran({ ou: "ajouter" })} data-ajouter>
            <span className="ic">＋</span>
            <span>
              <b>Ajouter un personnage</b>
              <small>Un employé, un client, un fournisseur… Selfie ici ou par lien</small>
            </span>
          </button>
        </div>
        <p className="sous" style={{ textAlign: "right", marginTop: 8 }}>
          {pris} / {PERSONNAGES_COMPRIS + (serie.offerts ?? 0)}
        </p>
      </div>
      <div className="bas">
        <button type="button" className="btn" disabled={!patronFait} onClick={() => patron && setEcran({ ou: "fiche", id: patron.id })}>
          Continuer
        </button>
      </div>
    </>
  );
}

// ─── 4. le selfie ──────────────────────────────────────────────────────────────────────────────────────────────────────

export function Selfie({ p, patron, moi, erreur, onRetour, onEnvoyer, onSuite }: { p: PersonnagePublic; patron?: boolean; moi?: boolean; erreur: React.ReactNode; onRetour?: () => void; onEnvoyer: (selfie: string) => Promise<boolean>; onSuite: () => void }) {
  const [photo, setPhoto] = useState("");
  const [accord, setAccord] = useState(false);
  const [fait, setFait] = useState(false);
  const entree = useRef<HTMLInputElement>(null);
  const soi = patron || moi;
  const prendre = async (f?: File) => {
    if (!f) return;
    setPhoto(await reduireSelfie(f).catch(() => ""));
  };
  if (fait && p.image)
    return (
      <>
        <Haut titre={soi ? "Ton Mini-moi" : `Le Mini-moi de ${p.nom}`} onRetour={onRetour} />
        <div className="corps" style={{ textAlign: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.image} alt="" style={{ width: "70%", maxWidth: 300, aspectRatio: "9/16", objectFit: "contain", filter: "drop-shadow(0 10px 18px #0009)" }} data-mini-moi />
          {erreur}
        </div>
        <div className="bas">
          <button type="button" className="btn" onClick={onSuite}>
            {soi ? "C’est moi ✓" : "C’est bien ça ✓"}
          </button>
          {p.essaisRestants > 0 && (
            <button
              type="button"
              className="btn gris petit"
              onClick={() => {
                setFait(false);
                setPhoto("");
              }}
            >
              ↺ Refaire ({p.essaisRestants} {p.essaisRestants > 1 ? "essais" : "essai"} aujourd’hui)
            </button>
          )}
        </div>
      </>
    );
  return (
    <>
      <Haut titre={soi ? "Ton selfie" : `Le selfie de ${p.nom}`} etape={patron ? "4 / 6" : undefined} onRetour={onRetour} />
      <div className="corps">
        <button
          type="button"
          onClick={() => entree.current?.click()}
          style={{ display: "block", height: "42vh", aspectRatio: "3/4", margin: "0 auto", borderRadius: 20, border: "3px dashed #4b3d85", background: photo ? `#000 url(${photo}) center/cover` : "var(--carte)", color: "var(--txt)", fontSize: 17, fontWeight: 800, cursor: "pointer" }}
        >
          {photo ? "" : "📸 Prendre le selfie"}
        </button>
        <input ref={entree} type="file" accept="image/*" capture="user" hidden onChange={(e) => void prendre(e.target.files?.[0])} data-selfie />
        <p className="sous" style={{ marginTop: 10 }}>
          Visage de face, bien éclairé. La photo sert à fabriquer le Mini-moi, puis elle est oubliée.
        </p>
        <label className="accord">
          <input type="checkbox" checked={accord} onChange={(e) => setAccord(e.target.checked)} data-accord />
          <span>{soi ? "J’accepte que mon visage joue dans la série. Retirable à tout moment." : `${p.nom} accepte que son visage joue dans la série. Retirable à tout moment.`}</span>
        </label>
        {erreur}
      </div>
      <div className="bas">
        <button
          type="button"
          className="btn"
          disabled={!photo || !accord}
          onClick={async () => {
            if (await onEnvoyer(photo)) setFait(true);
          }}
        >
          Fabriquer {soi ? "mon" : "son"} Mini-moi
        </button>
      </div>
    </>
  );
}

// ─── 5. sa fiche ───────────────────────────────────────────────────────────────────────────────────────────────────────

function EcranFiche({
  p,
  ton,
  erreur,
  onRetour,
  onOk,
  onRetirer,
  onSelfie,
  onRefaire,
}: {
  p: PersonnagePublic;
  ton: Ton;
  erreur: React.ReactNode;
  onRetour: () => void;
  onOk: (v: Reglage, nomEtMetier: { nom?: string; metier?: string }) => void;
  onRetirer?: () => void;
  onSelfie?: () => void;
  onRefaire?: () => void;
}) {
  const [v, setV] = useState<Reglage>({ caracteres: p.caracteres, jauges: p.jauges, voix: p.voix });
  const [nom, setNom] = useState(p.nom);
  const [metier, setMetier] = useState(p.metier);
  const patron = p.role === "patron";
  const e = etatEnMots(p);
  // 🎮 la fiche se remplit comme une carte de personnage (le propriétaire, 24 décembre 2026 : « plus gamifié »)
  const aUnNom = p.role === "ange" || p.role === "demon" || Boolean(nom.trim());
  const pct = Math.round(((aUnNom ? 1 : 0) + Math.min(v.caracteres.length, 3) / 3 + (v.voix ? 1 : 0) + (p.fabrication !== "attend-selfie" ? 1 : 0)) * 25);
  return (
    <>
      <Haut titre={patron ? "Ta fiche de personnage" : "Sa fiche de personnage"} etape={patron ? "4 / 6" : undefined} onRetour={onRetour} />
      <div className="corps">
        <div className="barre-fiche" data-fiche-complete={pct}>
          <span className="l">
            <span>Fiche complète</span>
            <span>{pct} %</span>
          </span>
          <i>
            <b style={{ width: `${pct}%` }} />
          </i>
        </div>
        <EnFabrication persos={[p]} />
        {p.fabrication === "rate" && (
          <div className="relance">
            <small>{p.erreur || "Ses vidéos ont raté."}</small>
            {onRefaire && (
              <button type="button" className="fab-relancer" onClick={onRefaire} data-relancer={p.role}>
                ↻ Relancer ses vidéos
              </button>
            )}
          </div>
        )}
        <Fiche
          p={p}
          ton={ton}
          valeur={v}
          onChange={setV}
          avant={
            <div className="carte-perso">
              <Rond p={p} gd />
              {p.role === "ange" || p.role === "demon" ? (
                <div style={{ fontSize: 22, fontWeight: 900 }}>{p.nom}</div>
              ) : (
                <>
                  <label className="sous" htmlFor="prenom-perso">
                    Son nom dans la série
                  </label>
                  <input id="prenom-perso" className={`champ${nom.trim() ? "" : " vide"}`} value={nom} onChange={(x) => setNom(x.target.value)} placeholder={patron ? "Ton prénom" : "Son prénom"} maxLength={40} style={{ textAlign: "center", fontWeight: 800 }} aria-label="Prénom" data-prenom />
                  {!patron && <input className="champ" value={metier} onChange={(x) => setMetier(x.target.value)} placeholder="Son rôle" maxLength={40} style={{ textAlign: "center" }} aria-label="Rôle" />}
                </>
              )}
              {p.fabrication === "pret" && <div className="pret-ok">✓ {patron ? "Ton Mini-moi est prêt" : "Son Mini-moi est prêt"}</div>}
              {p.fabrication === "attend-selfie" && <div className={`sous ${e.classe}`}>{e.mot}</div>}
            </div>
          }
        />
        {p.lien && (
          <>
            <div className="lab">Son lien</div>
            <div className="lien">{`${typeof window !== "undefined" ? window.location.origin : ""}${p.lien}`}</div>
          </>
        )}
        {erreur}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
          {onSelfie && (
            <button type="button" className="puce" onClick={onSelfie}>
              📸 {patron ? "Refaire mon selfie" : "Selfie ici"}
            </button>
          )}
          {onRetirer && (
            <button type="button" className="puce" onClick={onRetirer}>
              Retirer de la série
            </button>
          )}
        </div>
      </div>
      <div className="bas">
        {/* (le propriétaire, 24 décembre 2026 : le bouton doit toujours se voir, et dire ce qui manque) */}
        <button
          type="button"
          className={`btn${nom.trim() ? "" : " manque"}`}
          onClick={() => (nom.trim() ? onOk(v, { nom: nom.trim(), metier: metier.trim() }) : document.querySelector<HTMLInputElement>("[data-prenom]")?.focus())}
          data-valider
        >
          {nom.trim() ? "Valider" : patron ? "Écris ton prénom pour valider" : "Écris son prénom pour valider"}
        </button>
      </div>
    </>
  );
}

// ─── ajouter un personnage ─────────────────────────────────────────────────────────────────────────────────────────────

function Ajouter({ serie, appel, erreur, onRetour, onOk }: { serie: SeriePublique; appel: Commun["appel"]; erreur: React.ReactNode; onRetour: () => void; onOk: (o: { role: Role; nom: string; metier: string; mode: "ici" | "lien" | "invente" }) => void }) {
  const [role, setRole] = useState<Role>("employe");
  const [nom, setNom] = useState("");
  const [metier, setMetier] = useState("");
  const [mode, setMode] = useState<"ici" | "lien" | "invente">("lien");
  const reste = PERSONNAGES_COMPRIS + (serie.offerts ?? 0) - serie.personnages.filter((p) => p.compris).length;
  return (
    <>
      <Haut titre="Ajouter un personnage" onRetour={onRetour} />
      <div className="corps">
        <div className="puces">
          {ROLES_AJOUTABLES.map((r) => (
            <button type="button" key={r} className={`puce${role === r ? " on" : ""}`} onClick={() => setRole(r)}>
              {MODELES[r].emoji} {MODELES[r].libelle}
            </button>
          ))}
        </div>
        <input className="champ" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Son prénom" maxLength={40} aria-label="Son prénom" data-nom />
        <input className="champ" value={metier} onChange={(e) => setMetier(e.target.value)} placeholder={role === "employe" ? "Son poste (Vendeuse, Apprenti…)" : "Son rôle"} maxLength={40} aria-label="Son rôle" />
        <div className="cartes">
          {(
            [
              ["ici", "📸", "Selfie ici", "Sur ton téléphone, devant toi"],
              ["lien", "📲", "Lui envoyer le lien", "Son selfie, son caractère, son accord"],
              ["invente", "🎭", "Personnage inventé", "Pas de vraie personne derrière"],
            ] as const
          ).map(([m, ic, t, d]) => (
            <button type="button" key={m} className={`c${mode === m ? " on" : ""}`} onClick={() => setMode(m)} data-mode={m}>
              <span className="ic">{ic}</span>
              <span>
                <b>{t}</b>
                <small>{d}</small>
              </span>
            </button>
          ))}
        </div>
        {mode === "lien" && <div className="note">{nom.trim() || "La personne"} choisit elle-même ses jauges. Elle peut sortir de la série quand elle veut. C’est gratuit pour elle, sans compte.</div>}
        {reste <= 0 && (
          <div className="note" data-payant>
            Tes {PERSONNAGES_COMPRIS + (serie.offerts ?? 0)} personnages compris sont pris. Un personnage de plus : <b>9,90 € HT</b>, payé une fois, à vie dans ta série.
            <CodePro appel={appel} />
          </div>
        )}
        {erreur}
      </div>
      <div className="bas">
        <button type="button" className="btn" disabled={!nom.trim()} onClick={() => onOk({ role, nom: nom.trim(), metier: metier.trim(), mode })} data-ajouter-ok>
          {reste <= 0 ? "💳 Payer 9,90 € HT et l’ajouter" : mode === "lien" ? "Créer son lien" : mode === "ici" ? "Prendre son selfie" : "Ajouter"}
        </button>
      </div>
    </>
  );
}

function Lien({ p, lien, commerce, onOk }: { p: PersonnagePublic; lien: string; commerce: string; onOk: () => void }) {
  const adresse = `${typeof window !== "undefined" ? window.location.origin : ""}${lien}`;
  const texte = `${p.nom}, tu entres dans la série de ${commerce} ! Fais ton selfie et choisis ton caractère ici : ${adresse}`;
  return (
    <>
      <Haut titre={`Le lien de ${p.nom}`} />
      <div className="corps">
        <p className="sous">Envoie-le à {p.nom}. Son selfie, son caractère, sa voix, son accord : tout se fait sur son téléphone, sans compte.</p>
        <div className="lien" data-lien>
          {adresse}
        </div>
      </div>
      <div className="bas">
        <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(texte)}`} target="_blank" rel="noreferrer">
          Envoyer sur WhatsApp
        </a>
        <button type="button" className="btn gris petit" onClick={() => void navigator.clipboard?.writeText(adresse).catch(() => undefined)}>
          Copier le lien
        </button>
        <button type="button" className="btn gris petit" onClick={onOk}>
          C’est fait
        </button>
      </div>
    </>
  );
}

// ─── 6. l'Ange et le Démon ─────────────────────────────────────────────────────────────────────────────────────────────

function AngeDemon({ serie, appel, setEcran }: Commun) {
  const ad = serie.personnages.filter((p) => p.role === "ange" || p.role === "demon");
  const [v, setV] = useState<Record<string, Reglage>>(() => Object.fromEntries(ad.map((p) => [p.id, { caracteres: p.caracteres, jauges: p.jauges, voix: p.voix }])));
  return (
    <>
      <Haut titre="Ton Ange et ton Démon" etape="5 / 6" onRetour={() => setEcran({ ou: "troupe" })} />
      <div className="corps">
        {ad.map((p) => (
          <div key={p.id} style={{ marginTop: 12 }}>
            <div className="ligne">
              <Rond p={p} />
              <div style={{ flex: 1 }}>
                <b>{p.nom}</b>
                <small>{(v[p.id]?.caracteres ?? p.caracteres).join(" · ")}</small>
              </div>
            </div>
            <Fiche p={p} ton={serie.ton} valeur={v[p.id]} onChange={(x) => setV((o) => ({ ...o, [p.id]: x }))} />
          </div>
        ))}
      </div>
      <div className="bas">
        <button
          type="button"
          className="btn"
          onClick={async () => {
            for (const p of ad) if (!(await appel("fiche", { id: p.id, ...v[p.id] }))) return;
            setEcran({ ou: "fabrique" });
          }}
        >
          Valider
        </button>
      </div>
    </>
  );
}

// ─── 7. la fabrication ─────────────────────────────────────────────────────────────────────────────────────────────────

function Fabrique({ serie, erreur, onRetour, onSuite, onRelancer }: { serie: SeriePublique; erreur: React.ReactNode; onRetour: () => void; onSuite: () => void; onRelancer: (id: string) => Promise<void> }) {
  // 🎬 la troupe arrive sur le plateau (maquette validée par le propriétaire le 24 décembre 2026 : « plus gamifié »)
  const coeur = serie.personnages.filter((p) => p.role === "patron" || p.role === "ange" || p.role === "demon");
  const pret = coeur.every((p) => p.fabrication === "pret");
  const tous = serie.personnages.filter((p) => !p.accord?.retire);
  const surScene = tous.filter((p) => p.fabrication === "pret");
  const etapes = (p: PersonnagePublic) => {
    const image = Boolean(p.image) && p.fabrication !== "a-fabriquer" && p.fabrication !== "attend-selfie";
    const faits = image ? Math.min(2, p.rushesFaits ?? 0) : 0;
    const rate = p.fabrication === "rate";
    const enCours = p.fabrication === "a-fabriquer" || p.fabrication === "en-cours";
    return [
      { nom: "Image", etat: image ? "ok" : enCours && p.fabrication === "a-fabriquer" ? "cours" : "attend" },
      { nom: "Vidéo 1", etat: faits >= 1 ? "ok" : rate ? "rate" : image && enCours ? "cours" : "attend" },
      { nom: "Vidéo 2", etat: faits >= 2 ? "ok" : rate && faits >= 1 ? "rate" : image && enCours ? "cours" : "attend" },
    ] as const;
  };
  const total = tous.length * 3;
  const faites = tous.reduce((n, p) => n + etapes(p).filter((x) => x.etat === "ok").length, 0);
  const restants = tous.filter((p) => p.fabrication === "a-fabriquer" || p.fabrication === "en-cours").length;
  const phrase = (p: PersonnagePublic) => {
    if (p.fabrication === "pret") return "Sur scène, prêt à jouer";
    if (p.fabrication === "rate") return "Ses vidéos ont raté";
    if (p.fabrication === "attend-selfie") return p.lien ? "Attend son selfie (lien envoyé)" : "Attend son selfie";
    if (p.fabrication === "a-fabriquer") return "On sculpte son Mini-moi…";
    return `On tourne sa vidéo ${Math.min(2, (p.rushesFaits ?? 0) + 1)} sur 2…`;
  };
  return (
    <>
      <Haut titre="Ta troupe s’installe" etape="6 / 6" onRetour={onRetour} />
      <div className="corps">
        <Scene serie={serie} enAttente={(p) => (p.fabrication === "rate" ? "à relancer" : p.image && p.fabrication === "en-cours" ? `vidéo ${Math.min(2, (p.rushesFaits ?? 0) + 1)} sur 2…` : "arrive…")} />
        <div className="sous" style={{ textAlign: "center", marginTop: 8 }}>
          {surScene.length} sur {tous.length} assis{restants > 0 ? ` · ≈ ${Math.max(2, restants * 2)} min` : ""}
        </div>
        <div className="barre-fiche" style={{ marginTop: 14 }}>
          <i>
            <b style={{ width: `${total ? Math.round((faites / total) * 100) : 0}%` }} />
          </i>
          <span className="sous" style={{ marginTop: 6, display: "block" }}>
            {faites} étapes sur {total} · chaque personnage : son image, puis 2 petites vidéos
          </span>
        </div>
        {tous.map((p) => (
          <div className={`fab-carte ${p.fabrication}`} key={p.id} data-fab={p.role}>
            <div className="fab-haut">
              <Rond p={p} />
              <span className="fab-nom">
                <b>{p.nom || MODELES[p.role].libelle}</b>
                <small className="fab-phrase">{phrase(p)}</small>
              </span>
              {(p.fabrication === "a-fabriquer" || p.fabrication === "en-cours") && <i className="charge" />}
            </div>
            <div className="fab-etapes">
              {etapes(p).map((x) => (
                <span key={x.nom} className={`fab-etape ${x.etat}`}>
                  {x.etat === "ok" ? "✓ " : x.etat === "rate" ? "✕ " : ""}
                  {x.nom}
                  {x.etat === "cours" ? "…" : ""}
                </span>
              ))}
            </div>
            {p.fabrication === "rate" && (
              <div className="relance">
                <small>
                  {p.erreur || "Ses vidéos ont raté."}{" "}
                  {!refuseParGoogle(p.erreur) ? "Son image est gardée : seules ses vidéos repartent." : p.reel ? "Relancer lui fait refaire son selfie." : "Relancer lui dessine une nouvelle tête."}
                </small>
                <button type="button" className="fab-relancer" onClick={() => void onRelancer(p.id)} data-relancer={p.role}>
                  ↻ Relancer
                </button>
              </div>
            )}
          </div>
        ))}
        <div className="sous" style={{ textAlign: "center", marginTop: 12 }}>
          Tu peux fermer l’appli : tout reprend quand tu rouvres « Ma série ».
        </div>
        {erreur}
      </div>
      <div className="bas">
        {pret ? (
          // (🎭 le propriétaire, 24 décembre 2026 : l'écran « Ta troupe est prête » qui suivait est retiré, le plateau fait
          // déjà la révélation : on entre directement dans la série)
          <button type="button" className="btn" onClick={onSuite} data-voir-troupe data-entrer>
            Lever de rideau : entrer dans ma série
          </button>
        ) : (
          <button type="button" className="btn manque" disabled data-voir-troupe>
            {(() => {
              const n = coeur.filter((p) => p.fabrication !== "pret").length;
              return `Encore ${n} personnage${n > 1 ? "s" : ""} avant le lever de rideau`;
            })()}
          </button>
        )}
      </div>
    </>
  );
}

/**
 * ☁️ La troupe sur les nuages (maquette validée par le propriétaire le 24 décembre 2026 : « parfait ») : le ciel en vidéo
 * de l'espace des particuliers (`public/mini/decors/ange.mp4`, rien à payer), chacun assis sur son petit nuage qui flotte.
 * Devant, en grand : l'Ange, le patron, le Démon ; derrière : les autres (4 au plus, assez de place pour en ajouter) ; un
 * nuage « ＋ Ajouter » qui dit avant si la place est comprise ou à 9,90 € HT. Qui n'est pas prêt garde sa place en pointillés.
 */
const DEVANT = [
  { x: 19, y: 66, h: 140 },
  { x: 47, y: 73, h: 185 },
  { x: 76, y: 66, h: 140 },
] as const;
/** Compte : le patron seul, au milieu. */
const SEUL = { x: 50, y: 74, h: 185 };
const DERRIERE = [
  { x: 14, y: 38, h: 96 },
  { x: 38, y: 35, h: 96 },
  { x: 62, y: 37, h: 96 },
  { x: 86, y: 39, h: 96 },
] as const;
type Vise = "menu" | "heures" | "express" | "semaine" | "annonce" | "avis" | "perso";

/** Ce que dit un Mini-moi dans le ciel : son rôle (ou le nuage « ＋ Ajouter ») et sa phrase. */
type Parole = { qui: Role | "ajout"; texte: string };

type ProprietesScene = {
  serie: SeriePublique;
  onAjouter?: () => void;
  enAttente?: (p: PersonnagePublic) => string;
  /** La hauteur du ciel sur téléphone, selon l'onglet (sur ordinateur, il prend toute la moitié gauche). */
  taille?: "creer" | "troupe" | "compte";
  /** Compte : le patron, seul sur son nuage. */
  seulPatron?: boolean;
  /** Ma troupe : le Mini-moi dont la fiche est ouverte brille, et on touche un Mini-moi pour ouvrir la sienne. */
  choisi?: string | null;
  onQui?: (id: string) => void;
  parole?: Parole | null;
};

const PAROLES_CREER: Record<Vise | "rien", Parole> = {
  rien: { qui: "demon", texte: "Une photo, et on s’occupe du reste." },
  menu: { qui: "patron", texte: "Je le cache sous une cloche !" },
  heures: { qui: "patron", texte: "J’ai de la place !" },
  express: { qui: "patron", texte: "Une place à remplir ? Dis-moi, je l’annonce !" },
  semaine: { qui: "demon", texte: "Une photo, et on en fait 4 épisodes !" },
  annonce: { qui: "ange", texte: "Je l’annonce à tout le monde !" },
  avis: { qui: "patron", texte: "Vos clients s’assoient avec nous." },
  perso: { qui: "ajout", texte: "Une place t’attend ici." },
};

/** Le ciel de chaque onglet (le même à gauche sur ordinateur et en haut sur téléphone). */
function sceneDe(
  onglet: Onglet,
  serie: SeriePublique,
  o: { vise: Vise | null; choisi: string | null; setChoisi: (id: string) => void; onAjouter: () => void },
): Omit<ProprietesScene, "serie"> {
  if (onglet === "creer") return { taille: "creer", onAjouter: o.onAjouter, parole: PAROLES_CREER[o.vise ?? "rien"] };
  if (onglet === "troupe") return { taille: "troupe", onAjouter: o.onAjouter, choisi: o.choisi ?? patronDe(serie)?.id, onQui: o.setChoisi };
  if (onglet === "troc") return { taille: "compte", seulPatron: true, parole: { qui: "patron", texte: "On troque ?" } };
  if (onglet === "compte") return { taille: "compte", seulPatron: true, parole: { qui: "patron", texte: "Tout est en ordre." } };
  return { onAjouter: o.onAjouter };
}

const patronDe = (serie: SeriePublique) => serie.personnages.find((p) => p.role === "patron");

function Scene({ serie, onAjouter, enAttente, taille, seulPatron, choisi, onQui, parole }: ProprietesScene) {
  const tous = serie.personnages.filter((p) => !p.accord?.retire);
  const coeur = ["ange", "patron", "demon"].map((r) => tous.find((p) => p.role === r)).filter((p): p is PersonnagePublic => Boolean(p) && (!seulPatron || p?.role === "patron"));
  const autres = seulPatron ? [] : tous.filter((p) => !coeur.includes(p)).slice(0, DERRIERE.length);
  const reste = comprisRestants(serie);
  const attente = (p: PersonnagePublic) =>
    enAttente?.(p) ?? (p.fabrication === "rate" ? (refuseParGoogle(p.erreur) ? "nouvelle tête à faire" : "à relancer") : p.fabrication === "attend-selfie" ? "attend son selfie" : "arrive…");
  const bulle = (o: { x: number }) => (
    <span className={`dit${o.x < 30 ? " g" : o.x > 70 ? " d" : ""}`} data-parole>
      {parole?.texte}
    </span>
  );
  const nuage = (p: PersonnagePublic | null, o: { x: number; y: number; h: number }, i: number) => {
    const parle = parole && (p ? parole.qui === p.role : parole.qui === "ajout");
    const libelle = p ? p.nom || MODELES[p.role].libelle : reste > 0 ? "compris" : "9,90 € HT";
    const touchable = p && onQui;
    return (
      <div
        key={p?.id ?? "ajout"}
        className={`nuage-place${p?.role === "patron" ? " patron" : ""}${p && choisi === p.id ? " choisi" : ""}${parle ? " parle" : ""}${touchable ? " touchable" : ""}`}
        style={{ left: `${o.x}%`, top: `${o.y}%`, ["--h" as string]: `${o.h}px`, animationDuration: `${2.8 + (i % 4) * 0.35}s` }}
        onClick={touchable ? () => onQui(p.id) : undefined}
        data-nuage-de={p?.id}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="nuage" src={NUAGE} alt="" />
        {p ? (
          p.fabrication === "pret" && p.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="qui" src={p.image} alt="" />
          ) : (
            <span className="vide">{attente(p)}</span>
          )
        ) : (
          <button type="button" className="vide ajout" onClick={onAjouter} data-ajouter-nuage>
            <b>＋</b>
            Ajouter
          </button>
        )}
        <span className="nom" data-libelle={libelle}>
          {libelle}
        </span>
        {parle && bulle(o)}
      </div>
    );
  };
  const devant = seulPatron ? [SEUL] : DEVANT;
  return (
    <div className={`ciel${taille ? ` t-${taille}` : ""}`} data-scene>
      <video src="/mini/decors/ange.mp4" poster="/mini/decors/ange.jpg" autoPlay muted loop playsInline aria-hidden="true" />
      {taille && (
        <div className="titre-ciel">
          <small>Saison 1</small>
          <b>{serie.commerce.nom}</b>
        </div>
      )}
      {autres.map((p, i) => nuage(p, DERRIERE[i], i + 3))}
      {coeur.map((p, i) => nuage(p, devant[i], i))}
      {/* (par-dessus les autres : il doit rester touchable) */}
      {onAjouter && !seulPatron && autres.length < DERRIERE.length && nuage(null, DERRIERE[autres.length], 7)}
    </div>
  );
}

// ─── l'appli ───────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Le jour de la semaine à Paris, comme dans `JOURS` (« Lundi »…). */
const aujourdhui = () => {
  const j = new Intl.DateTimeFormat("fr-FR", { weekday: "long", timeZone: "Europe/Paris" }).format(new Date());
  return j.charAt(0).toUpperCase() + j.slice(1);
};

function OngletSerie({ serie, appel, onCreer, onAnnonces, onAvis, onMenu, onAjouter }: { onMenu: () => void; serie: SeriePublique; appel: Commun["appel"]; onCreer: (n?: number) => void; onAnnonces: () => void; onAvis: () => void; onAjouter: () => void }) {
  const [sem, setSem] = useState<SemainePublique | null | undefined>(undefined);
  const [epinglees, setEpinglees] = useState<AnnoncePublique[]>([]);
  const lu = useRef(false);
  useEffect(() => {
    if (lu.current) return;
    lu.current = true;
    void appel("semaine").then((j) => setSem(((j as { semaine?: SemainePublique | null } | null)?.semaine ?? null) as SemainePublique | null));
    void appel("annonces").then((j) => setEpinglees(((j as { annonces?: AnnoncePublique[] } | null)?.annonces ?? []).filter((a) => a.epinglee && a.video)));
  }, [appel]);
  const eps = sem?.episodes ?? [];
  const duJour = JOURS.includes(aujourdhui() as (typeof JOURS)[number]) ? eps.find((e) => e.jour === aujourdhui()) : undefined;
  const tousPrets = eps.length > 0 && eps.every((e) => e.etat === "valide");
  const tous = serie.personnages.filter((p) => !p.accord?.retire);
  const COURT: Record<string, string> = { Lundi: "Lun.", Mercredi: "Mer.", Vendredi: "Ven.", Dimanche: "Dim." };
  // (une seule action en grand : la photo de la semaine, puis l'épisode du jour)
  const action = !eps.length
    ? { sur: `Épisode 1 · ${JOURS[0]}`, titre: "Il ne manque que ta photo de la semaine", texte: `Une photo au choix : ${photoDuMetier(serie.commerce.metier)}, ou ce qui s’est passé aujourd’hui. Ta troupe en fait 4 épisodes.`, bouton: "📸 Prendre ma photo", n: 0, attr: { "data-ma-semaine": "" } }
    : duJour && !duJour.partage
      ? {
          sur: `Aujourd’hui · ${duJour.jour} · Épisode ${duJour.n}`,
          titre: duJour.etat === "valide" ? `« ${duJour.titre} » est prêt` : `« ${duJour.titre} » est à monter`,
          texte: duJour.etat === "valide" ? "Regarde-le, puis envoie-le à tes clients et sur tes réseaux." : "Monte-le en quelques secondes, puis publie-le.",
          bouton: duJour.etat === "valide" ? `▶ Voir et publier l’épisode ${duJour.n}` : `🎬 Monter l’épisode ${duJour.n}`,
          n: duJour.n,
          attr: { "data-du-jour": "" },
        }
      : {
          sur: "Cette semaine",
          titre: sem?.titre || "Ta semaine",
          texte: tousPrets ? "Tes 4 épisodes sont prêts. Partage-les quand tu veux. Prochaine photo : lundi." : "Monte tes épisodes, un par un.",
          bouton: tousPrets ? "▶ Voir mes épisodes" : "🎬 Monter mes épisodes",
          n: 0,
          attr: { "data-ma-semaine": "" },
        };
  return (
    <>
      <div className="haut-serie">
        <div>
          <small>Saison 1</small>
          <h1>{serie.commerce.nom}</h1>
        </div>
        <span className="pastille-or">
          {tous.length} personnage{tous.length > 1 ? "s" : ""} · {PERSONNAGES_COMPRIS + (serie.offerts ?? 0)} compris
        </span>
      </div>
      <div className="corps">
        <BandeauAbonnement serie={serie} appel={appel} />
        <Scene serie={serie} onAjouter={onAjouter} />
        <DemandesRecues appel={appel as unknown as Parameters<typeof DemandesRecues>[0]["appel"]} />
        <div className="action-du-jour">
          <small>{action.sur}</small>
          <b>{action.titre}</b>
          <p>{action.texte}</p>
          <button type="button" className="btn" onClick={() => onCreer(action.n)} {...action.attr}>
            {action.bouton}
          </button>
        </div>
        <div className="lab">Ta semaine</div>
        <div className="frise" data-vignettes>
          {JOURS.map((jour, i) => {
            const e = eps.find((x) => x.jour === jour) ?? eps[i];
            const etat = !e ? (i === 0 ? "ta photo" : "à venir") : e.partage ? "✓ Partagé" : e.etat === "valide" ? "Prêt" : "À monter";
            const ici = e ? e.n === duJour?.n : i === 0;
            return (
              <button type="button" key={jour} className={`case${ici ? " ici" : ""}${e?.partage ? " ok" : ""}`} onClick={() => onCreer(e?.n ?? 0)} {...(e ? { "data-vignette": e.n } : {})}>
                <b>{e?.n ?? i + 1}</b>
                <span>{COURT[jour] ?? jour}</span>
                <small>{etat}</small>
              </button>
            );
          })}
        </div>
        {epinglees.map((a) => (
          <div key={a.id} className="ligne" style={{ display: "block", marginTop: 10 }} data-epinglee={a.id}>
            <button type="button" onClick={onAnnonces} style={{ background: "none", border: "none", color: "var(--txt)", padding: 0, textAlign: "left", cursor: "pointer", width: "100%" }}>
              <b>📌 {a.texte.length > 60 ? `${a.texte.slice(0, 59)}…` : a.texte}</b>
              <small>{a.express ? "Ton annonce express, épinglée jusqu’à minuit" : `Ton annonce, épinglée jusqu’au ${new Date(a.epingleeJusqua ?? a.creee).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}`}</small>
            </button>
            <div style={{ marginTop: 8 }}>
              <Partager e={{ n: 0, id: a.id, titre: a.texte.length > 48 ? `${a.texte.slice(0, 47)}…` : a.texte, video: a.video }} commerce={serie.commerce.nom} appel={appel as unknown as Parameters<typeof Partager>[0]["appel"]} petit />
            </div>
          </div>
        ))}
        <div className="tuiles">
          {onYMange(serie.commerce.metier) ? (
            <button type="button" onClick={onMenu} data-carte-menu>
              <span>🍽️</span>
              <b>Mon menu du jour</b>
              <small>Ton plat en story, en un instant</small>
            </button>
          ) : surRendezVous(serie.commerce.metier) ? (
            <button type="button" onClick={onMenu} data-carte-heures>
              <span>⏰</span>
              <b>Mes heures libres</b>
              <small>Tes clients choisissent la leur</small>
            </button>
          ) : null}
          <button type="button" onClick={onAvis} data-carte-avis>
            <span>⭐</span>
            <b>Mes avis</b>
            <small>Tes clients s’assoient avec ta troupe</small>
          </button>
          <button type="button" onClick={onAnnonces} data-carte-annonces>
            <span>📣</span>
            <b>Mes annonces</b>
            <small>Une promo dite par ta troupe</small>
          </button>
        </div>
      </div>
    </>
  );
}

/** ＋ Créer (24 décembre 2026, maquette validée) : le ciel en haut, quatre grandes cartes ; le Mini-moi qui s'en occupe
 * en parle quand on en vise une. */
function OngletCreer({
  serie,
  vise,
  setVise,
  onSemaine,
  onMenu,
  onAnnonce,
  onExpress,
  onAvis,
  onPerso,
}: {
  serie: SeriePublique;
  vise: Vise | null;
  setVise: (v: Vise) => void;
  onSemaine: () => void;
  onMenu: (quoi?: "metier" | "menu") => void;
  onAnnonce: () => void;
  onExpress: () => void;
  onAvis: () => void;
  onPerso: () => void;
}) {
  const reste = comprisRestants(serie);
  const restantsAvis = serie.avis?.restants;
  const cartes: { v: Vise; ic: string; titre: string; texte: string; tag: string; ouvre: () => void; attr: string }[] = [
    { v: "express", ic: "⚡", titre: "L’annonce express", texte: "Une phrase, ton Mini-moi la dit, c’est prêt à partager.", tag: "3 gestes · illimitée", ouvre: onExpress, attr: "data-creer-express" },
    ...(onYMange(serie.commerce.metier) || serie.menuAussi ? [{ v: "menu" as const, ic: "🍽️", titre: "Mon menu du jour", texte: "Ton plat en photo, et tu as trois belles stories à partager.", tag: "9 secondes · illimité", ouvre: () => onMenu(serie.menuAussi && "menu"), attr: "data-creer-menu" }] : []),
    ...(surRendezVous(serie.commerce.metier) ? [{ v: "heures" as const, ic: "⏰", titre: "Mes heures libres", texte: "Dans la messagerie de tes clients. Une heure prise, c’est une seule personne.", tag: "2 par jour", ouvre: () => onMenu(), attr: "data-creer-heures" }] : []),
    { v: "semaine", ic: "📸", titre: "L’épisode de la semaine", texte: "Une photo, et ta troupe en fait 4 épisodes.", tag: JOURS.join(" · "), ouvre: onSemaine, attr: "data-creer-semaine" },
    { v: "annonce", ic: "📣", titre: "Une annonce complète", texte: "Plusieurs Mini-moi, dans la scène, animée : tes Mini-moi le disent.", tag: "Au bord : illimité", ouvre: onAnnonce, attr: "data-creer-annonce" },
    {
      v: "avis",
      ic: "⭐",
      titre: "Inviter à laisser un avis",
      texte: "Tes clients s’assoient avec ta troupe et donnent leur avis.",
      tag: typeof restantsAvis === "number" ? `${restantsAvis} place${restantsAvis > 1 ? "s" : ""} pour tes clients` : "Pack de 30 clients · 9,90 € HT",
      ouvre: onAvis,
      attr: "data-creer-avis",
    },
    { v: "perso", ic: "＋", titre: "Un nouveau personnage", texte: "Employé, client du mois, fournisseur…", tag: reste > 0 ? `${reste} compris, puis 9,90 € HT` : "9,90 € HT, une fois", ouvre: onPerso, attr: "data-creer-perso" },
  ];
  return (
    <div className="onglet-ciel" data-feuille-creer>
      <Scene serie={serie} {...sceneDe("creer", serie, { vise, choisi: null, setChoisi: () => {}, onAjouter: onPerso })} />
      <div className="corps">
        <h2 className="titre-onglet">Qu’est-ce qu’on tourne ?</h2>
        <div className="choix-creer">
          {cartes.map((c, i) => (
            <button
              type="button"
              key={c.v}
              className={`carte-creer${i === 0 ? " grande" : ""}${vise === c.v ? " vise" : ""}`}
              onClick={c.ouvre}
              onMouseEnter={() => setVise(c.v)}
              onFocus={() => setVise(c.v)}
              {...{ [c.attr]: "" }}
            >
              <span className="ic">{c.ic}</span>
              <b>{c.titre}</b>
              <small>
                {c.texte} <em>{c.tag}</em>
              </small>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Ma troupe (24 décembre 2026, maquette validée) : le ciel en haut, les Mini-moi en rangée ; on en touche un (sur son
 * nuage ou dans la rangée) pour ouvrir sa fiche en dessous. */
function OngletTroupe({ serie, setEcran, choisi, setChoisi }: Commun & { choisi: string | null; setChoisi: (id: string) => void }) {
  const tous = serie.personnages;
  const p = tous.find((x) => x.id === choisi) ?? patronDe(serie) ?? tous[0];
  const ouvrir = (x: PersonnagePublic) => setEcran(x.reel && x.fabrication === "attend-selfie" && !x.lien ? { ou: "selfie", id: x.id } : { ou: "fiche", id: x.id });
  const e = p ? etatEnMots(p) : null;
  const voix = p && VOIX.some((v) => v.cle === p.voix) ? p.voix : null;
  return (
    <div className="onglet-ciel">
      <Scene serie={serie} {...sceneDe("troupe", serie, { vise: null, choisi: p?.id ?? null, setChoisi, onAjouter: () => setEcran({ ou: "ajouter" }) })} />
      <div className="corps">
        <div className="titre-ligne">
          <h2 className="titre-onglet">Ma troupe</h2>
          <span className="pastille-or">
            {tous.filter((x) => x.compris).length} / {PERSONNAGES_COMPRIS + (serie.offerts ?? 0)} compris
          </span>
        </div>
        <div className="ronds-troupe" role="group" aria-label="Choisir un Mini-moi">
          {tous.map((x) => {
            const ex = etatEnMots(x);
            return (
              <button type="button" className="perso" key={x.id} aria-pressed={x.id === p?.id} onClick={() => setChoisi(x.id)}>
                <Rond p={x} />
                <b>{x.nom || MODELES[x.role].libelle}</b>
                {ex.mot !== "✓" && <small className={ex.classe}>{ex.charge ? <i className="charge" /> : ex.mot}</small>}
              </button>
            );
          })}
          <button type="button" className="perso ajout" onClick={() => setEcran({ ou: "ajouter" })}>
            <span className="plus-rond">＋</span>
            <b>Ajouter</b>
          </button>
        </div>
        {p && (
          <div className="verre fiche-troupe" data-fiche-troupe={p.id}>
            <div className="fiche-tete">
              <Rond p={p} gd />
              <div>
                <b>{p.nom || MODELES[p.role].libelle}</b>
                <small>{p.role === "patron" ? "Le patron" : p.metier || MODELES[p.role].libelle}</small>
                {e && e.mot !== "✓" && <small className={e.classe}>{e.charge ? "en fabrication…" : e.mot}</small>}
              </div>
            </div>
            {p.caracteres.length > 0 && (
              <div className="badges">
                {p.caracteres.map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </div>
            )}
            {JAUGES_VISIBLES.map((k) => {
              const n = p.jauges[k] ?? 0;
              return (
                <div className="jauge-ligne" key={k}>
                  <span>{NOMS_JAUGES[k]}</span>
                  <span className="seg">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <i key={i} className={i <= n ? "on" : ""} />
                    ))}
                  </span>
                  <em>{n}/5</em>
                </div>
              );
            })}
            <div className="voix-ligne">
              <span>
                🎙️ <b>{nomDeVoix(p.voix)}</b>
              </span>
              {voix && (
                <button type="button" className="btn gris petit" onClick={() => void new Audio(`/serie-pro/voix/${voix}.mp3`).play().catch(() => {})}>
                  ▶ Écouter
                </button>
              )}
            </div>
            <div className="boutons">
              <button type="button" className="btn" onClick={() => ouvrir(p)} data-modifier-fiche>
                Modifier sa fiche
              </button>
              {p.reel && (
                <button type="button" className="btn gris" onClick={() => setEcran({ ou: "selfie", id: p.id })}>
                  📸 {p.role === "patron" ? "Refaire mon selfie" : "Refaire son selfie"}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Compte({ serie, appel, token, slug }: Commun & { token: string; slug: string }) {
  const [copie, setCopie] = useState(false);
  const [copieParrain, setCopieParrain] = useState(false);
  const lienParrain = `https://${HOTE_PRO}/?p=${encodeURIComponent(slug)}`;
  const [ton, setTon] = useState<Ton>(serie.ton);
  const [quotas, setQuotas] = useState<{ scene: number; animee: number } | null>(null);
  const lu = useRef(false);
  useEffect(() => {
    if (lu.current || !serie.lancee) return;
    lu.current = true;
    void appel("annonces").then((j) => setQuotas(((j as { quotas?: { scene: number; animee: number } } | null)?.quotas ?? null) as { scene: number; animee: number } | null));
  }, [appel, serie.lancee]);
  const pc = Math.round((serie.credit ?? 0) * 100);
  return (
    <div className="onglet-ciel compte-ciel">
      <Scene serie={serie} {...sceneDe("compte", serie, { vise: null, choisi: null, setChoisi: () => {}, onAjouter: () => {} })} />
      <div className="corps">
        <h2 className="titre-onglet">Compte</h2>
        <div className="ligne">
          <span style={{ fontSize: 28 }}>🏪</span>
          <div>
            <b>{serie.commerce.nom}</b>
            <small>{serie.commerce.metier}</small>
          </div>
        </div>
        <LigneAbonnement serie={serie} appel={appel} />
        <CodePro appel={appel} />
        <div className="lab">🔑 Ton lien privé</div>
        <div className="ligne" style={{ display: "block" }} data-lien-prive>
          <b style={{ wordBreak: "break-all" }}>{HOTE_PRO}/{token}</b>
          <small style={{ display: "block", marginTop: 4 }}>Il rouvre ta série sur n’importe quel téléphone. Garde-le pour toi.</small>
          <button
            type="button"
            className="btn gris petit"
            onClick={() => {
              void navigator.clipboard?.writeText(`https://${HOTE_PRO}/${token}`).then(() => setCopie(true), () => {});
            }}
          >
            {copie ? "✓ Copié" : "Copier le lien"}
          </button>
        </div>
        <EmailDuLien appel={appel} />
        <div className="lab">Le ton de ta série</div>
        <div className="puces">
          {TONS.map((t) => (
            <button
              type="button"
              key={t.cle}
              className={`puce${ton === t.cle ? " on" : ""}`}
              onClick={async () => {
                setTon(t.cle);
                await appel("reglages", { ton: t.cle });
              }}
            >
              {t.emoji} {t.nom}
            </button>
          ))}
        </div>
        <div className="lab">Ce mois-ci</div>
        <div className="ligne" style={{ display: "block" }} data-credit={pc}>
          <b>Ton crédit d’IA : {pc} % utilisé</b>
          <div style={{ height: 8, borderRadius: 4, background: "#2a2150", marginTop: 8, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${pc}%`, background: pc >= 100 ? "var(--rose)" : pc >= 80 ? "var(--or)" : "var(--vert)" }} />
          </div>
          <small style={{ display: "block", marginTop: 6 }}>
            {pc >= 100 ? "Épuisé : les scènes animées reviennent le 1er. Les épisodes montés, les annonces au bord et les voix restent libres." : "Il sert aux scènes animées (le spectacle, ses 2 Refaire gratuits, les annonces dans la scène). Le reste est illimité."}
          </small>
          {quotas && (
            <small style={{ display: "block", marginTop: 4 }} data-quotas>
              Annonces dans la scène : {quotas.scene} restantes · animée : {quotas.animee} restante
            </small>
          )}
        </div>
        <LigneCredits serie={serie} appel={appel} />
        <div className="lab">🤝 Fais venir un pro</div>
        <div className="ligne" style={{ display: "block" }} data-parrainage>
          <b>3 Mini-moi offerts pour chaque pro qui vient par ton lien</b>
          <small style={{ display: "block", marginTop: 4 }}>
            Quand il lance sa série, 3 personnages de plus entrent gratuitement dans la tienne.
            {(serie.filleuls ?? []).length ? ` Déjà ${(serie.filleuls ?? []).length} pro${(serie.filleuls ?? []).length > 1 ? "s" : ""} venu${(serie.filleuls ?? []).length > 1 ? "s" : ""} · ${serie.offerts ?? 0} Mini-moi offerts.` : ""}
          </small>
          <div className="puces" style={{ marginTop: 8 }}>
            <a className="puce" href={`https://wa.me/?text=${encodeURIComponent(`Ma boîte est devenue une série avec ClikMe Pro. Essaie : ${lienParrain}`)}`} target="_blank" rel="noreferrer" data-parrain-whatsapp>
              💬 WhatsApp
            </a>
            <button type="button" className="puce" onClick={() => void navigator.clipboard?.writeText(lienParrain).then(() => setCopieParrain(true), () => {})} data-parrain-copier>
              {copieParrain ? "✓ Copié" : "🔗 Copier mon lien"}
            </button>
          </div>
        </div>
        <div className="lab">🔔 Rappel pour publier</div>
        <p className="sous" style={{ marginTop: 0 }}>
          Lundi, mercredi, vendredi et dimanche, ton téléphone te prévient que l’épisode du jour est prêt.
        </p>
        <div className="puces" data-rappel>
          {[null, 9, 12, 18, 20].map((h) => (
            <button
              type="button"
              key={String(h)}
              className={`puce${(serie.rappel?.heure ?? null) === h ? " on" : ""}`}
              onClick={() => void appel("reglages", { rappel: h })}
              data-rappel-heure={h ?? "non"}
            >
              {h === null ? "Éteint" : `${h} h`}
            </button>
          ))}
        </div>
        {serie.rappel && (
          <button
            type="button"
            className="btn gris petit"
            style={{ marginTop: 10 }}
            onClick={() => {
              const f = fichierRappels(serie.commerce.nom, serie.rappel!.heure, window.location.href);
              const url = URL.createObjectURL(f);
              const a = document.createElement("a");
              a.href = url;
              a.download = f.name;
              document.body.appendChild(a);
              a.click();
              a.remove();
              window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
            }}
            data-agenda
          >
            📅 Ajouter le rappel à mon agenda
          </button>
        )}
        <div className="lab">Ton abonnement</div>
        <div className="ligne">
          <span style={{ fontSize: 28 }}>🎬</span>
          <div>
            <b>{PERSONNAGES_COMPRIS} personnages compris</b>
            <small>Un de plus : 9,90 € HT une fois. Les employés entrent par un simple lien, gratuit.</small>
          </div>
        </div>
      </div>
    </div>
  );
}

/** 🔑 (24 décembre 2026) L'adresse où renvoyer son lien privé s'il le perd : la seule où il peut partir. */
function EmailDuLien({ appel }: { appel: Commun["appel"] }) {
  const [email, setEmail] = useState<string | null>(null);
  const [saisie, setSaisie] = useState("");
  const [change, setChange] = useState(false);
  const lu = useRef(false);
  useEffect(() => {
    if (lu.current) return;
    lu.current = true;
    void appel("email").then((j) => {
      const e = String((j as { email?: string } | null)?.email ?? "");
      setEmail(e);
      setSaisie(e);
    });
  }, [appel]);
  if (email === null) return null;
  const garder = async () => {
    const j = (await appel("email", { email: saisie.trim() })) as { email?: string } | null;
    if (!j) return;
    setEmail(String(j.email ?? ""));
    setChange(false);
  };
  return (
    <div className="ligne" style={{ display: "block" }} data-email-lien>
      {email && !change ? (
        <>
          <b>✉️ Lien perdu ? Il part à {email}</b>
          <small style={{ display: "block", marginTop: 4 }}>Sur pro.clikme.fr, « J’ai déjà ma série » puis « M’envoyer mon lien ».</small>
          <button type="button" className="btn gris petit" onClick={() => setChange(true)}>
            Changer d’adresse
          </button>
        </>
      ) : (
        <>
          <b>✉️ Ton e-mail, pour retrouver ce lien</b>
          <small style={{ display: "block", marginTop: 4 }}>Si tu le perds, on te le renvoie ici, et seulement ici.</small>
          <input className="champ" type="email" inputMode="email" autoComplete="email" value={saisie} onChange={(e) => setSaisie(e.target.value)} placeholder="ton@adresse.fr" style={{ marginTop: 8 }} data-email-saisie />
          <button type="button" className="btn petit" disabled={!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(saisie.trim())} onClick={() => void garder()} data-email-garder>
            Enregistrer
          </button>
        </>
      )}
    </div>
  );
}

function Barre({ onglet, onOnglet }: { onglet: Onglet; onOnglet: (o: Onglet) => void }) {
  return (
    <nav className="barre">
      <button type="button" className={onglet === "serie" ? "on" : ""} onClick={() => onOnglet("serie")} data-onglet-serie>
        <span>🎬</span>Ma série
      </button>
      <button type="button" className={`plus${onglet === "creer" ? " on" : ""}`} onClick={() => onOnglet("creer")} data-creer>
        <span>＋</span>Créer
      </button>
      <button type="button" className={onglet === "troc" ? "on" : ""} onClick={() => onOnglet("troc")} data-onglet-troc>
        <span>🔁</span>Troc
      </button>
      <button type="button" className={onglet === "troupe" ? "on" : ""} onClick={() => onOnglet("troupe")} data-onglet-troupe>
        <span>🎭</span>Ma troupe
      </button>
      <button type="button" className={onglet === "compte" ? "on" : ""} onClick={() => onOnglet("compte")} data-onglet-compte>
        <span>⚙️</span>Compte
      </button>
    </nav>
  );
}
