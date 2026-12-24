"use client";

/**
 * 🎬 CLIKME PRO — LA PAGE D'ARRIVÉE ET « CRÉER MA SÉRIE » (maquette https://claude.ai/artifact/WAAffWxUt1oh3Jt2gGsqju,
 * validée le 21 décembre 2026). Trois questions (le nom du commerce, le métier, la ville), puis directement Ma série, au
 * selfie : ni comptoir, ni fantôme, ni fiche Google. Le lien privé est gardé par le téléphone (« J'ai déjà ma série »).
 */
import { useEffect, useState } from "react";
import { FAMILLES, type Famille } from "@/lib/direct/serie-pro-metiers";

const A = "/serie-pro/accueil";
const CLE_LIEN = "serie-pro-lien";
const ETAPES = [
  { img: `${A}/kilian-selfie.jpg`, titre: "Un selfie par personne", texte: "Chacun devient son Mini-moi en 3D. Vos employés le font avec un simple lien." },
  { img: `${A}/j1.jpg`, titre: "Une photo par semaine", texte: "Votre lieu, votre travail, votre équipe : l’histoire de la semaine part de là." },
  { img: `${A}/j2.jpg`, titre: "4 épisodes prêts", texte: "Lundi, mercredi, vendredi, dimanche. Avec les voix, à partager partout." },
];
const SEMAINE = [
  { img: `${A}/j1.jpg`, jour: "Lundi" },
  { img: `${A}/j2.jpg`, jour: "Mercredi" },
  { img: `${A}/j3.jpg`, jour: "Vendredi" },
  { img: `${A}/j4.jpg`, jour: "Dimanche" },
];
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

export function AccueilPro({ creer }: { creer: boolean }) {
  const [vue, setVue] = useState<"accueil" | "creer">(creer ? "creer" : "accueil");
  const [deja, setDeja] = useState(false);
  useEffect(() => {
    window.scrollTo(0, 0);
    setDeja(false);
  }, [vue]);
  const ouvrirDeja = () => {
    const l = lienGarde();
    if (l) window.location.href = versSerie(l.slug, l.token);
    else setDeja(true);
  };
  return (
    <main className="ap">
      <style>{STYLES}</style>
      <div className="haut">
        {vue === "creer" ? (
          <button type="button" className="lien-doux" onClick={() => setVue("accueil")}>
            ‹ Retour
          </button>
        ) : (
          <Logo />
        )}
        {vue === "creer" ? (
          <Logo />
        ) : (
          <button type="button" className="lien-doux" onClick={ouvrirDeja} data-deja>
            J’ai déjà ma série
          </button>
        )}
      </div>
      {deja && (
        <div className="deja" role="status" data-deja-aide>
          Ouvrez le lien privé reçu en créant votre série (pro.clikme.fr/…), ou retrouvez-le dans l’onglet Compte de Ma série sur votre téléphone.
          <LienPerdu />
        </div>
      )}
      {vue === "accueil" ? <Accueil onCreer={() => setVue("creer")} /> : <Creer onDeja={ouvrirDeja} />}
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

function Accueil({ onCreer }: { onCreer: () => void }) {
  const [muet, setMuet] = useState(true);
  return (
    <div className="corps">
      <div className="colvideo">
      <div className="video">
        <video src={`${A}/j1.mp4`} poster={`${A}/j1.jpg`} autoPlay muted={muet} loop playsInline />
        <div className="etiquette">Chez Kilian · Épisode 1</div>
        <button type="button" className="son" aria-label={muet ? "Mettre le son" : "Couper le son"} onClick={() => setMuet(!muet)}>
          {muet ? "🔇" : "🔊"}
        </button>
      </div>
      <p className="legende">Un vrai épisode, fait avec une seule photo du café.</p>
      </div>
      <section className="pad">
        <h1>Votre activité devient une série.</h1>
        <p className="pitch">Votre équipe en Mini-moi, un petit Ange et un petit Démon qui commentent. Une photo par semaine, et 4 épisodes prêts à publier.</p>
        <button type="button" className="cta" onClick={onCreer} data-creer>
          Créer ma série
        </button>
        <p className="petit">En 2 minutes, depuis votre téléphone.</p>
      </section>
      <div className="bord">
        <img className="flotte" src={`${A}/kilian-ange-assis.webp`} alt="L’Ange de Kilian" />
        <img className="flotte" src={`${A}/kilian-demon-assis.webp`} alt="Le Démon de Kilian" style={{ animationDelay: ".6s" }} />
        <div className="bulle">« Encore un croissant offert ? Il va finir sur la paille. »</div>
      </div>
      <section className="pad">
        <h2>Comment ça marche</h2>
        {ETAPES.map((e) => (
          <div className="etape" key={e.titre}>
            <img src={e.img} alt="" />
            <div>
              <b>{e.titre}</b>
              <span>{e.texte}</span>
            </div>
          </div>
        ))}
      </section>
      <section className="pad">
        <h2>Une semaine chez Kilian</h2>
        <div className="semaine">
          {SEMAINE.map((j) => (
            <div key={j.jour}>
              <img src={j.img} alt="" />
              <span>{j.jour}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="pad">
        <div className="main">
          <b>Vous gardez la main</b>
          <span>Chaque épisode se relit avant de partir. Le ton se règle : Familial, Décalé, Irrévérencieux ou Sans filtre. Chaque employé donne son accord pour son Mini-moi, et peut le retirer.</span>
        </div>
        <button type="button" className="cta" onClick={onCreer}>
          Créer ma série
        </button>
        <p className="petit">« Chez Kilian » : commerce de démonstration.</p>
      </section>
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
.ap .video{position:relative;margin:0 16px;border-radius:22px;overflow:hidden;aspect-ratio:9/16;background:#1a1430}
.ap .video video{width:100%;height:100%;object-fit:cover;display:block}
.ap .etiquette{position:absolute;left:12px;top:12px;background:#0d0a1acc;border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700}
.ap .son{position:absolute;right:12px;bottom:12px;width:44px;height:44px;border-radius:50%;border:0;background:#0d0a1acc;color:#fff;font-size:18px;cursor:pointer}
.ap .legende{font-size:13px;color:#a79fc4;text-align:center;margin:8px 0 0}
.ap .pad{padding:28px 20px 8px}
.ap h1{font-family:Poppins,system-ui,sans-serif;font-weight:900;font-size:38px;line-height:1.05;margin:0}
.ap h1.titre-creer{font-size:32px;margin-top:16px}
.ap h2{font-family:Poppins,system-ui,sans-serif;font-weight:800;font-size:22px;margin:0 0 14px}
.ap .pitch{font-size:17px;line-height:1.5;color:#d9d2f2;margin:14px 0 0}
.ap .creer .pitch{font-size:16px;margin:6px 0 22px}
.ap .cta{display:block;width:100%;margin-top:22px;font-family:Poppins,system-ui,sans-serif;font-weight:800;font-size:18px;color:#fff;background:linear-gradient(135deg,#ff3d8b,#a640ff);border:0;border-radius:16px;padding:18px;cursor:pointer;box-shadow:0 8px 28px #ff3d8b55}
.ap .cta:disabled{opacity:.45;cursor:default;box-shadow:none}
.ap .petit{font-size:14px;color:#a79fc4;text-align:center;margin:12px 0 0}
.ap .bord{position:relative;margin:34px 16px 40px;height:250px;border-radius:20px;background:linear-gradient(180deg,#22183f,#140f28);overflow:visible}
.ap .bord::after{content:"";position:absolute;left:0;right:0;bottom:0;height:6px;border-radius:0 0 20px 20px;background:#ffc83d}
.ap .bord img{position:absolute;bottom:-26px;width:108px;height:auto;z-index:1}
.ap .bord img:first-of-type{left:22px}
.ap .bord img:nth-of-type(2){right:22px}
.ap .bulle{position:absolute;left:50%;top:16px;transform:translateX(-50%);width:78%;background:#fff;color:#1a1430;border-radius:16px;padding:10px 12px;font-size:14px;font-weight:700;line-height:1.35;text-align:center}
.ap .flotte{animation:flotte 1.6s ease-in-out infinite alternate}
@keyframes flotte{from{transform:translateY(6px)}to{transform:translateY(0)}}
@media (prefers-reduced-motion: reduce){.ap .flotte{animation:none}}
/* 🖥️ SUR ORDINATEUR (22 décembre 2026, le propriétaire : « la page pro n'est pas bonne en mode ordinateur » : une colonne de
   téléphone au milieu d'un fond beige). Le fond sombre couvre tout l'écran ; l'épisode reste à droite, collé pendant qu'on
   descend ; le texte, les étapes et la semaine se lisent à gauche. Le formulaire « Créer ma série » garde sa colonne. */
html:has(.ap),body:has(.ap){background:#0d0a1a}
@media (min-width:960px){
  .ap{max-width:1180px;padding-inline:32px}
  .ap .haut{padding-inline:0}
  .ap .corps{display:grid;grid-template-columns:minmax(0,1fr) min(400px,calc((100svh - 130px) * 9 / 16));column-gap:72px;align-items:start;padding-top:12px}
  .ap .colvideo{grid-column:2;grid-row:1 / span 6;position:sticky;top:20px}
  .ap .colvideo .video{margin:0}
  .ap .corps>*:not(.colvideo){grid-column:1}
  .ap .corps>.pad{padding-inline:0;max-width:620px}
  .ap .corps>.pad:first-of-type{padding-top:48px}
  .ap h1{font-size:56px}
  .ap .pitch{font-size:20px}
  .ap .cta{display:inline-block;width:auto;padding:18px 40px}
  .ap .corps .petit{text-align:left}
  .ap .bord{margin:40px 0 48px;max-width:620px}
  .ap .etape{padding:14px}
  .ap .etape img{width:80px;height:80px}
  .ap .creer{max-width:520px;margin:0 auto}
}
.ap .etape{display:flex;gap:14px;align-items:center;background:#1a1430;border-radius:16px;padding:12px;margin-top:10px}
.ap .etape img{width:64px;height:64px;border-radius:12px;object-fit:cover;flex:none}
.ap .etape b{display:block;font-size:16px}
.ap .etape span{display:block;font-size:14px;color:#a79fc4;line-height:1.4;margin-top:2px}
.ap .semaine{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.ap .semaine img{width:100%;aspect-ratio:9/16;object-fit:cover;border-radius:10px;display:block}
.ap .semaine span{display:block;font-size:12px;color:#a79fc4;text-align:center;margin-top:4px;font-weight:600}
.ap .main{background:#1a1430;border:1px solid #3a3060;border-radius:16px;padding:16px}
.ap .main b{display:block;font-size:17px;margin-bottom:6px}
.ap .main span{font-size:15px;line-height:1.5;color:#d9d2f2}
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
