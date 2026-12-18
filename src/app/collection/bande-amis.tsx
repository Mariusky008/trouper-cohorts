"use client";

/**
 * 🪑 TA BANDE DE POTES, la troisième grande carte de Mes bandes (8 décembre 2026 ; `docs/univers/mes-bandes.md` ;
 * `lib/direct/bande-amis-serveur.ts`). Ma figurine à une table ronde, quatre chaises libres qui s'illuminent ; « Inviter
 * mes 4 amis » ouvre la feuille d'envoi (mon mot, WhatsApp, SMS, le lien) ; un ami qui arrive s'assoit dans sa chaise.
 * Dès deux à table : le salon de la bande (le même que celui de la bande des inconnus, `salon-bande.tsx`).
 *
 * L'invité qui n'avait pas encore de figurine : la page `/bande/<id>` a gardé son invitation sur son téléphone
 * (`MEMOIRE_INVITATION`) ; ici, dès que sa figurine existe, il prend sa place.
 */
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { OngletVisible } from "./guide";
import { SalonBande } from "./salon-bande";
import { STYLES_CARTES, STYLES_TABLE, TableBande, placesAutour, type PlaceTable } from "./table-bande";
import type { BandeVue } from "@/lib/direct/bande";
import { MEMOIRE_INVITATION, MOT_INVITATION_MAX, PHRASES_MES_BANDES as P, PLACES_BANDE, lienDeBandeAmis, type BandeAmisVue } from "@/lib/direct/mes-bandes";

const ROUTE = "/api/direct/bande-amis";
/** (sur ce téléphone : qui j'ai déjà vu à table, pour faire asseoir en grand celui qui vient d'arriver) */
const VUS = "clikme-bande-amis-vus";

type Reponse = { bande?: BandeAmisVue | null; figurine?: string | null; hote?: string; procheSeulement?: true; error?: string };
async function appeler(corps?: Record<string, unknown>): Promise<Reponse> {
  const r = await fetch(ROUTE, corps ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) } : { cache: "no-store" }).catch(() => null);
  if (!r) return { error: "Pas de réseau." };
  return ((await r.json().catch(() => null)) ?? { error: "Pas de réponse." }) as Reponse;
}
const lire = (k: string) => {
  try {
    return window.localStorage.getItem(k);
  } catch {
    return null;
  }
};
const ecrire = (k: string, v: string | null) => {
  try {
    if (v === null) window.localStorage.removeItem(k);
    else window.localStorage.setItem(k, v);
  } catch {
    /* rien */
  }
};

/** (le salon de la bande attend une `BandeVue` : celle de la bande de potes, chacun ayant dit oui en s'asseyant) */
const enBandeVue = (b: BandeAmisVue): BandeVue => ({
  id: b.id,
  membres: b.assis.map((a) => ({ q: a.q, prenom: a.prenom, figurine: a.figurine, oui: true, ouiLe: a.le, ...(a.moi ? { moi: true as const } : {}) })),
  passion: null,
  partages: [],
  oui: b.oui,
  ouvert: b.ouvert,
});

export function BandeAmis() {
  const visible = useContext(OngletVisible);
  const [b, setB] = useState<BandeAmisVue | null>(null);
  const [charge, setCharge] = useState(false);
  const [moi, setMoi] = useState<string | null>(null);
  const [feuille, setFeuille] = useState(false);
  const [salon, setSalon] = useState(false);
  const [arrive, setArrive] = useState<string[]>([]);
  const [toast, setToast] = useState("");
  const tToast = useRef<number | undefined>(undefined);

  const dire = useCallback((t: string) => {
    setToast(t);
    window.clearTimeout(tToast.current);
    tToast.current = window.setTimeout(() => setToast(""), 3200);
  }, []);

  /** une nouvelle vue : celui qui vient d'arriver (pas encore vu ici) s'assoit en grand */
  const montrer = useCallback(
    (x: BandeAmisVue | null) => {
      setB(x);
      if (!x) return;
      const vus = (lire(VUS) ?? "").split(",").filter(Boolean);
      const neufs = x.assis.filter((a) => !a.moi && !vus.includes(a.q));
      ecrire(VUS, x.assis.map((a) => a.q).join(","));
      if (neufs.length && vus.length) {
        setArrive(neufs.map((a) => a.q));
        dire(P.arrive(neufs.map((a) => a.prenom)));
      }
    },
    [dire],
  );

  // (🎟️ l'invitation gardée ne se joue qu'une fois, même si l'onglet se montre deux fois pendant qu'elle part)
  const rejoindre = useRef<Promise<void> | null>(null);
  useEffect(() => {
    if (!visible) return;
    let vivant = true;
    void (async () => {
      // 🎟️ une invitation ouverte avant d'avoir sa figurine : il prend sa place, maintenant qu'elle existe
      const u = new URL(window.location.href);
      const enAttente = u.searchParams.get("bande-amis") || lire(MEMOIRE_INVITATION);
      // (🐞 l'audit du 18 décembre 2026 : l'invitation se jouait aussi SANS figurine — la route répondait « Pas de figurine
      // sur ce téléphone », et l'invitation, déjà effacée, était perdue avant même l'inscription. Elle attend maintenant sa
      // figurine : « Créer ma figurine » l'emporte dans l'adresse, puis l'inscription le ramène ici, où il s'assoit.)
      const avant = enAttente && !rejoindre.current ? await appeler() : null;
      if (!vivant) return;
      if (enAttente && !rejoindre.current && avant?.figurine) {
        ecrire(MEMOIRE_INVITATION, null);
        if (u.searchParams.has("bande-amis")) {
          u.searchParams.delete("bande-amis");
          try {
            window.history.replaceState({ ...(window.history.state ?? {}), __NA: true }, "", `${u.pathname}${u.search}${u.hash}`);
          } catch {
            /* rien */
          }
        }
        rejoindre.current = appeler({ action: "rejoindre", bande: enAttente }).then((j) => {
          if (j.procheSeulement) dire(P.procheSeulement(j.hote ?? ""));
          else if (j.bande) {
            ecrire(VUS, j.bande.assis.map((a) => a.q).join(","));
            setArrive(j.bande.assis.filter((a) => a.moi).map((a) => a.q));
            dire(P.rejointe(j.hote ?? ""));
          } else if (j.error) dire(j.error);
        });
      }
      if (rejoindre.current) await rejoindre.current;
      const j = await appeler();
      if (!vivant) return;
      setMoi(j.figurine ?? null);
      montrer(j.bande ?? null);
      setCharge(true);
    })();
    return () => {
      vivant = false;
    };
  }, [visible, montrer, dire]);

  if (!charge) return null;

  const assis = b?.assis ?? [];
  const libres = b ? b.libres : PLACES_BANDE - 1;
  const moiAssis = assis.find((a) => a.moi);
  const centre: PlaceTable = { cle: moiAssis?.q ?? "moi", prenom: P.toi, figurine: moiAssis?.figurine ?? moi };
  const autres: PlaceTable[] = assis.filter((a) => !a.moi).map((a) => ({ cle: a.q, prenom: a.prenom, figurine: a.figurine }));
  const places = placesAutour(centre, autres, PLACES_BANDE);
  const etat = !b || assis.length <= 1 ? P.pret(libres) : libres ? P.libres(libres, assis.length) : P.complete;

  return (
    <article className="mb-carte ba" aria-label={P.amis} data-bande-amis={b ? assis.length : 0}>
      <div className="mb-carte-tete">
        <h2>{P.amis}</h2>
        <span className="mb-puce amis">{P.amisPuce}</span>
      </div>
      <p className="mb-carte-sous">{P.amisSous}</p>
      <TableBande places={places} arrive={arrive} onLibre={() => setFeuille(true)} />
      <p className="ba-etat">{etat}</p>
      <div className="mb-pied">
        {b?.ouvert ? (
          <button type="button" className="mb-bouton rose" onClick={() => setSalon(true)} data-salon-bande-amis>
            {P.salon}
          </button>
        ) : null}
        {/* (🧭 lot L3 : le seul lien, même table pleine — il devient proche) */}
        <button type="button" className={`mb-bouton ${b?.ouvert ? "fant" : "rose"}`} onClick={() => setFeuille(true)} data-inviter-amis>
          {P.inviter}
        </button>
      </div>
      {toast ? (
        <div className="ba-toast" role="status">
          {toast}
        </div>
      ) : null}
      {feuille ? <FeuilleInvitation bande={b} moi={moi} onBande={(x) => montrer(x)} onFermer={() => setFeuille(false)} dire={dire} /> : null}
      {salon && b ? <SalonBande bande={enBandeVue(b)} onFermer={() => setSalon(false)} onQuitter={() => void appeler({ action: "quitter" }).then(() => (setSalon(false), setB(null)))} /> : null}
      <style>{STYLES_CARTES + STYLES_TABLE + STYLES_BANDE_AMIS}</style>
    </article>
  );
}

/** La feuille d'envoi : ma table telle que mes amis la verront, mon mot, WhatsApp, SMS ou le lien. */
function FeuilleInvitation({ bande, moi, onBande, onFermer, dire }: { bande: BandeAmisVue | null; moi: string | null; onBande: (b: BandeAmisVue) => void; onFermer: () => void; dire: (t: string) => void }) {
  const [b, setB] = useState(bande);
  const [mot, setMot] = useState<string>(P.motDefaut);
  const [occupe, setOccupe] = useState(false);
  const [quitter, setQuitter] = useState(false);

  // (ma table naît au premier « Inviter » : il faut son lien)
  useEffect(() => {
    if (b) return;
    let vivant = true;
    void appeler({ action: "creer" }).then((j) => {
      if (!vivant) return;
      if (j.bande) {
        setB(j.bande);
        onBande(j.bande);
      } else if (j.error) dire(j.error);
    });
    return () => {
      vivant = false;
    };
  }, [b, onBande, dire]);

  const lien = b && typeof window !== "undefined" ? lienDeBandeAmis(window.location.origin, b.id) : "";
  const libres = b?.libres ?? PLACES_BANDE - 1;
  /** (le mot est gardé avec la table avant chaque envoi : l'aperçu du lien le montre) */
  async function avecMot(): Promise<boolean> {
    if (!b) return false;
    setOccupe(true);
    const j = await appeler({ action: "creer", mot: mot.trim() });
    setOccupe(false);
    if (j.error) {
      dire(j.error);
      return false;
    }
    return true;
  }
  const texte = `${P.texteLien(libres)} ${mot.trim() ? `« ${mot.trim()} » ` : ""}`;
  const centre: PlaceTable = { cle: "moi", prenom: P.toi, figurine: b?.assis.find((a) => a.moi)?.figurine ?? moi };
  const autres: PlaceTable[] = (b?.assis ?? []).filter((a) => !a.moi).map((a) => ({ cle: a.q, prenom: a.prenom, figurine: a.figurine }));

  return (
    <div className="ba-voile" role="dialog" aria-label={P.feuilleTitre} onClick={(e) => e.target === e.currentTarget && onFermer()}>
      <div className="ba-feuille">
        <div className="ba-poignee" />
        <button type="button" className="ba-fermer" aria-label="Fermer" onClick={onFermer}>
          ✕
        </button>
        <h2>{P.feuilleTitre}</h2>
        <p className="ba-feuille-sous">{P.feuilleSous}</p>
        <TableBande places={placesAutour(centre, autres, PLACES_BANDE)} petite />
        <label className="ba-label" htmlFor="ba-mot">
          {P.mot}
        </label>
        <textarea id="ba-mot" className="ba-mot" rows={2} maxLength={MOT_INVITATION_MAX} value={mot} onChange={(e) => setMot(e.target.value)} />
        <div className="ba-envois">
          <a
            className={`mb-bouton fant${!lien || occupe ? " ba-off" : ""}`}
            href={lien ? `https://api.whatsapp.com/send?text=${encodeURIComponent(`${texte}${lien}`)}` : undefined}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (!lien) return e.preventDefault();
              void avecMot();
            }}
            data-envoyer-whatsapp
          >
            <span aria-hidden="true">🟢</span>
            {P.whatsapp}
          </a>
          <a
            className={`mb-bouton fant${!lien || occupe ? " ba-off" : ""}`}
            href={lien ? `sms:?&body=${encodeURIComponent(`${texte}${lien}`)}` : undefined}
            onClick={(e) => {
              if (!lien) return e.preventDefault();
              void avecMot();
            }}
            data-envoyer-sms
          >
            <span aria-hidden="true">💬</span>
            {P.sms}
          </a>
          <button
            type="button"
            className="mb-bouton fant"
            disabled={!lien || occupe}
            onClick={async () => {
              if (!(await avecMot())) return;
              try {
                await navigator.clipboard.writeText(`${texte}${lien}`);
                dire(P.copie);
              } catch {
                window.prompt(P.copier, lien);
              }
            }}
            data-copier-lien-bande
          >
            <span aria-hidden="true">🔗</span>
            {P.copier}
          </button>
        </div>
        <p className="ba-mini">{P.unLien}</p>
        {b && b.assis.length > 1 ? (
          quitter ? (
            <div className="ba-quitter">
              <span>{P.quitterSur}</span>
              <button
                type="button"
                className="mb-bouton fant"
                onClick={() =>
                  void appeler({ action: "quitter" }).then(() => {
                    onFermer();
                    window.location.reload();
                  })
                }
              >
                {P.quitter}
              </button>
            </div>
          ) : (
            <button type="button" className="ba-lien" onClick={() => setQuitter(true)}>
              {P.quitter}
            </button>
          )
        ) : null}
      </div>
    </div>
  );
}

const STYLES_BANDE_AMIS = `
.ba{background:linear-gradient(160deg,#3d1d3f,#1b1734 60%);border-color:rgba(255,61,139,.33)}
.ba-etat{margin:10px 16px 12px;text-align:center;color:#b4acd6;font-size:14px}
.ba-toast{position:absolute;left:50%;top:12px;transform:translateX(-50%);z-index:6;max-width:calc(100% - 24px);padding:8px 14px;border-radius:99px;background:#fff;color:#16132b;font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;animation:ba-toast .5s cubic-bezier(.3,1.4,.5,1)}
.ba-voile{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.6)}
.ba-feuille{position:relative;width:100%;max-width:520px;max-height:92dvh;overflow-y:auto;padding:10px 16px calc(20px + env(safe-area-inset-bottom));border-radius:28px 28px 0 0;background:#15122a;border-top:1px solid #2d2752;color:#f3f0ff;animation:ba-monte .35s ease-out}
.ba-poignee{width:44px;height:5px;margin:0 auto 12px;border-radius:9px;background:rgba(255,255,255,.2)}
.ba-fermer{position:absolute;right:12px;top:12px;width:40px;height:40px;border:0;border-radius:50%;background:rgba(255,255,255,.08);color:#fff;font-size:16px;cursor:pointer}
.ba-feuille h2{margin:0;font-size:22px;font-weight:800}
.ba-feuille-sous{margin:4px 0 6px;color:#b4acd6;font-size:14.5px}
.ba-label{display:block;margin:14px 0 6px;color:#b4acd6;font-size:13px}
.ba-mot{width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #2d2752;border-radius:14px;background:rgba(255,255,255,.05);color:#f3f0ff;font:inherit;font-size:16px;resize:none}
.ba-envois{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}
.ba-envois .mb-bouton{flex-direction:column;gap:2px;min-height:64px;margin:0;padding:6px;font-size:14px}
.ba-envois .mb-bouton span{font-size:20px}
.ba-off{opacity:.5;pointer-events:none}
.ba-mini{margin:10px 0 0;text-align:center;color:#b4acd6;font-size:12.5px}
.ba-lien{display:block;margin:14px auto 0;min-height:40px;border:0;background:none;color:#b4acd6;font:inherit;font-size:13px;text-decoration:underline;cursor:pointer}
.ba-quitter{margin-top:14px;text-align:center;color:#b4acd6;font-size:14px}
.ba-quitter .mb-bouton{margin-top:8px}
@keyframes ba-toast{from{transform:translate(-50%,-30px);opacity:0}}
@keyframes ba-monte{from{transform:translateY(40px);opacity:0}}
@media (prefers-reduced-motion:reduce){.ba-toast,.ba-feuille{animation:none}}
`;
