"use client";

/**
 * 🎬 CLIKME PRO — LA PAGE D'ARRIVÉE ET « CRÉER MA SÉRIE » (maquette https://claude.ai/artifact/WAAffWxUt1oh3Jt2gGsqju,
 * validée le 21 décembre 2026). L'accueil montré est `vitrine-pro.tsx` (27 décembre 2026) ; ici : trois questions (le nom du commerce, le métier, la ville), puis directement Ma série, au
 * selfie : ni comptoir, ni fantôme, ni fiche Google. Le lien privé est gardé par le téléphone (« J'ai déjà ma série »).
 */
import { useEffect, useState } from "react";
import { FAMILLES, type Famille } from "@/lib/direct/serie-pro-metiers";
import { VitrinePro, type PrixPro } from "./vitrine-pro";

const A = "/serie-pro/accueil";
const CLE_LIEN = "serie-pro-lien";
const versSerie = (slug: string, token: string, depart = false) =>
  `/autour-de-moi/assistante/serie?site=${encodeURIComponent(slug)}&k=${encodeURIComponent(token)}${depart ? "&depart=selfie" : ""}`;

function lienGarde(): { slug: string; token: string } | null {
  try {
    const l = JSON.parse(window.localStorage.getItem(CLE_LIEN) || "null") as { slug?: string; token?: string } | null;
    return l?.slug && l?.token ? { slug: l.slug, token: l.token } : null;
  } catch {
    return null;
  }
}

export function AccueilPro({ creer, prix }: { creer: boolean; prix: PrixPro | null }) {
  const [vue, setVue] = useState<"accueil" | "creer">(creer ? "creer" : "accueil");
  const [deja, setDeja] = useState(false);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [vue]);
  const aller = (v: typeof vue) => {
    setDeja(false);
    setVue(v);
  };
  const ouvrirDeja = () => {
    const l = lienGarde();
    if (l) window.location.href = versSerie(l.slug, l.token);
    else setDeja(true);
  };
  const aide = deja && (
    <div className="deja" role="status" data-deja-aide>
      Ouvrez le lien privé reçu en créant votre série (pro.clikme.fr/…), ou retrouvez-le dans l’onglet Compte de Ma série sur votre téléphone.
      <LienPerdu />
    </div>
  );
  if (vue === "accueil")
    return (
      <VitrinePro
        prix={prix}
        onCreer={() => aller("creer")}
        onDeja={ouvrirDeja}
        deja={
          aide && (
            <div className="ap ap-aide">
              <style>{STYLES}</style>
              {aide}
            </div>
          )
        }
      />
    );
  return (
    <main className="ap">
      <style>{STYLES}</style>
      <div className="haut">
        <button type="button" className="lien-doux" onClick={() => aller("accueil")}>
          ‹ Retour
        </button>
        <Logo />
      </div>
      {aide}
      <Creer onDeja={ouvrirDeja} />
    </main>
  );
}

function Logo() {
  return (
    <div className="logo">
      Clik<span>Me</span> <em>PRO</em>
    </div>
  );
}

/** 🔑 (24 décembre 2026) « Perdu ? » : le lien part par e-mail, seulement vers l'adresse enregistrée dans la série. */
function LienPerdu() {
  const [email, setEmail] = useState("");
  const [etat, setEtat] = useState<"" | "envoi" | "parti" | string>("");
  const valide = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  const envoyer = async () => {
    if (!valide || etat === "envoi") return;
    setEtat("envoi");
    try {
      const r = await fetch("/api/serie-pro/lien-perdu", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: email.trim() }) });
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      setEtat(r.ok ? "parti" : j.error || "Ça n’a pas marché. Réessayez.");
    } catch {
      setEtat("Pas de réseau. Réessayez.");
    }
  };
  if (etat === "parti")
    return (
      <p className="perdu-ok" data-lien-parti>
        ✉️ Si cette adresse est enregistrée dans une série, votre lien vient de partir. Pensez à regarder dans les indésirables.
      </p>
    );
  return (
    <form
      className="perdu"
      onSubmit={(e) => {
        e.preventDefault();
        void envoyer();
      }}
    >
      <b>Perdu ? On vous le renvoie par e-mail.</b>
      <input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="votre@adresse.fr" aria-label="Votre e-mail" data-perdu-email />
      <button type="submit" className="cta petit-cta" disabled={!valide || etat === "envoi"} data-perdu-envoyer>
        {etat === "envoi" ? "Envoi…" : "M’envoyer mon lien"}
      </button>
      {etat && etat !== "envoi" && <span className="erreur">{etat}</span>}
      <small>
        Il ne part qu’à l’adresse enregistrée dans votre série. Pas d’adresse enregistrée ? <a href="/contact">Écrivez-nous</a>.
      </small>
    </form>
  );
}

function Creer({ onDeja }: { onDeja: () => void }) {
  const [nom, setNom] = useState("");
  const [metier, setMetier] = useState("");
  const [famille, setFamille] = useState<Famille>("commerce");
  const [ville, setVille] = useState("");
  const [email, setEmail] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const pret = nom.trim().length >= 2 && metier.trim().length >= 2 && ville.trim().length >= 2;
  const envoyer = async () => {
    if (!pret || envoi) return;
    setEnvoi(true);
    setErreur("");
    try {
      // 🤝 venu par le lien d'un autre pro (« Fais venir un pro ») : pro.clikme.fr/?p=<son slug>
      const parrain = new URLSearchParams(window.location.search).get("p") || "";
      const r = await fetch("/api/serie-pro/creer", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ nom, metier, ville, ...(email.trim() ? { email: email.trim() } : {}), ...(parrain ? { parrain } : {}) }) });
      const j = (await r.json().catch(() => ({}))) as { slug?: string; token?: string; error?: string };
      if (!r.ok || !j.slug || !j.token) {
        setErreur(j.error || "Ça n’a pas marché. Réessayez.");
        setEnvoi(false);
        return;
      }
      try {
        window.localStorage.setItem(CLE_LIEN, JSON.stringify({ slug: j.slug, token: j.token }));
      } catch {
        /* (navigation privée : le lien reste dans Compte) */
      }
      window.location.href = versSerie(j.slug, j.token, true);
    } catch {
      setErreur("Pas de réseau. Réessayez.");
      setEnvoi(false);
    }
  };
  return (
    <form
      className="pad creer"
      onSubmit={(e) => {
        e.preventDefault();
        void envoyer();
      }}
    >
      <div className="ronds">
        <img src={`${A}/kilian-sourire.webp`} alt="" />
        <img src={`${A}/elodie-sourire.webp`} alt="" />
        <img src={`${A}/fabiano-rit.webp`} alt="" />
      </div>
      <h1 className="titre-creer">Créer ma série</h1>
      <p className="pitch">3 questions, et votre troupe se prépare.</p>
      <label htmlFor="ap-nom">Le nom de votre entreprise</label>
      <input id="ap-nom" name="nom" autoComplete="organization" value={nom} onChange={(e) => setNom(e.target.value)} maxLength={60} placeholder="Chez Kilian" />
      <label htmlFor="ap-metier">Votre métier</label>
      <input id="ap-metier" name="metier" value={metier} onChange={(e) => setMetier(e.target.value)} maxLength={40} placeholder="Boulangerie, hypnothérapeute, plombier…" />
      <div className="puces familles" role="tablist">
        {FAMILLES.map((f) => (
          <button type="button" role="tab" aria-selected={famille === f.cle} key={f.cle} className={famille === f.cle ? "on" : ""} onClick={() => setFamille(f.cle)} data-famille={f.cle}>
            {f.nom}
          </button>
        ))}
      </div>
      <div className="puces">
        {(FAMILLES.find((f) => f.cle === famille)?.metiers ?? []).map((m) => (
          <button type="button" key={m} className={metier === m ? "on" : ""} onClick={() => setMetier(m)} data-metier={m}>
            {m}
          </button>
        ))}
      </div>
      <label htmlFor="ap-ville">Votre ville</label>
      <input id="ap-ville" name="ville" autoComplete="address-level2" value={ville} onChange={(e) => setVille(e.target.value)} maxLength={60} placeholder="Lyon" />
      <label htmlFor="ap-email">
        Votre e-mail <span className="facultatif">(facultatif : pour retrouver votre lien si vous le perdez)</span>
      </label>
      <input id="ap-email" name="email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={180} placeholder="vous@adresse.fr" />
      {erreur && (
        <p className="erreur" role="alert">
          {erreur}
        </p>
      )}
      <button type="submit" className="cta" disabled={!pret || envoi} data-entrer>
        {envoi ? "On prépare votre série…" : "Entrer dans ma série"}
      </button>
      <p className="petit">Ensuite : votre selfie, et votre troupe est prête.</p>
      <button type="button" className="lien-rose" onClick={onDeja}>
        J’ai déjà ma série
      </button>
    </form>
  );
}

const STYLES = `
.ap{min-height:100vh;background:#0d0a1a;color:#f4f0ff;font-family:Inter,system-ui,-apple-system,sans-serif;max-width:480px;margin:0 auto;padding-bottom:calc(28px + env(safe-area-inset-bottom));box-sizing:border-box}
.ap *{box-sizing:border-box}
.ap .haut{display:flex;align-items:center;justify-content:space-between;padding:calc(10px + env(safe-area-inset-top)) 20px 10px}
.ap .logo{font-family:Poppins,system-ui,sans-serif;font-weight:900;font-size:20px}
.ap .logo span{color:#ff3d8b}
.ap .logo em{font-style:normal;font-size:12px;font-weight:800;color:#0d0a1a;background:#ffc83d;border-radius:6px;padding:2px 6px;vertical-align:3px}
.ap .lien-doux{background:none;border:0;color:#a79fc4;font:inherit;font-size:14px;font-weight:600;padding:12px 0;cursor:pointer}
.ap .lien-rose{display:block;width:100%;background:none;border:0;color:#ff3d8b;font:inherit;font-size:15px;font-weight:600;padding:14px 0;margin-top:18px;cursor:pointer}
.ap .deja{margin:0 16px 12px;background:#1a1430;border:1px solid #3a3060;border-radius:14px;padding:12px 14px;font-size:14px;line-height:1.45;color:#d9d2f2}
.ap .deja a{color:#ff3d8b}
.ap .perdu{display:grid;gap:8px;margin-top:10px}
.ap .perdu input{width:100%;background:#0d0a1a;border:1px solid #3a3060;border-radius:12px;padding:12px;font:inherit;font-size:16px;color:#f4f0ff}
.ap .perdu small{color:#a79fc4;font-size:12px}
.ap .perdu .petit-cta{margin:0;padding:12px;font-size:15px}
.ap .perdu-ok{margin:10px 0 0;color:#a7f3d0;font-weight:700}
.ap .facultatif{font-weight:500;color:#a79fc4;font-size:12px}
.ap .pad{padding:28px 20px 8px}
.ap h1{font-family:Poppins,system-ui,sans-serif;font-weight:900;font-size:38px;line-height:1.05;margin:0}
.ap h1.titre-creer{font-size:32px;margin-top:16px}
.ap h2{font-family:Poppins,system-ui,sans-serif;font-weight:800;font-size:22px;margin:0 0 14px}
.ap .pitch{font-size:17px;line-height:1.5;color:#d9d2f2;margin:14px 0 0}
.ap .creer .pitch{font-size:16px;margin:6px 0 22px}
.ap .cta{display:block;width:100%;margin-top:22px;font-family:Poppins,system-ui,sans-serif;font-weight:800;font-size:18px;color:#fff;background:linear-gradient(135deg,#ff3d8b,#a640ff);border:0;border-radius:16px;padding:18px;cursor:pointer;box-shadow:0 8px 28px #ff3d8b55}
.ap .cta:disabled{opacity:.45;cursor:default;box-shadow:none}
.ap .petit{font-size:14px;color:#a79fc4;text-align:center;margin:12px 0 0}
html:has(main.ap),body:has(main.ap){background:#0d0a1a}
@media (min-width:960px){
  .ap .creer{max-width:520px;margin:0 auto}
}
.ap.ap-aide{min-height:0;max-width:520px;margin:-12px 0 24px auto;padding:0;background:none}
.ap.ap-aide .deja{margin:0}
.ap .ronds{display:flex}
.ap .ronds img{width:64px;height:64px;border-radius:50%;object-fit:cover;background:#1a1430;border:2px solid #0d0a1a}
.ap .ronds img+img{margin-left:-14px}
.ap label{display:block;font-size:14px;font-weight:700;margin:0 0 6px}
.ap input{display:block;width:100%;font:inherit;font-size:17px;color:#f4f0ff;background:#1a1430;border:1px solid #3a3060;border-radius:14px;padding:14px;margin-bottom:18px}
.ap input::placeholder{color:#6f6790}
.ap input:focus{outline:2px solid #ff3d8b;outline-offset:1px}
.ap .puces{display:flex;flex-wrap:wrap;gap:8px;margin:-8px 0 18px}
.ap .puces button{font:inherit;font-size:14px;font-weight:600;border-radius:999px;padding:10px 14px;cursor:pointer;border:1px solid #3a3060;background:#1a1430;color:#f4f0ff}
.ap .puces button.on{border-color:#ff3d8b;background:#ff3d8b33}
.ap .puces.familles{margin:-8px 0 10px;gap:6px}
.ap .puces.familles button{font-size:12px;padding:6px 10px;color:#b9b0d8;background:transparent}
.ap .puces.familles button.on{color:#f4f0ff;background:#3a3060;border-color:#3a3060}
.ap .erreur{color:#ff8fb6;font-size:14px;margin:0 0 6px}
`;
