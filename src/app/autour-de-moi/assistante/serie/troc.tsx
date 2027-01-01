"use client";

/**
 * 🔁 CLIKME PRO — « TROC » (maquette validée par le propriétaire le 1er janvier 2027, https://claude.ai/artifact/9fEyh4LfRXJeLxAgztaVot,
 * cahier `docs/univers/troc.md`) : il propose ce qu'il fait, il glisse les offres de ses voisins, il en prend une sans sortir
 * d'argent et rend la même valeur avec son offre, à qui la veut. Les comptes, les codes, les factures et la route sont ceux de
 * l'échange d'octobre 2026 (`/api/site-internet/pro/echanges`) ; ici, une seule offre, toujours en échange, et les Mini-moi.
 */
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { CLE_ACCES_COMPTOIR, JOURS_VALIDITE, MOTIFS_SIGNALEMENT, PAR_MOIS, PAR_PERSONNE, chezNom, signalable, type BonReel, type EtatEchanges, type OffreReelle } from "@/lib/echanges/echanges";
import { motDuVoisin, pileDuTroc, propositionDuMetier } from "@/lib/echanges/troc";
import { reduirePhoto, useQr } from "../echanges-communs";
import { debloquerSon, jouer, vibrer } from "../echanges-magie";
import { messageInvitation } from "../echanges-ville";

const Factures = dynamic(() => import("./troc-factures"), { ssr: false });
const ROUTE = "/api/site-internet/pro/echanges";

type Reponse = { ok?: boolean; message?: string; error?: string; code?: string; etat?: EtatEchanges; moi?: string; minis?: Record<string, string> };
type Vue = "voisins" | "trocs" | "offre";

export function OngletTroc({ slug, token, nom, metier, miniMoi }: { slug: string; token: string; nom: string; metier: string; miniMoi: string }) {
  const [etat, setEtat] = useState<EtatEchanges | null>(null);
  const [panne, setPanne] = useState("");
  const [mot, setMot] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [vue, setVue] = useState<Vue>("voisins");
  const [commence, setCommence] = useState(false);
  const [minis, setMinis] = useState<Record<string, string>>({});
  const [moi, setMoi] = useState("");
  const [passees, setPassees] = useState<string[]>([]);
  const [choisie, setChoisie] = useState<OffreReelle | null>(null);
  const [fete, setFete] = useState<OffreReelle | null>(null);
  const [factures, setFactures] = useState(false);

  const agir = useCallback(
    async (action: string, plus: Record<string, unknown> = {}): Promise<Reponse> => {
      try {
        const r = await fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, token, action, ...plus }) });
        const j = (await r.json().catch(() => ({}))) as Reponse;
        if (j.etat) setEtat(j.etat);
        return r.ok ? j : { ...j, ok: false, error: j.error || "Ça n’a pas marché. Réessaie." };
      } catch {
        return { ok: false, error: "Pas de réseau. Réessaie." };
      }
    },
    [slug, token],
  );
  /** Un geste de l'écran : un seul à la fois, et ce que le serveur répond se lit. */
  const geste = async (action: string, plus: Record<string, unknown> = {}) => {
    if (envoi) return { ok: false } as Reponse;
    setEnvoi(true);
    setMot("");
    const r = await agir(action, plus);
    setMot(r.error || r.message || "");
    setEnvoi(false);
    return r;
  };

  const charger = useCallback(() => {
    setPanne("");
    void agir("etat").then((r) => !r.etat && setPanne(r.error || "Ça n’a pas marché. Réessaie."));
  }, [agir]);
  const lu = useRef(false);
  useEffect(() => {
    if (lu.current) return;
    lu.current = true;
    void Promise.resolve().then(charger);
    try {
      // (son téléphone est reconnu quand il scanne le code d'un voisin : `/bon/<code>`)
      window.localStorage.setItem(CLE_ACCES_COMPTOIR, JSON.stringify({ slug, token, nom, pro: true }));
    } catch {
      /* (sans mémoire : il tapera le code) */
    }
  }, [charger, slug, token, nom]);

  // (ce que le serveur a répondu s'efface tout seul)
  useEffect(() => {
    if (!mot) return;
    const t = window.setTimeout(() => setMot(""), 7000);
    return () => window.clearTimeout(t);
  }, [mot]);

  const pile = etat ? pileDuTroc(etat).filter((o) => !passees.includes(o.id)) : [];
  // LES MINI-MOI DES PROCHAINES CARTES (ou des pros déjà là, avant l'ouverture), demandés une seule fois chacun
  const voulus = etat?.pret ? (etat.maVille.ouverte ? pile.slice(0, 5).map((o) => o.fournisseur) : etat.maVille.deja.map((d) => d.id)) : [];
  const demandes = useRef(new Set<string>());
  const cle = [...new Set(voulus)].join(",");
  const pret = Boolean(etat?.pret);
  useEffect(() => {
    if (!pret) return;
    const sites = ["moi", ...cle.split(",")].filter((x) => x && !demandes.current.has(x));
    if (!sites.length) return;
    sites.forEach((x) => demandes.current.add(x));
    void Promise.resolve()
      .then(() => agir("minis", { sites: sites.filter((x) => x !== "moi") }))
      .then((r) => {
      if (!r.minis) return sites.forEach((x) => demandes.current.delete(x));
      setMinis((m) => ({ ...m, ...r.minis }));
      if (r.moi) setMoi(r.moi);
    });
  }, [cle, pret, agir]);
  const leMien = minis[moi] || miniMoi;

  const retirer = (o: OffreReelle) => setPassees((x) => [...x, o.id]);
  const prendre = async () => {
    const o = choisie;
    if (!o) return;
    const r = await geste("prendre", { fournisseur: o.fournisseur, ...(o.offre ? { offre: o.offre } : {}), mode: "credits" });
    setChoisie(null);
    if (!r.ok) return;
    retirer(o);
    setFete(o);
    jouer("match");
    vibrer([30, 60, 80]);
  };
  const aller = (v: Vue) => {
    setMot("");
    setFete(null);
    setChoisie(null);
    setVue(v);
  };

  let corps: ReactNode;
  if (!etat)
    corps = panne ? (
      <Message titre={panne}>
        <button type="button" className="tr-cta" onClick={charger}>
          Réessayer
        </button>
      </Message>
    ) : (
      <div className="tr-message">
        <i className="charge" />
      </div>
    );
  else if (!etat.pret) corps = <Message titre="Le troc entre pros ouvre bientôt" />;
  else if (!etat.mien && !commence) corps = <Debut mien={leMien} metier={metier} suite={() => (debloquerSon(), setCommence(true))} />;
  else if (!etat.mien || vue === "offre")
    corps = (
      <MonOffre
        etat={etat}
        metier={metier}
        mien={leMien}
        envoi={envoi}
        retour={() => (etat.mien ? aller("voisins") : setCommence(false))}
        publier={async (o) => {
          const r = await geste("offre", { ...o, paiement: "credits", accepte: true });
          if (!r.ok) return;
          jouer("piece");
          setVue("voisins");
        }}
        pause={() => void geste("pause", { actif: !etat.mien?.actif })}
      />
    );
  else if (vue === "trocs") corps = <MesTrocs etat={etat} envoi={envoi} geste={geste} aller={aller} factures={() => (setMot(""), setFactures(true))} taire={() => setMot("")} />;
  else if (!etat.maVille.ouverte) corps = <Attente etat={etat} minis={minis} aller={aller} />;
  else
    corps = (
      <Voisins
        etat={etat}
        pile={pile}
        minis={minis}
        arret={Boolean(choisie || fete)}
        aller={aller}
        passer={(o) => (jouer("passe"), retirer(o))}
        prendre={(o) => (setMot(""), setChoisie(o))}
        revoir={pileDuTroc(etat).length ? () => setPassees([]) : undefined}
      />
    );

  return (
    <div className="tr" data-troc={etat?.pret ? (etat.maVille.ouverte ? "ouvert" : "attente") : ""}>
      <style href="tr-troc" precedence="default">
        {STYLES}
      </style>
      {corps}
      {mot && (
        <button type="button" className="tr-mot" role="status" onClick={() => setMot("")} data-mot>
          {mot}
        </button>
      )}
      {choisie && etat?.mien && <Confirmer o={choisie} etat={etat} envoi={envoi} oui={() => void prendre()} non={() => setChoisie(null)} trocs={() => aller("trocs")} />}
      {fete && etat?.mien && <Fete o={fete} photo={etat.mien.photo} mien={leMien} lui={minis[fete.fournisseur] ?? ""} code={() => aller("trocs")} suite={() => aller("voisins")} />}
      {factures && <Factures agir={agir} onFermer={() => setFactures(false)} />}
    </div>
  );
}

// ─── les pièces communes ───

/** Un Mini-moi assis au bord (`--h` : sa taille ; le bord passe sous ses cuisses). */
const Assis = ({ src, classe = "", style }: { src: string; classe?: string; style?: CSSProperties }) =>
  // eslint-disable-next-line @next/next/no-img-element
  src ? <img className={`tr-mm ${classe}`} src={src} alt="" style={style} draggable={false} /> : null;

/** La photo d'une offre ; sans photo, un fond et son titre. */
const Photo = ({ src, titre }: { src: string; titre: string }) =>
  // eslint-disable-next-line @next/next/no-img-element
  src ? <img className="tr-photo" src={src} alt={titre} draggable={false} /> : <span className="tr-photo sans">{titre}</span>;

function Message({ titre, children }: { titre: string; children?: ReactNode }) {
  return (
    <div className="tr-message">
      <h2>{titre}</h2>
      {children}
    </div>
  );
}

function Feuille({ nom, fermer, children }: { nom: string; fermer: () => void; children: ReactNode }) {
  useEffect(() => {
    const t = (e: KeyboardEvent) => e.key === "Escape" && fermer();
    window.addEventListener("keydown", t);
    return () => window.removeEventListener("keydown", t);
  }, [fermer]);
  return (
    <div className="tr-voile" onClick={(e) => e.target === e.currentTarget && fermer()}>
      <div className="tr-feuille" role="dialog" aria-modal="true" aria-label={nom}>
        {children}
      </div>
    </div>
  );
}

// ─── 1. l'idée ───

function Debut({ mien, metier, suite }: { mien: string; metier: string; suite: () => void }) {
  const { titre } = propositionDuMetier(metier);
  return (
    <div className="tr-debut" data-troc-debut>
      <div className="tr-scene">
        <div className="tr-bulle">On troque ?</div>
        <Assis src={mien} classe="vit" />
        <i className="tr-rebord" />
      </div>
      <div className="tr-bas">
        <h2>{titre ? `${titre} contre ce que font tes voisins` : "Ce que tu fais contre ce que font tes voisins"}</h2>
        <p>Tu proposes, tu choisis chez les pros de ta ville. Sans sortir d’argent.</p>
        <button type="button" className="tr-cta" onClick={suite} data-troc-proposer>
          Proposer quelque chose
        </button>
      </div>
    </div>
  );
}

// ─── 2. son offre ───

function MonOffre({
  etat,
  metier,
  mien,
  envoi,
  retour,
  publier,
  pause,
}: {
  etat: EtatEchanges;
  metier: string;
  mien: string;
  envoi: boolean;
  retour: () => void;
  publier: (o: { titre: string; prix: number; parMois: number; photo?: string }) => void;
  pause: () => void;
}) {
  const deja = etat.mien;
  const depart = propositionDuMetier(metier);
  const [titre, setTitre] = useState(deja && !deja.duJour ? deja.titre : depart.titre);
  const [prix, setPrix] = useState(String(deja?.prix ?? depart.prix));
  const [parMois, setParMois] = useState(deja?.parMois ?? 2);
  const [photo, setPhoto] = useState(deja?.photo ?? "");
  const [erreur, setErreur] = useState("");
  const [regles, setRegles] = useState(false);
  const n = Math.round(Number(prix.replace(",", ".")));
  const prixBon = Number.isFinite(n) && n >= 5 && n <= 2000;
  const manque = !photo ? "Ajoute une photo" : titre.trim().length < 2 ? "Écris ce que tu proposes" : !prixBon ? "Un prix entre 5 et 2 000 €" : "";
  const choisir = async (f?: File) => {
    if (!f) return;
    setErreur("");
    try {
      setPhoto(await reduirePhoto(f));
    } catch {
      setErreur("Cette photo ne s’ouvre pas. Essaies-en une autre.");
    }
  };
  return (
    <div className="tr-offre" data-troc-offre>
      <div className="tr-vue">
        {photo ? <Photo src={photo} titre={titre} /> : <span className="tr-photo sans" />}
        <button type="button" className="tr-rond" onClick={retour} aria-label="Retour">
          ‹
        </button>
        <label className={`tr-prendre${photo ? " deja" : ""}`}>
          {photo ? "Changer la photo" : "Ajouter une photo"}
          <input type="file" accept="image/*" onChange={(e) => (void choisir(e.target.files?.[0]), (e.target.value = ""))} data-troc-photo />
        </label>
        <Assis src={mien} classe="vit" />
      </div>
      <div className="tr-corps">
        <label className="tr-l etroit">
          Ce que tu proposes
          <input value={titre} maxLength={40} onChange={(e) => setTitre(e.target.value)} placeholder="Une coupe, un repas…" autoComplete="off" data-troc-titre />
        </label>
        <div className="tr-l">
          Sa valeur, au prix normal
          <div className="tr-prix">
            <button type="button" aria-label="Moins 1 euro" onClick={() => setPrix(String(Math.max(5, (prixBon ? n : depart.prix) - 1)))}>
              −
            </button>
            <span>
              <input inputMode="numeric" value={prix} maxLength={4} onChange={(e) => setPrix(e.target.value.replace(/[^0-9]/g, ""))} aria-label="Sa valeur en euros" data-troc-prix /> €
            </span>
            <button type="button" aria-label="Plus 1 euro" onClick={() => setPrix(String(Math.min(2000, (prixBon ? n : depart.prix) + 1)))}>
              +
            </button>
          </div>
        </div>
        <div className="tr-l">
          Combien par mois, au maximum
          <div className="tr-mois" role="group" aria-label="Combien par mois">
            {PAR_MOIS.map((x) => (
              <button key={x} type="button" aria-pressed={x === parMois} onClick={() => setParMois(x)} data-troc-mois={x}>
                {x}
              </button>
            ))}
          </div>
        </div>
        {erreur && <p className="tr-erreur">{erreur}</p>}
        <button type="button" className="tr-cta pousse" disabled={Boolean(manque) || envoi} onClick={() => publier({ titre: titre.trim(), prix: n, parMois, ...(photo.startsWith("data:") ? { photo } : {}) })} data-troc-publier>
          {envoi ? "On enregistre…" : manque || (deja ? "Enregistrer" : "Mettre au troc")}
        </button>
        <button type="button" className="tr-lien" onClick={() => setRegles(true)} data-troc-regles>
          {deja ? "Les règles du troc" : "En publiant, tu acceptes les règles du troc"}
        </button>
        {deja && (
          <button type="button" className="tr-lien" disabled={envoi} onClick={pause} data-troc-pause>
            {deja.actif ? "Mettre mon offre en pause" : "Remettre mon offre en ligne"}
          </button>
        )}
      </div>
      {regles && (
        <Feuille nom="Les règles du troc" fermer={() => setRegles(false)}>
          <h2>Les règles du troc</h2>
          <ul className="tr-regles">
            <li>Tu peux prendre jusqu’à {PAR_PERSONNE} € avant d’avoir servi quelqu’un.</li>
            <li>Ce que tu prends, tu le rends avec ton offre, à n’importe quel voisin. Jamais en euros.</li>
            <li>Tant que tu dois quelque chose, ton offre reste en ligne et tu sers ceux qui la prennent.</li>
            <li>Un code est valable {JOURS_VALIDITE} jours. Passé ce délai, le montant te revient.</li>
            <li>Chaque troc est une vente : une facture est préparée à ton nom, à toi ou à ton comptable de la déclarer.</li>
          </ul>
          <button type="button" className="tr-cta" onClick={() => setRegles(false)}>
            J’ai compris
          </button>
        </Feuille>
      )}
    </div>
  );
}

// ─── 3. avant l'ouverture de sa ville ───

function Attente({ etat, minis, aller }: { etat: EtatEchanges; minis: Record<string, string>; aller: (v: Vue) => void }) {
  const { nom, offres, seuil, deja } = etat.maVille;
  const places = Math.min(24, seuil);
  const lien = `https://wa.me/?text=${encodeURIComponent(messageInvitation(nom, Math.max(1, seuil - offres), `${window.location.origin}/commerce`))}`;
  return (
    <div className="tr-attente" data-troc-attente={offres}>
      <div className="tr-tete">
        <div>
          <h2>Le troc ouvre à {seuil} pros</h2>
          <span>{offres === 1 ? `Tu es en tête${nom ? `, à ${nom}` : ""}` : `Vous êtes ${offres}${nom ? ` à ${nom}` : ""}`}</span>
        </div>
      </div>
      <div className="tr-visages">
        {deja.slice(0, places).map((d) => (
          <div key={d.id} className="la" title={d.commerce}>
            {minis[d.id] ? <span style={{ backgroundImage: `url("${minis[d.id]}")` }} /> : d.commerce.slice(0, 1)}
          </div>
        ))}
        {Array.from({ length: Math.max(0, places - deja.length) }, (_, i) => (
          <div key={i}>+</div>
        ))}
      </div>
      <div className="tr-corps">
        <p className="tr-gros">Chez qui aimerais-tu prendre quelque chose ? Invite cette personne.</p>
        <a className="tr-cta pousse" href={lien} target="_blank" rel="noopener noreferrer" data-troc-inviter>
          Inviter sur WhatsApp
        </a>
        <button type="button" className="tr-second" onClick={() => aller("offre")} data-troc-modifier>
          Voir mon offre
        </button>
      </div>
    </div>
  );
}

// ─── 4. chez ses voisins : la pile ───

function Voisins({
  etat,
  pile,
  minis,
  arret,
  aller,
  passer,
  prendre,
  revoir,
}: {
  etat: EtatEchanges;
  pile: OffreReelle[];
  minis: Record<string, string>;
  /** Une fenêtre est ouverte par-dessus : les flèches du clavier se taisent. */
  arret: boolean;
  aller: (v: Vue) => void;
  passer: (o: OffreReelle) => void;
  prendre: (o: OffreReelle) => void;
  revoir?: () => void;
}) {
  const [dx, setDx] = useState(0);
  const [tenue, setTenue] = useState(false);
  const [part, setPart] = useState(false);
  const x0 = useRef<number | null>(null);
  const o = pile[0];
  const jeter = useCallback(() => {
    if (!o || part) return;
    setPart(true);
    window.setTimeout(() => {
      passer(o);
      setDx(0);
      setPart(false);
    }, 260);
  }, [o, part, passer]);
  useEffect(() => {
    if (arret || !o) return;
    const t = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") jeter();
      if (e.key === "ArrowRight") prendre(o);
    };
    window.addEventListener("keydown", t);
    return () => window.removeEventListener("keydown", t);
  }, [arret, o, jeter, prendre]);
  const lacher = (e: PointerEvent) => {
    if (x0.current === null) return;
    x0.current = null;
    setTenue(false);
    if (e.type === "pointerup" && dx < -90) return jeter();
    setDx(0);
    if (e.type === "pointerup" && dx > 90 && o) prendre(o);
  };
  return (
    <div className="tr-voisins">
      <div className="tr-tete">
        <div>
          <h2>Chez tes voisins</h2>
          <span>{o ? "Glisse à droite pour prendre" : etat.maVille.nom}</span>
        </div>
        <button type="button" className="tr-pastille" onClick={() => aller("trocs")} data-troc-mes-trocs={etat.compte.aDepenser}>
          Encore {etat.compte.aDepenser} €
        </button>
      </div>
      <div className="tr-pile">
        {pile[1] && <Carte key={pile[1].id} o={pile[1]} mini={minis[pile[1].fournisseur]} dessous />}
        {o ? (
          <div
            key={o.id}
            className="tr-dessus"
            style={{ transform: part ? "translateX(-130%) rotate(-20deg)" : `translateX(${dx}px) rotate(${dx / 18}deg)`, transition: tenue ? "none" : "transform .28s" }}
            onPointerDown={(e) => {
              if (part || e.button) return;
              x0.current = e.clientX;
              setTenue(true);
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => x0.current !== null && setDx(e.clientX - x0.current)}
            onPointerUp={lacher}
            onPointerCancel={lacher}
            data-troc-carte={o.id}
          >
            <Carte o={o} mini={minis[o.fournisseur]} />
            <span className="tr-tampon oui" style={{ opacity: Math.max(0, Math.min(1, dx / 90)) }}>
              JE PRENDS
            </span>
            <span className="tr-tampon non" style={{ opacity: part ? 1 : Math.max(0, Math.min(1, -dx / 90)) }}>
              JE PASSE
            </span>
          </div>
        ) : (
          <div className="tr-vide">
            <b>{revoir ? "Tu as vu toutes les offres de tes voisins" : "Aucune offre à prendre pour l’instant"}</b>
            {revoir && (
              <button type="button" className="tr-second" onClick={revoir} data-troc-revoir>
                Les revoir
              </button>
            )}
          </div>
        )}
      </div>
      {o && (
        <div className="tr-gestes">
          <button type="button" className="non" onClick={jeter} aria-label="Je passe" data-troc-passe>
            ✕
          </button>
          <button type="button" className="tr-cta" onClick={() => (debloquerSon(), prendre(o))} data-troc-prendre>
            Je prends
          </button>
        </div>
      )}
    </div>
  );
}

function Carte({ o, mini, dessous }: { o: OffreReelle; mini?: string; dessous?: boolean }) {
  return (
    <article className={`tr-carte${dessous ? " dessous" : ""}${mini ? " avec" : ""}`} aria-hidden={dessous || undefined}>
      <div className="tr-vue">
        <Photo src={o.photo} titre={o.titre} />
      </div>
      <div className="tr-qui">
        {o.commerce}
        <small>{o.aPied ?? o.metier}</small>
      </div>
      {mini && !dessous && <div className="tr-bulle">{motDuVoisin(o.fournisseur)}</div>}
      <Assis src={mini ?? ""} classe={dessous ? "" : "saute"} />
      <div className="tr-infos">
        <b>{o.titre}</b>
        <strong>{o.prix} €</strong>
        <em>Tu paies 0 €</em>
      </div>
    </article>
  );
}

function Confirmer({ o, etat, envoi, oui, non, trocs }: { o: OffreReelle; etat: EtatEchanges; envoi: boolean; oui: () => void; non: () => void; trocs: () => void }) {
  const mien = etat.mien!;
  const { aDepenser, pris, gagne } = etat.compte;
  if (o.prix > aDepenser)
    return (
      <Feuille nom="Pas assez pour prendre" fermer={non}>
        <div className="tr-seule">
          <Photo src={o.photo} titre={o.titre} />
          <b>{o.prix} €</b>
        </div>
        <h2>Il te reste {aDepenser} € à prendre</h2>
        <p>{o.prix > etat.compte.decouvert ? "Cette offre demande d’avoir déjà servi des voisins." : "Sers un voisin, et ça remonte."}</p>
        <button type="button" className="tr-cta" onClick={trocs}>
          Voir mes trocs
        </button>
        <button type="button" className="tr-lien" onClick={non}>
          Fermer
        </button>
      </Feuille>
    );
  return (
    <Feuille nom="Confirmer le troc" fermer={non}>
      <div className="tr-face">
        <div>
          <Photo src={o.photo} titre={o.titre} />
          <b>{o.prix} €</b>
          <small>{o.titre}</small>
        </div>
        <i aria-hidden>🔁</i>
        <div>
          <Photo src={mien.photo} titre={mien.titre} />
          <b>{mien.prix} €</b>
          <small>{mien.titre}</small>
        </div>
      </div>
      <div className="tr-compte">
        <div className="z">
          <span>Tu paies sur place</span>
          <b>0 €</b>
        </div>
        <div>
          <span>Tu rends à tes voisins, avec ton offre</span>
          <b data-troc-dette>{Math.max(0, pris + o.prix - gagne)} €</b>
        </div>
      </div>
      <button type="button" className="tr-cta" disabled={envoi} onClick={oui} data-troc-valide>
        {envoi ? "On réserve…" : "Je prends"}
      </button>
      <button type="button" className="tr-lien" onClick={non}>
        Plus tard
      </button>
    </Feuille>
  );
}

// ─── 5. « C'est à toi ! » ───

const CONFETTIS = ["#ffc83d", "#ff3d8b", "#34d399", "#ffffff", "#8fd3ff"];
function Fete({ o, photo, mien, lui, code, suite }: { o: OffreReelle; photo: string; mien: string; lui: string; code: () => void; suite: () => void }) {
  return (
    <div className="tr-fete" role="dialog" aria-modal="true" aria-label="C’est à toi" data-troc-fete>
      <i className="rayons" aria-hidden />
      {Array.from({ length: 44 }, (_, i) => (
        <i key={i} className="conf" aria-hidden style={{ left: `${(i * 37) % 100}%`, background: CONFETTIS[i % 5], animationDuration: `${2 + (i % 7) * 0.35}s`, animationDelay: `${(i % 9) * 0.13}s` }} />
      ))}
      <h2>C’est à toi !</h2>
      <div className="tr-duo">
        <i className="tr-rebord" />
        <Assis src={mien} classe="vit g" />
        <Assis src={lui} classe="vit d" />
        {mien && <div className="tr-bulle g">Merci !</div>}
        {lui && <div className="tr-bulle">Je t’attends !</div>}
        <span className="tr-objet g">
          <Photo src={o.photo} titre={o.titre} />
        </span>
        <span className="tr-objet d">
          <Photo src={photo} titre="Ton offre" />
        </span>
      </div>
      <div className="tr-bas">
        <p>
          {o.titre} {chezNom(o.commerce)}, sans rien payer.
        </p>
        <button type="button" className="tr-cta" onClick={code} data-troc-voir-code>
          Voir mon code
        </button>
        <button type="button" className="tr-lien" onClick={suite}>
          Continuer à glisser
        </button>
      </div>
    </div>
  );
}

// ─── 6. ses trocs ───

function MesTrocs({ etat, envoi, geste, aller, factures, taire }: { etat: EtatEchanges; envoi: boolean; geste: (action: string, plus?: Record<string, unknown>) => Promise<Reponse>; aller: (v: Vue) => void; factures: () => void; taire: () => void }) {
  const { du, pris, gagne, aDepenser } = etat.compte;
  const [code, setCode] = useState("");
  const [souci, setSouci] = useState<BonReel | null>(null);
  const valider = async () => {
    const r = await geste("valider", { code });
    if (!r.ok) return;
    setCode("");
    jouer("piece");
    vibrer([20, 40, 20]);
  };
  const miens = etat.pris.filter((b) => b.statut !== "annule" && b.mode === "credits");
  const servis = etat.recus.filter((b) => b.statut === "utilise" || b.statut === "reserve");
  return (
    <div className="tr-trocs" data-troc-trocs>
      <div className="tr-tete">
        <h2>Mes trocs</h2>
        <button type="button" className="tr-pastille sombre" onClick={() => aller("voisins")} data-troc-retour>
          {etat.maVille.ouverte ? "Chez mes voisins" : "Retour"}
        </button>
      </div>
      <div className="tr-compteur" data-troc-du={du}>
        {du > 0 ? (
          <>
            <small>À rendre à tes voisins, avec ton offre</small>
            <strong>{du} €</strong>
            <span className="jauge">
              <i style={{ width: `${Math.round((100 * gagne) / Math.max(1, pris))}%` }} />
            </span>
          </>
        ) : (
          <>
            <small>À prendre chez tes voisins</small>
            <strong>{aDepenser} €</strong>
          </>
        )}
      </div>
      {etat.pause && <p className="tr-note">Ton offre est en pause après deux signalements. ClikMe te contacte pour en parler.</p>}
      <form className="tr-saisir" onSubmit={(e) => (e.preventDefault(), void valider())}>
        <label htmlFor="tr-code">Un voisin vient avec son code ?</label>
        <div>
          <input id="tr-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="CLK-" maxLength={12} autoCapitalize="characters" autoCorrect="off" autoComplete="off" data-troc-code />
          <button type="submit" disabled={envoi || code.trim().length < 6} data-troc-valider-code>
            Valider
          </button>
        </div>
      </form>
      <div className="tr-liste">
        {miens.map((b) => (
          <MonBon key={b.id} b={b} envoi={envoi} annuler={() => void geste("annuler", { bon: b.id })} souci={() => (taire(), setSouci(b))} />
        ))}
        {servis.map((b) => (
          <article key={b.id} className="tr-bon" data-troc-servi={b.statut}>
            <div className="h">
              <Photo src={b.photo} titre={b.titre} />
              <div>
                <b>{b.autre}</b>
                <small>
                  {b.statut === "utilise" ? "A pris" : "Va venir prendre"} : {b.titre}
                </small>
                <small className={b.statut === "utilise" ? "ok" : ""}>{b.statut === "utilise" ? (b.credits ? `+${b.credits} €` : "Réglé sur place") : `Jusqu’au ${jourEnMots(b.expire)}`}</small>
              </div>
            </div>
          </article>
        ))}
        {!miens.length && !servis.length && <p className="tr-note">Rien pour l’instant. Tes codes et tes visites arrivent ici.</p>}
        <button type="button" className="tr-second" onClick={() => aller("offre")} data-troc-modifier>
          Modifier mon offre
        </button>
        {etat.factures?.pays === "fr" && (
          <button type="button" className="tr-second" onClick={factures} data-troc-factures>
            Mes factures
          </button>
        )}
      </div>
      {souci && (
        <Feuille nom="Signaler un problème" fermer={() => setSouci(null)}>
          <h2>Que s’est-il passé ?</h2>
          <div className="tr-motifs">
            {MOTIFS_SIGNALEMENT.map((m) => (
              <button
                key={m.cle}
                type="button"
                className="tr-second"
                disabled={envoi}
                onClick={async () => {
                  const r = await geste("signaler", { bon: souci.id, motif: m.cle });
                  if (!r.error) setSouci(null);
                }}
                data-troc-motif={m.cle}
              >
                {m.mot}
              </button>
            ))}
          </div>
          <p>Ton nom reste entre toi et ClikMe.{souci.statut === "reserve" ? " Ton code est annulé, et le montant te revient." : ""}</p>
          <button type="button" className="tr-lien" onClick={() => setSouci(null)}>
            Fermer
          </button>
        </Feuille>
      )}
    </div>
  );
}

const jourEnMots = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });

function MonBon({ b, envoi, annuler, souci }: { b: BonReel; envoi: boolean; annuler: () => void; souci: () => void }) {
  const qr = useQr(b.statut === "reserve" ? `${window.location.origin}/bon/${b.code}` : null);
  const [sur, setSur] = useState(false);
  return (
    <article className="tr-bon" data-troc-bon={b.statut}>
      <div className="h">
        <Photo src={b.photo} titre={b.titre} />
        <div>
          <b>{b.titre}</b>
          <small>
            {b.autre} · {b.prix} €
          </small>
          {b.statut !== "reserve" && <small className={b.statut === "utilise" ? "ok" : ""}>{b.statut === "utilise" ? "Utilisé" : "Expiré, le montant t’est revenu"}</small>}
        </div>
      </div>
      {b.statut === "reserve" && (
        <div className="code">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {qr ? <img src={qr} alt={`Le code ${b.code}, à scanner`} /> : <i />}
          <div>
            <b data-troc-mon-code>{b.code}</b>
            <small>À montrer sur place, jusqu’au {jourEnMots(b.expire)}.</small>
          </div>
        </div>
      )}
      <div className="pied">
        {b.statut === "reserve" && (
          <button type="button" disabled={envoi} onClick={() => (sur ? annuler() : setSur(true))} data-troc-annuler>
            {sur ? "Oui, annuler" : "Annuler"}
          </button>
        )}
        {signalable(b) && b.statut !== "expire" && (
          <button type="button" onClick={souci} data-troc-souci>
            Un souci ?
          </button>
        )}
      </div>
    </article>
  );
}

const STYLES = `
.sp .tr{--barre:calc(76px + env(safe-area-inset-bottom));--c:#1c1533;--c2:#2a2049;--t:#3a2e63;--d:#b9b0d6;position:relative;display:flex;flex-direction:column;flex:1;min-height:calc(100dvh - var(--barre));margin-bottom:var(--barre);color:#f6f2ff;text-align:left}
.sp .tr :where(h2,p){margin:0}.sp .tr h2{font-weight:900;line-height:1.1}
.sp .tr :where(button,input){font:inherit;color:inherit}.sp .tr button{border:0;background:none;padding:0;cursor:pointer;touch-action:manipulation}
.sp .tr :where(button,input,a):focus-visible{outline:3px solid #ffc83d;outline-offset:2px}
.sp .tr>div:not([class*=mot]):not(.tr-voile):not(.tr-fete){flex:1}
.sp .tr-cta{display:grid;place-items:center;width:100%;min-height:56px;padding:8px 16px!important;border-radius:18px;font-weight:900!important;font-size:18px!important;color:#fff!important;background:linear-gradient(90deg,#7c4df0,#e0287a)!important;text-align:center;text-decoration:none;flex:none}
.sp .tr-cta:disabled{background:#3a2e63!important;color:#cfc6ea!important;cursor:default}
.sp .tr-second{display:block;width:100%;min-height:50px;padding:8px 16px!important;border-radius:16px;font-weight:800!important;background:var(--c2)!important}
.sp .tr-lien{display:block;width:100%;min-height:44px;color:var(--d)!important;font-weight:700!important;text-align:center}
.sp .tr-photo{display:block;width:100%;height:100%;object-fit:cover;-webkit-user-drag:none}
.sp .tr-photo.sans{display:grid;place-items:center;padding:10px;text-align:center;font-weight:900;font-size:13px;line-height:1.15;background:linear-gradient(140deg,#5a2fc0,#c22a74);overflow:hidden}
.sp .tr-mm{position:absolute;height:var(--h);width:auto;pointer-events:none;filter:drop-shadow(0 8px 8px #0008);transform-origin:50% 66%;z-index:3}
.sp .tr-mm.saute{animation:tr-saute .6s cubic-bezier(.3,1.5,.5,1) both}.sp .tr-mm.vit{animation:tr-vit 3.6s ease-in-out infinite}
@keyframes tr-saute{from{transform:translateY(-130px) rotate(-6deg);opacity:0}}
@keyframes tr-vit{50%{transform:rotate(1.6deg) scaleY(1.012)}}
.sp .tr-bulle{position:absolute;z-index:4;background:#fff;color:#1a1430;font-weight:800;font-size:16px;line-height:1.25;padding:10px 14px;border-radius:18px;max-width:190px;box-shadow:0 8px 22px #0006;animation:tr-pop .35s .45s both;pointer-events:none}
.sp .tr-bulle::after{content:"";position:absolute;right:22px;bottom:-9px;border:10px solid transparent;border-bottom:0;border-top-color:#fff}.sp .tr-bulle.g::after{right:auto;left:22px}
@keyframes tr-pop{from{transform:scale(.3);opacity:0}}
.sp .tr-rebord{position:absolute;left:0;right:0;height:20px;background:linear-gradient(#a56a3c,#5a3318);box-shadow:0 12px 24px #0009}
.sp .tr-message{display:grid;place-content:center;justify-items:center;gap:20px;text-align:center;padding:30px}.sp .tr-message h2{font-size:26px}
.sp .tr-mot{position:fixed;left:50%;bottom:calc(var(--barre) + 14px);transform:translateX(-50%);width:max-content;max-width:min(440px,calc(100vw - 32px));z-index:70;background:#fff!important;color:#1a1430!important;font-weight:800!important;font-size:15px!important;line-height:1.35;padding:13px 18px!important;border-radius:16px;box-shadow:0 12px 34px #000a;text-align:center}
.sp .tr-debut{display:flex;flex-direction:column;background:#150b18 url(/mini/decors/normal.jpg) center/cover}
.sp .tr-debut .tr-scene{position:relative;flex:1;min-height:400px;--h:330px}
.sp .tr-debut .tr-mm{left:50%;margin-left:calc(var(--h) * -.22);bottom:0}.sp .tr-debut .tr-rebord{bottom:calc(var(--h) * .34 - 18px)}
.sp .tr-debut .tr-bulle{left:16px;bottom:calc(var(--h) * .82)}.sp .tr-debut .tr-bulle{animation-delay:.2s}
.sp .tr-debut .tr-bas{position:relative;padding:60px 20px 20px;background:linear-gradient(#0d0a1a00,#0d0a1ae6 60px,#0d0a1a)}
.sp .tr-debut h2{font-size:32px}.sp .tr-debut p{color:#e6def8;margin:10px 0 18px;font-size:17px;line-height:1.4}
.sp .tr-offre{display:flex;flex-direction:column}
.sp .tr-offre>.tr-vue{position:relative;height:min(330px,38dvh);min-height:230px;flex:none;--h:236px}.sp .tr-offre .tr-mm{right:14px;bottom:calc(var(--h) * -.34)}
.sp .tr-rond{position:absolute;left:16px;top:calc(env(safe-area-inset-top) + 14px);width:44px;height:44px;border-radius:50%;background:#0d0a1acc!important;font-size:26px!important;z-index:4}
.sp .tr-prendre{position:absolute;left:20px;top:50%;transform:translateY(-50%);min-height:52px;display:grid;place-items:center;padding:0 20px;border-radius:16px;background:#fff;color:#1a1430;font-weight:900;cursor:pointer;z-index:4}
.sp .tr-prendre.deja{top:auto;bottom:16px;transform:none;min-height:44px;padding:0 16px;font-size:15px;background:#0d0a1acc;color:#fff}
.sp .tr-prendre input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:0}.sp .tr-prendre:focus-within{outline:3px solid #ffc83d}
.sp .tr-corps{padding:18px 20px 16px;display:flex;flex-direction:column;gap:16px;flex:1}
.sp .tr-l{display:block;font-size:14px;font-weight:700;color:var(--d)}
.sp .tr-l>input{display:block;width:100%;background:none;border:0;border-bottom:2px solid var(--t);border-radius:0;font-size:23px!important;font-weight:900!important;color:#f6f2ff!important;padding:4px 0;height:46px}.sp .tr-l.etroit{padding-right:118px}
.sp .tr-l>input::placeholder{color:#7f74a3}
.sp .tr-prix{display:flex;align-items:center;gap:14px;margin-top:6px;color:#f6f2ff}.sp .tr-prix button{width:52px;height:52px;border-radius:16px;background:var(--c2)!important;font-size:26px!important;font-weight:800!important}
.sp .tr-prix span{font-size:40px;font-weight:900;white-space:nowrap;display:flex;align-items:center;gap:8px}.sp .tr-prix input{width:3.1ch;font-size:40px!important;font-weight:900!important;background:none;border:0;text-align:right;padding:0;height:52px}
.sp .tr-mois{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:8px}.sp .tr-mois button{min-height:48px;border-radius:14px;background:var(--c)!important;font-weight:900!important;font-size:18px!important;color:#f6f2ff!important}.sp .tr-mois [aria-pressed=true]{background:#7c4df0!important}
.sp .tr .pousse{margin-top:auto}.sp .tr-erreur{color:#ff9dbf;font-weight:700}.sp .tr-gros{font-size:20px;font-weight:800;line-height:1.3}
.sp .tr-tete{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top) + 16px) 18px 10px;flex:none}.sp .tr-tete h2{font-size:clamp(20px,5.8vw,24px)}.sp .tr-tete span{font-size:14px;color:var(--d)}
.sp .tr-pastille{min-height:44px;padding:0 14px!important;border-radius:14px;background:#ffc83d!important;color:#241700!important;font-weight:900!important;font-size:15px!important;white-space:nowrap;flex:none}.sp .tr-pastille.sombre{background:var(--c2)!important;color:#fff!important}
.sp .tr-attente{display:flex;flex-direction:column}.sp .tr-visages{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;padding:14px 24px 8px}
.sp .tr-visages div{aspect-ratio:1;border-radius:50%;border:2px dashed #6d5a9f;display:grid;place-items:center;font-size:24px;font-weight:800;color:#a797d6;overflow:hidden}.sp .tr-visages .la{border:3px solid #ffc83d;background:#7d5fb8;color:#fff}
.sp .tr-visages span{width:100%;height:100%;background-size:130% auto;background-repeat:no-repeat;background-position:50% 2%}
.sp .tr-voisins{display:flex;flex-direction:column;overflow:hidden}.sp .tr-pile{position:relative;flex:1;margin:0 14px;min-height:330px}
.sp .tr-dessus{position:absolute;inset:0;touch-action:pan-y;user-select:none;-webkit-user-select:none;cursor:grab}
.sp .tr-carte{position:absolute;inset:0 0 12px;border-radius:28px;overflow:hidden;background:var(--c);box-shadow:0 18px 40px #000a;--h:250px}.sp .tr-carte.dessous{transform:scale(.94) translateY(26px);filter:brightness(.55)}
.sp .tr-carte .tr-vue{position:absolute;inset:0 0 164px}.sp .tr-carte .tr-vue::after{content:"";position:absolute;inset:0;background:linear-gradient(#000a,#0000 30%)}.sp .tr-carte .tr-photo{pointer-events:none}.sp .tr-carte .tr-photo.sans{font-size:28px;padding:30px}
.sp .tr-carte .tr-mm{right:14px;bottom:calc(164px - var(--h) * .34)}.sp .tr-carte .tr-bulle{right:118px;bottom:232px}
.sp .tr-qui{position:absolute;left:16px;right:16px;top:14px;font-weight:800;font-size:17px;line-height:1.25;text-shadow:0 1px 8px #000}.sp .tr-qui small{display:block;font-weight:600;font-size:14px}
.sp .tr-infos{position:absolute;left:18px;right:18px;bottom:14px;height:140px;display:flex;flex-direction:column}.sp .tr-carte.avec .tr-infos{right:126px}
.sp .tr-infos b{font-size:21px;line-height:1.12;font-weight:900;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}.sp .tr-infos strong{font-size:36px;line-height:1;font-weight:900;margin-top:auto}.sp .tr-infos em{font-style:normal;color:#34d399;font-weight:800;font-size:15px;margin-top:5px}
.sp .tr-tampon{position:absolute;top:110px;z-index:9;font-weight:900;font-size:30px;padding:6px 16px;border-radius:14px;border:5px solid;background:#0d0a1ab0;pointer-events:none}.sp .tr-tampon.oui{left:20px;color:#34d399;rotate:-12deg}.sp .tr-tampon.non{right:20px;color:#ff7a8a;rotate:12deg}
.sp .tr-gestes{display:grid;grid-template-columns:64px 1fr;gap:12px;padding:6px 18px 14px;flex:none}.sp .tr-gestes .non{min-height:56px;border-radius:18px;background:var(--c2)!important;font-size:24px!important;font-weight:900!important}
.sp .tr-vide{position:absolute;inset:0 0 12px;border-radius:28px;background:var(--c);display:grid;place-content:center;gap:16px;text-align:center;padding:30px}.sp .tr-vide b{font-size:24px;line-height:1.2}
.sp .tr-voile{position:fixed;inset:0;background:#000b;z-index:60;display:flex;align-items:flex-end;justify-content:center}
.sp .tr-feuille{width:100%;max-width:520px;max-height:92dvh;overflow-y:auto;background:#1c1533;border-radius:30px 30px 0 0;padding:22px 20px calc(env(safe-area-inset-bottom) + 16px);display:grid;gap:14px;animation:tr-monte .3s both}.sp .tr-feuille h2{font-size:24px;text-align:center}.sp .tr-feuille p{color:var(--d);text-align:center;line-height:1.4}
@keyframes tr-monte{from{transform:translateY(100%)}}
.sp .tr-regles{margin:0;padding-left:20px;display:grid;gap:10px;line-height:1.4}.sp .tr-motifs{display:grid;gap:10px}
.sp .tr-face{display:grid;grid-template-columns:1fr 44px 1fr;text-align:center}.sp .tr-face .tr-photo{height:auto;aspect-ratio:1;border-radius:24px}.sp .tr-face i{font-style:normal;font-size:28px;margin-top:54px}
.sp .tr-face b,.sp .tr-seule b{display:block;font-size:34px;font-weight:900;line-height:1;margin-top:10px}.sp .tr-face small{color:var(--d);font-size:14px;font-weight:700;overflow-wrap:anywhere}.sp .tr-seule{width:150px;margin:0 auto;text-align:center}.sp .tr-seule .tr-photo{height:150px;border-radius:24px}
.sp .tr-compte{display:grid;gap:10px;font-weight:700}.sp .tr-compte div{display:flex;justify-content:space-between;align-items:center;gap:12px}.sp .tr-compte b{white-space:nowrap}.sp .tr-compte .z b{color:#34d399;font-size:22px}
.sp .tr-fete{position:fixed;inset:0;z-index:62;background:#3a1670;display:flex;flex-direction:column;overflow:hidden;max-width:520px;margin:0 auto}
.sp .tr-fete .rayons{position:absolute;inset:-60%;background:repeating-conic-gradient(#4c1f8f 0 12deg,#3a1670 12deg 24deg);animation:tr-tourne 50s linear infinite}@keyframes tr-tourne{to{rotate:360deg}}
.sp .tr-fete h2{position:relative;text-align:center;font-size:50px;margin-top:calc(env(safe-area-inset-top) + 34px);animation:tr-pop .5s .1s both}
.sp .tr-duo{position:relative;flex:1;min-height:360px;--h:min(290px,38dvh)}.sp .tr-duo .tr-rebord{top:60%}.sp .tr-duo .tr-mm{top:calc(60% - var(--h) * .64)}.sp .tr-duo .tr-mm.g{left:24px}.sp .tr-duo .tr-mm.d{right:28px;animation-delay:-1.5s}
.sp .tr-duo .tr-bulle{right:14px;top:10px;animation-delay:1.9s}.sp .tr-duo .tr-bulle.g{right:auto;left:16px;top:0;animation-delay:1.4s}
.sp .tr-objet{position:absolute;top:calc(60% + 26px);width:112px;height:112px;border-radius:26px;overflow:hidden;border:4px solid #fff;box-shadow:0 12px 26px #000a;z-index:5}.sp .tr-objet.g{left:36px;animation:tr-x1 1.1s .5s cubic-bezier(.5,0,.3,1) both}.sp .tr-objet.d{right:36px;animation:tr-x2 1.1s .5s cubic-bezier(.5,0,.3,1) both}
@keyframes tr-x1{from{transform:translateX(172px) rotate(10deg)}50%{transform:translate(86px,-60px) scale(1.15)}}@keyframes tr-x2{from{transform:translateX(-172px) rotate(-10deg)}50%{transform:translate(-86px,50px) scale(.95)}}
.sp .tr-fete .tr-bas{position:relative;background:#0d0a1a;padding:24px 20px calc(env(safe-area-inset-bottom) + 14px)}.sp .tr-fete .tr-bas p{margin:0 0 14px;font-size:17px;text-align:center}
.sp .tr-fete .conf{position:absolute;top:-20px;width:10px;height:16px;border-radius:3px;animation:tr-tombe linear both;z-index:8;pointer-events:none}@keyframes tr-tombe{to{transform:translateY(110dvh) rotate(720deg)}}
.sp .tr-compteur{margin:0 18px;border-radius:24px;background:#ffc83d;color:#241700;padding:18px}.sp .tr-compteur small{font-weight:800;font-size:15px}.sp .tr-compteur strong{display:block;font-size:46px;line-height:1.05;font-weight:900}.sp .tr-compteur .jauge{display:block;height:14px;border-radius:7px;background:#0002;margin-top:10px;overflow:hidden}.sp .tr-compteur .jauge i{display:block;height:100%;background:#241700;border-radius:7px;transition:width .7s}
.sp .tr-saisir{margin:12px 18px 0;background:var(--c);border-radius:22px;padding:14px 16px}.sp .tr-saisir label{font-weight:800}.sp .tr-saisir div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;margin-top:10px}
.sp .tr-saisir input{height:50px;border-radius:14px;border:2px solid var(--t);background:#0d0a1a;padding:0 14px;font-size:18px!important;font-weight:800!important;letter-spacing:.04em;width:100%}.sp .tr-saisir input::placeholder{color:#7f74a3}.sp .tr-saisir button{padding:0 18px;border-radius:14px;background:#7c4df0;font-weight:900}.sp .tr-saisir button:disabled{background:var(--c2);color:var(--d)}
.sp .tr-liste{padding:12px 18px 20px;display:grid;gap:12px}.sp .tr-note{color:var(--d);text-align:center;padding:10px 20px;line-height:1.4}
.sp .tr-bon{background:var(--c);border-radius:24px;overflow:hidden}.sp .tr-bon .h{display:grid;grid-template-columns:84px minmax(0,1fr);gap:14px;align-items:center;padding:12px}.sp .tr-bon .tr-photo{width:84px;height:84px;border-radius:18px}.sp .tr-bon .h b{display:block;font-size:18px;line-height:1.15;overflow-wrap:anywhere}.sp .tr-bon .h small{color:var(--d);font-size:14px;display:block;margin-top:3px}.sp .tr-bon .ok{color:#34d399!important;font-weight:800}
.sp .tr-bon .code{background:#FFF4E6;color:#1a1430;display:grid;grid-template-columns:132px minmax(0,1fr);gap:12px;align-items:center;padding:12px}.sp .tr-bon .code img,.sp .tr-bon .code>i{width:132px;height:132px;display:block}.sp .tr-bon .code b{font-size:20px;display:block;white-space:nowrap}.sp .tr-bon .code small{font-size:14px;line-height:1.3;display:block;margin-top:4px}
.sp .tr-bon .pied{display:flex;justify-content:space-between;padding:0 14px}.sp .tr-bon .pied button{min-height:44px;color:var(--d);font-weight:700;font-size:15px}
@media (min-width:900px){.sp .tr{width:100%;max-width:560px;margin-inline:auto}.sp .tr-voile{left:52vw}.sp .tr-fete{left:52vw;max-width:none}.sp .tr-duo{width:100%;max-width:400px;margin:0 auto}.sp .tr-mot{left:76vw;max-width:400px}.sp .tr-debut{border-radius:28px;overflow:hidden;margin:20px 0}.sp .tr-offre>.tr-vue{border-radius:28px 28px 0 0;margin-top:20px}.sp .tr-offre>.tr-vue>.tr-photo{border-radius:inherit}}
@media (prefers-reduced-motion:reduce){.sp .tr *{animation:none!important;transition:none!important}.sp .tr-fete .conf{display:none}}
`;
