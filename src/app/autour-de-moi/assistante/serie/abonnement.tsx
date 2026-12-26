"use client";

// 📅 CLIKME PRO — L'ABONNEMENT (le propriétaire, 22 décembre 2026) : 29,90 € HT par mois, après l'essai gratuit ; en pause
// sans abonnement (rien de neuf n'est fabriqué, tout reste visible). Rien ne se montre tant que `CLIKME_PRO_ABONNEMENT=1`
// n'est pas posé (`aboAllume`). Stripe Checkout pour s'abonner, le portail Stripe pour la carte, les factures, résilier.
import { JOURS_ESSAI, PRIX_ABONNEMENT_HT_CENTIMES, enEuros, etatAbonnement, ttc } from "@/lib/direct/serie-pro";
import type { SeriePublique } from "@/lib/direct/serie-pro-serveur";
import { CodePro } from "./code-pro";
import { CLE_RETOUR } from "@/app/serie-pro/paye/retour";

type Appel = (action: string, plus?: Record<string, unknown>, mot?: string) => Promise<unknown>;
const HT = `${enEuros(PRIX_ABONNEMENT_HT_CENTIMES)} HT`;
const TTC = enEuros(ttc(PRIX_ABONNEMENT_HT_CENTIMES));
const jour = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" }) : "");

/** Les derniers jours où on le prévient (et, un mois offert, où il peut s'abonner sans payer deux fois). */
const JOURS_BANDEAU = 3;
/** Les jours qui restent avant cette date. */
const joursAvant = (iso: string) => Math.ceil((Date.parse(iso) - new Date().getTime()) / 86_400_000);

/** 💳 Partir s'abonner (ou gérer son abonnement) ; au retour, le téléphone revient dans sa série. */
async function partir(appel: Appel, action: "abonner" | "abonnement-gerer") {
  const k = (await appel(action, { retour: window.location.href }, "On ouvre la page…")) as { url?: string } | null;
  if (!k?.url) return;
  try {
    window.sessionStorage.setItem(CLE_RETOUR, `${window.location.pathname}${window.location.search}`);
  } catch {
    /* (sans mémoire : la page de retour propose de revenir par son lien) */
  }
  window.location.assign(k.url);
}

/** La ligne « 📅 Mon abonnement » (Compte). */
export function LigneAbonnement({ serie, appel }: { serie: SeriePublique; appel: Appel }) {
  if (!serie.aboAllume || !serie.lancee) return null;
  const { etat, finEssai } = etatAbonnement(serie);
  const a = serie.abonnement;
  const offert = etat === "offert" ? jour(a?.offertJusqua) : "";
  return (
    <div className="ligne" style={{ display: "block" }} data-abonnement={etat}>
      <b>{etat === "abonne" ? "📅 Tu es abonné" : offert ? `🎁 Offert jusqu’au ${offert}` : etat === "essai" ? `🎁 Essai gratuit jusqu’au ${jour(finEssai)}` : "⏸️ Ta série est en pause"}</b>
      <small style={{ display: "block", marginTop: 4, lineHeight: 1.45 }}>
        {etat === "abonne"
          ? a?.finPrevue
            ? `Résilié : ta série s’arrête le ${jour([a?.jusqua, a?.offertJusqua].filter(Boolean).sort().at(-1))}.`
            : `${HT} par mois (${TTC} TTC) · prochain renouvellement le ${jour(a?.jusqua)}.`
          : offert
            ? "Rien ne sera prélevé à la fin. Tu choisiras alors de t’abonner, ou pas."
            : etat === "essai"
            ? `Ensuite : ${HT} par mois (${TTC} TTC), sans engagement. Sans abonnement, ta série se met en pause : tout reste visible.`
            : `Plus rien de neuf n’est fabriqué. Tes épisodes, tes avis et tes liens restent visibles. ${HT} par mois (${TTC} TTC), sans engagement.`}
      </small>
      {etat === "abonne" ? (
        <button type="button" className="btn gris petit" style={{ marginTop: 10 }} onClick={() => void partir(appel, "abonnement-gerer")} data-gerer-abonnement>
          Gérer mon abonnement
        </button>
      ) : offert && joursAvant(a!.offertJusqua!) > JOURS_BANDEAU ? null : (
        <button type="button" className={etat === "pause" ? "btn" : "btn gris petit"} style={{ marginTop: 10 }} onClick={() => void partir(appel, "abonner")} data-abonner>
          💳 M’abonner · {HT} par mois
        </button>
      )}
    </div>
  );
}

/** Le bandeau de Ma série : en pause, ou les derniers jours de l'essai. */
export function BandeauAbonnement({ serie, appel }: { serie: SeriePublique; appel: Appel }) {
  if (!serie.aboAllume || !serie.lancee) return null;
  const { etat, finEssai } = etatAbonnement(serie);
  const fin = etat === "offert" ? serie.abonnement?.offertJusqua : finEssai;
  const jours = fin ? joursAvant(fin) : JOURS_ESSAI;
  if (etat === "abonne" || (etat !== "pause" && jours > JOURS_BANDEAU)) return null;
  return (
    <div className="ligne" style={{ display: "block", borderColor: "var(--or)" }} data-bandeau-abonnement={etat}>
      <b>{etat === "pause" ? "⏸️ Ta série est en pause" : `🎁 ${etat === "offert" ? "Ton mois offert" : "Ton essai gratuit"} finit ${jours <= 1 ? "demain" : `dans ${jours} jours`}`}</b>
      <small style={{ display: "block", marginTop: 4 }}>{etat === "pause" ? "Abonne-toi pour de nouveaux épisodes chaque semaine." : `Pour que ta série continue : ${HT} par mois, sans engagement.`}</small>
      <button type="button" className="btn" style={{ marginTop: 10 }} onClick={() => void partir(appel, "abonner")} data-abonner-bandeau>
        💳 M’abonner · {HT} par mois
      </button>
      <CodePro appel={appel} />
    </div>
  );
}
