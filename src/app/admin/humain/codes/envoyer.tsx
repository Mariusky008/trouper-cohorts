"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { enCredits, enEuros } from "@/lib/direct/mini-film";
import { OFFRES_PRO, type OffrePro } from "@/lib/direct/serie-pro-codes";
import { coutEnMots, coutPro } from "./cout";

const rose = { minHeight: 44, padding: "0 16px", borderRadius: 10, border: 0, background: "#c2185b", color: "#fff", fontWeight: 700, fontSize: 15, cursor: "pointer" } as const;

/** (le bouton s'éteint pendant qu'il travaille : deux touchers ne font pas deux lots de codes) */
function Creer({ pret }: { pret: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || !pret} style={{ ...rose, gridColumn: "1 / -1", minHeight: 48, opacity: pending || !pret ? 0.6 : 1 }} data-creer-codes>
      {pending ? "Un instant…" : "Créer"}
    </button>
  );
}

const champ = { display: "block", width: "100%", minHeight: 46, marginTop: 4, padding: "0 12px", borderRadius: 10, border: "1px solid #bbb", fontSize: 16, background: "#fff", color: "#1d1d1f", boxSizing: "border-box" } as const;
const OFFRES = [
  { cle: "trio", nom: "Le trio", quoi: "La personne, son Ange et son Démon", prix: "2,99 €", credits: 0 },
  { cle: "6", nom: "Un film", quoi: "Qualité normale, 6 crédits", prix: enEuros(6), credits: 6 },
  { cle: "9", nom: "Un film en haute qualité", quoi: "9 crédits", prix: enEuros(9), credits: 9 },
  { cle: "18", nom: "Trois films", quoi: "Ou 2 en haute qualité, 18 crédits", prix: enEuros(18), credits: 18 },
] as const;

const POUR_UN_PRO = (Object.keys(OFFRES_PRO) as OffrePro[]).map((cle) => ({ cle, nom: OFFRES_PRO[cle].nom, quoi: OFFRES_PRO[cle].quoi, prix: OFFRES_PRO[cle].prix, credits: 0 }));

/** 🎁 Ce que le code offre, pour qui, combien ; et ce que ça lui coûte, avant de créer. */
export function CreerDesCodes({ creer, ...plus }: Reglages) {
  const [tour, setTour] = useState(0);
  // (React vide le formulaire une fois envoyé, sans toucher à nos choix : on repart d'un formulaire neuf, sinon il montrerait
  // « le trio » en annonçant le coût d'autre chose)
  return <Formulaire key={tour} creer={(f) => creer(f).then(() => setTour((t) => t + 1))} {...plus} />;
}
type Reglages = { /** les codes des commerçants */ pros?: boolean; creer: (f: FormData) => Promise<void>; max: number; creditsMax: number; /** un seul code, au plus pour tant de personnes */ placesMax: number; coutTrio: { images: number; gestes: number } };
function Formulaire({ pros = false, creer, max, creditsMax, placesMax, coutTrio }: Reglages) {
  const [offre, setOffre] = useState<string>(pros ? "mois" : "trio");
  const [autre, setAutre] = useState("");
  const [combien, setCombien] = useState("1");
  const [coche, setCoche] = useState(false);
  const offres: readonly { cle: string; nom: string; quoi: string; prix: string; credits: number }[] = pros ? POUR_UN_PRO : OFFRES;
  const libre = Number(autre) || 0;
  const credits = offre === "autre" ? libre : (offres.find((o) => o.cle === offre)?.credits ?? 0);
  // (👥 un seul code pour tout le monde : le trio seulement)
  const plusieurs = coche && !pros && offre === "trio";
  const plafond = plusieurs ? placesMax : max;
  const n = Math.min(plafond, Math.max(1, Math.round(Number(combien)) || 1));
  const pret = offre !== "autre" || (libre >= 1 && libre <= creditsMax);
  const carte = (la: boolean) => ({ display: "flex", alignItems: "center", gap: 12, minHeight: 58, padding: "8px 14px", borderRadius: 12, background: la ? "#fdeaf2" : "#fff", border: `2px solid ${la ? "#c2185b" : "#ddd"}`, cursor: "pointer" }) as const;
  return (
    <form action={creer} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 90px", gap: 10, marginBottom: 26 }}>
      <fieldset style={{ gridColumn: "1 / -1", display: "grid", gap: 8, border: 0, margin: 0, padding: 0, minWidth: 0 }}>
        <legend style={{ padding: 0, marginBottom: 6, fontWeight: 700 }}>Il offre</legend>
        {offres.map((o) => (
          <label key={o.cle} style={carte(offre === o.cle)} data-offre={o.cle}>
            <input type="radio" name="offre" value={o.cle} checked={offre === o.cle} onChange={() => setOffre(o.cle)} style={{ accentColor: "#c2185b" }} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <strong>{o.nom}</strong>
              <br />
              <small style={{ color: "#555" }}>{o.quoi}</small>
            </span>
            <strong>{o.prix}</strong>
          </label>
        ))}
        {!pros && (<label style={carte(offre === "autre")} data-offre="autre">
          <input type="radio" name="offre" value="autre" checked={offre === "autre"} onChange={() => setOffre("autre")} style={{ accentColor: "#c2185b" }} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <strong>Un autre nombre</strong>
            <br />
            <small style={{ color: "#555" }}>De 1 à {creditsMax} crédits</small>
          </span>
          <input name="autre" inputMode="numeric" value={autre} aria-label="Nombre de crédits" onFocus={() => setOffre("autre")} onChange={(e) => (setOffre("autre"), setAutre(e.target.value.replace(/\D/g, "").slice(0, 3)))} style={{ ...champ, width: 70, marginTop: 0, textAlign: "center" }} data-autre />
          <strong style={{ minWidth: 52, textAlign: "right" }}>{libre ? enEuros(libre) : ""}</strong>
        </label>)}
      </fieldset>
      <label>
        Pour qui ? (facultatif)
        <input name="pour" maxLength={60} style={champ} data-pour />
      </label>
      <label>
        Combien ?
        <input name="combien" type="number" min={plusieurs ? 2 : 1} max={plafond} value={combien} onChange={(e) => setCombien(e.target.value)} style={champ} data-combien />
      </label>
      {!pros && offre === "trio" && (
        <label style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 10, minHeight: 44, cursor: "pointer" }}>
          <input type="checkbox" name="plusieurs" checked={coche} onChange={(e) => (setCoche(e.target.checked), setCombien(e.target.checked ? "30" : "1"))} style={{ width: 20, height: 20, accentColor: "#c2185b" }} data-plusieurs />
          Un seul code pour plusieurs personnes
        </label>
      )}
      <p style={{ gridColumn: "1 / -1", margin: 0, color: "#555", lineHeight: 1.45 }} data-cout>
        {pret ? `${plusieurs ? `Les ${n} premières personnes auront leur trio. Si toutes s’en servent, il te coûte` : n > 1 ? `Ces ${n} codes te coûtent` : "Ce code te coûte"} ${pros ? coutPro(offre as OffrePro, n) : coutEnMots(credits, coutTrio, n)}. Rien tant qu’on ne s’en sert pas.` : `Écris un nombre de 1 à ${creditsMax}.`}
      </p>
      <Creer pret={pret} />
    </form>
  );
}

/** 🎁 Le trio pour ceux d'avant. */
export function OffrirLeTrio() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} style={{ ...rose, minHeight: 48, opacity: pending ? 0.6 : 1 }} data-offrir-trios>
      {pending ? "Un instant…" : "Leur offrir"}
    </button>
  );
}

const messagePro = (code: string, pro: OffrePro) => `Je t’offre ${OFFRES_PRO[pro].offert} (${OFFRES_PRO[pro].prix}).${pro === "mois" ? " Rien ne sera prélevé à la fin." : ""} Ouvre ta série sur https://pro.clikme.fr, puis Compte, « J’ai un code ». Ton code, valable une seule fois : ${code}`;

/** Le message prêt à envoyer : son lien a déjà le code dedans. */
export function Envoyer({ code, credits = 0, pro, places }: { code: string; /** combien de personnes peuvent s'en servir (rien : une seule) */ places?: number; pro?: OffrePro; /** des crédits de film, à la place du trio */ credits?: number }) {
  const [copie, setCopie] = useState("");
  const copier = (quoi: string, mots: string) =>
    void navigator.clipboard.writeText(mots).then(
      () => {
        setCopie(quoi);
        window.setTimeout(() => setCopie(""), 2000);
      },
      () => window.prompt("À copier :", mots),
    );
  const clair = { ...rose, background: "#fff", color: "#c2185b", border: "1px solid #c2185b" };
  const texte = pro ? messagePro(code, pro) : credits ? `Je t’offre ${enCredits(credits)} (${enEuros(credits)}) pour tourner un film avec un ami sur ClikMe. Dans une conversation, touche le nuage, puis Film, « En acheter », et tape ton code (valable une seule fois) : ${code}` : `Je t’offre ton Mini-moi, ton Ange et ton Démon sur ClikMe : https://www.clikme.fr/m?code=${code}\nTon code, ${places ? `pour les ${places} premières personnes` : "valable une seule fois"} : ${code}`;
  return (
    <>
      <a href={`https://wa.me/?text=${encodeURIComponent(texte)}`} target="_blank" rel="noreferrer" style={{ ...rose, display: "inline-flex", alignItems: "center", textDecoration: "none" }} data-whatsapp>
        Envoyer par WhatsApp
      </a>
      <button type="button" style={clair} onClick={() => copier("code", code)} data-copier-code>
        {copie === "code" ? "Copié" : "Copier le code seul"}
      </button>
      <button type="button" style={clair} onClick={() => copier("message", texte)} data-copier>
        {copie === "message" ? "Copié" : "Copier le message"}
      </button>
    </>
  );
}
