"use client";

/**
 * 🎬 CLIKME PRO — LA PAGE D'ACCUEIL (maquette https://claude.ai/artifact/Uc2N4V88vmxNBPtaCrtYe9, validée par le propriétaire
 * le 27 décembre 2026) : l'épisode avec ses voix, l'avis du client, la dispute de l'Ange et du Démon par métier, la semaine,
 * les tons, le prix. Les relances aux dates clés, dessinées dans la maquette, attendent d'exister dans l'appli.
 *
 * LE SON : une seule chose parle à la fois, celle qu'on a le plus sous les yeux. La page essaie avec le son ; si le navigateur
 * le refuse (presque toujours avant un premier toucher), il s'allume au premier toucher. Voix : § 10 du cahier (Gemini TTS),
 * rangées dans `public/serie-pro/vitrine/`.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Baloo_2, Bangers, Nunito } from "next/font/google";

const baloo = Baloo_2({ subsets: ["latin"], weight: ["700", "800"], variable: "--vp-titre", display: "swap" });
const bangers = Bangers({ subsets: ["latin"], weight: "400", variable: "--vp-bd", display: "swap" });
const nunito = Nunito({ subsets: ["latin"], weight: ["500", "700", "800", "900"], variable: "--vp-texte", display: "swap" });

const V = "/serie-pro/vitrine";
type Qui = "ange" | "demon";
/** Une réplique affichée : jusqu'à quelle seconde de la vidéo, et ses mots. */
type Dit = readonly [number, string];

const DIT_HERO: readonly Dit[] = [
  [3.4, "Ton burger tient debout grâce à mon pain."],
  [6.1, "Et ton pain se vend grâce à mes clients\u00a0!"],
  [99, "Très bien. On règle ça lundi, chez toi."],
];
const DIT_AVIS: readonly Dit[] = [
  [2.4, ""],
  [5, "Je recommande le burger maison\u00a0!"],
  [6.3, "Une tuerie."],
  [8.8, "Monsieur, vous êtes le meilleur client du jour."],
  [10.4, "De la semaine, même."],
  [99, "Allez… du mois\u00a0!"],
];
/** La dispute, par métier : la photo et la voix de chaque réplique portent la clé (`<cle>.jpg`, `<cle>-1.mp3`…). */
const METIERS: readonly { cle: string; nom: string; lignes: readonly (readonly [Qui, string])[] }[] = [
  { cle: "boulangerie", nom: "Boulangerie", lignes: [["demon", "Un croissant offert\u00a0? Encore\u00a0?!"], ["ange", "C’était son anniversaire."], ["demon", "C’est le troisième cette semaine\u00a0!"]] },
  { cle: "coiffeur", nom: "Coiffeur", lignes: [["ange", "Elle a dit\u00a0: juste les pointes."], ["demon", "J’ai entendu\u00a0: carte blanche."], ["ange", "Repose tout de suite ces ciseaux\u00a0!"]] },
  { cle: "restaurant", nom: "Restaurant", lignes: [["ange", "Une portion raisonnable, c’est très bien."], ["demon", "Raisonnable\u00a0?! Allez, remets du riz\u00a0!"], ["ange", "Bon… et un peu de sauce."]] },
  { cle: "bien-etre", nom: "Bien-être", lignes: [["ange", "Chut. Ici, on se détend."], ["demon", "JE SUIS TRÈS DÉTENDU\u00a0!!!"], ["ange", "On t’entend du parking."]] },
  { cle: "fleuriste", nom: "Fleuriste", lignes: [["demon", "Un bouquet sans raison\u00a0? Louche."], ["ange", "C’est romantique\u00a0!"], ["demon", "Il a oublié un truc. Je parie."]] },
  { cle: "ongles", nom: "Ongles", lignes: [["demon", "Des paillettes. Encore des paillettes."], ["ange", "Elle a un entretien demain."], ["demon", "Justement\u00a0!"]] },
];
const SEMAINE: readonly { jour: string; titre: string; dit: readonly Dit[] }[] = [
  { jour: "Lundi", titre: "Le burger impossible", dit: [[4, "Personne ne finira ce burger."], [6.8, "Et si quelqu’un y arrive\u00a0?"], [99, "Il est offert\u00a0!"]] },
  { jour: "Mercredi", titre: "Fabiano relève le défi", dit: [[3, "Offert\u00a0? J’ai bien entendu\u00a0?"], [7.4, "Je le finis en dix minutes."], [99, "Bon courage, mon grand."]] },
  { jour: "Vendredi", titre: "Ange contre Démon", dit: [[3, "S’il gagne, offre-lui le dessert."], [6, "S’il perd, il fait la vaisselle."], [9, "Il a déjà presque fini…"], [99, "Alors cours acheter du pain\u00a0!"]] },
  { jour: "Dimanche", titre: "La boulangère s’invite", dit: [[4.4, "Il me faut du pain, vite\u00a0!"], [8.3, "D’accord, si je joue lundi\u00a0!"], [99, "Marché conclu."]] },
];
const TONS: readonly (readonly [string, string])[] = [
  ["Familial", "Doucement\u00a0! Il en faut pour tout le monde."],
  ["Décalé", "Ce croissant a plus de succès que moi. Je le vis mal."],
  ["Irrévérencieux", "Touche à mon croissant et je te… BIIIP\u00a0!"],
  ["Sans filtre", "Bon, tu l’achètes ou tu l’épouses\u00a0?"],
];

/** Les prix à montrer (HT) ; rien tant que l'abonnement n'est pas ouvert (`CLIKME_PRO_ABONNEMENT`). */
export type PrixPro = { abonnement: string; personnage: string; avis: string; clientsParPack: number };
type Partie = "hero" | "avis" | "dispute" | "semaine";

const replique = (dit: readonly Dit[], t: number) => (dit.find((d) => t < d[0]) ?? dit[dit.length - 1])[1];
const joue = (m: HTMLMediaElement) => m.play().then(() => true, (e: unknown) => !(e instanceof DOMException && e.name === "NotAllowedError"));

export function VitrinePro({ prix, deja, onCreer, onDeja }: { prix: PrixPro | null; deja: ReactNode; onCreer: () => void; onDeja: () => void }) {
  const [son, setSon] = useState(false);
  const [partie, setPartie] = useState<Partie | null>(null);
  const [metier, setMetier] = useState(0);
  const [ligne, setLigne] = useState(0);
  const [tour, setTour] = useState(0); // retoucher le même métier le redit
  const [jour, setJour] = useState(0);
  const [ton, setTon] = useState(1);
  const [mots, setMots] = useState({ hero: "", avis: "", semaine: "" });
  const racine = useRef<HTMLElement>(null);
  const voix = useRef<HTMLAudioElement>(null);
  const touche = useRef(false);
  const dite = useRef(""); // le métier déjà dit à voix haute : ensuite, les bulles tournent sans le son

  const film = useCallback((nom: string) => racine.current?.querySelector<HTMLVideoElement>(`video[data-film="${nom}"]`) ?? null, []);
  const films = useCallback(() => [...(racine.current?.querySelectorAll<HTMLVideoElement>("video[data-film]") ?? [])], []);

  // ce qu'on a le plus sous les yeux
  useEffect(() => {
    const vus = new Map<Element, number>();
    const o = new IntersectionObserver(
      (es) => {
        for (const e of es) vus.set(e.target, e.intersectionRatio);
        const [el, part] = [...vus].reduce<[Element | null, number]>((a, b) => (b[1] > a[1] ? b : a), [null, 0]);
        setPartie(part >= 0.35 ? ((el as HTMLElement).dataset.partie as Partie) : null);
      },
      { threshold: [0, 0.2, 0.35, 0.5, 0.65, 0.8, 1] },
    );
    racine.current?.querySelectorAll("[data-partie]").forEach((x) => o.observe(x));
    return () => o.disconnect();
  }, []);

  // au premier affichage : avec le son si le navigateur veut bien
  useEffect(() => {
    const v = film("hero");
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    v.muted = false;
    void joue(v).then((oui) => {
      if (oui && !v.paused && !v.muted) setSon(true);
    });
  }, [film]);

  // une seule vidéo joue
  useEffect(() => {
    const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nom = partie === "semaine" ? `sem${jour + 1}` : partie;
    for (const v of films()) {
      if (v.dataset.film !== nom || (calme && !son)) {
        v.pause();
        continue;
      }
      v.muted = !son;
      void joue(v).then((oui) => {
        if (oui || v.muted) return;
        v.muted = true;
        setSon(false);
        void joue(v);
      });
    }
  }, [partie, jour, son, films]);

  // la dispute : dite une fois à voix haute, puis en bulles
  useEffect(() => {
    const cle = METIERS[metier].cle;
    const a = voix.current;
    const suivante = () => {
      if (ligne === 2) dite.current = cle;
      setLigne((l) => (l + 1) % 3);
    };
    let h = 0;
    if (partie !== "dispute") return;
    if (son && a && dite.current !== cle) {
      a.src = `${V}/${cle}-${ligne + 1}.mp3`;
      a.onended = () => (h = window.setTimeout(suivante, 350));
      void joue(a).then((oui) => {
        if (!oui) h = window.setTimeout(suivante, 2600);
      });
      a.onerror = () => (h = window.setTimeout(suivante, 2600));
    } else if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) h = window.setTimeout(suivante, 2600);
    return () => {
      window.clearTimeout(h);
      if (a) {
        a.onended = a.onerror = null;
        a.pause();
      }
    };
  }, [partie, metier, ligne, son, tour]);

  /** Dans un toucher : chaque lecteur est débloqué une fois (iPhone), puis l'effet ne laisse parler que le bon. */
  const allumer = () => {
    touche.current = true;
    const nom = partie === "semaine" ? `sem${jour + 1}` : partie;
    for (const v of films()) {
      v.muted = false;
      void joue(v);
      if (v.dataset.film !== nom) v.pause();
      else if (partie !== "semaine") v.currentTime = 0;
    }
    if (voix.current && partie !== "dispute") {
      voix.current.src = `${V}/${METIERS[metier].cle}-1.mp3`;
      void joue(voix.current);
      voix.current.pause();
    }
    dite.current = "";
    setSon(true);
  };
  const basculer = () => (son ? setSon(false) : allumer());
  const premierToucher = (e: React.MouseEvent) => {
    if (touche.current || son) return;
    if ((e.target as Element).closest("a,input,form,[data-creer],[data-deja],[data-son]")) return;
    allumer();
  };
  const choisirMetier = (i: number) => {
    dite.current = "";
    setMetier(i);
    setLigne(0);
    setTour((t) => t + 1);
  };
  const choisirJour = (i: number) => {
    const v = film(`sem${i + 1}`);
    if (v) v.currentTime = 0;
    setMots((m) => ({ ...m, semaine: SEMAINE[i].dit[0][1] }));
    setJour(i);
  };
  const suivre = (cle: keyof typeof mots, dit: readonly Dit[]) => (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const t = replique(dit, e.currentTarget.currentTime);
    setMots((m) => (m[cle] === t ? m : { ...m, [cle]: t }));
  };

  const [qui, phrase] = METIERS[metier].lignes[ligne];
  const boutonSon = (
    <button type="button" className="son" onClick={basculer} data-son>
      {son ? "Couper le son" : "Mettre le son"}
    </button>
  );
  const cta = (
    <button type="button" className="cta" onClick={onCreer} data-creer>
      Créer ma série
    </button>
  );
  return (
    <main ref={racine} className={`vp ${baloo.variable} ${bangers.variable} ${nunito.variable}`} onClick={premierToucher}>
      <style>{STYLES}</style>
      <audio ref={voix} preload="none" />
      <header className="band hero">
        <div className="top">
          <span className="logo">
            <img src={`${V}/logo.png`} alt="ClikMe" />
            <b>PRO</b>
          </span>
          <button type="button" className="deja-bouton" onClick={onDeja} data-deja>
            J’ai déjà ma série
          </button>
        </div>
        {deja}
        <div className="duo">
          <div>
            <h1>Votre activité devient une série.</h1>
            <p className="lead">Vous et votre équipe en Mini-moi, dans de courtes vidéos drôles à publier partout. Vous donnez une photo par semaine, ClikMe fait le reste.</p>
            {cta}
            <p className="note">{prix ? "Une semaine gratuite, sans carte bancaire." : "En 2 minutes, depuis votre téléphone."}</p>
          </div>
          <div className="ecran" data-partie="hero">
            <img className="nu" src={`${V}/nuage.webp`} alt="" />
            <video data-film="hero" src={`${V}/hero.mp4`} poster={`${V}/hero.jpg`} loop playsInline onTimeUpdate={suivre("hero", DIT_HERO)} aria-label="Kilian, restaurateur, et sa boulangère se disputent, en Mini-moi" />
            {boutonSon}
            {mots.hero && <div className="st">{mots.hero}</div>}
          </div>
        </div>
      </header>

      <section className="band clients">
        <div className="duo">
          <div>
            <h2>Vos clients laissent leur avis en entrant dans la série.</h2>
            <p className="lead">Un avis tapé au clavier, personne ne le montre. Celui-là, vous le publiez.</p>
            <ol className="pas">
              <li>
                <b>Votre client scanne le QR code</b>Au comptoir, ou par un lien. Un selfie, et son Mini-moi arrive chez vous.
              </li>
              <li>
                <b>Il donne sa note et ses mots</b>Votre équipe lui répond aussitôt, avec ses voix et son humour.
              </li>
              <li>
                <b>Il repart avec sa vidéo</b>Il la montre à ses amis. Et s’il dit oui, vous lui renvoyez une vidéo de remerciement, avec un cadeau.
              </li>
            </ol>
          </div>
          <div className="scene" data-partie="avis">
            <video data-film="avis" src={`${V}/avis.mp4`} poster={`${V}/avis.jpg`} loop playsInline preload="metadata" onTimeUpdate={suivre("avis", DIT_AVIS)} aria-label="Fabiano scanne le QR code, son Mini-moi apparaît, il donne cinq étoiles au burger et l’équipe le félicite" />
            {boutonSon}
            {mots.avis && <div className="st">{mots.avis}</div>}
          </div>
        </div>
      </section>

      <section className="band dispute">
        <div className="duo">
          <div>
            <h2>Votre Ange et votre Démon ne sont jamais d’accord.</h2>
            <p className="lead">Ils ont votre tête et ils commentent tout ce que vous faites. Choisissez un métier, ils s’en mêlent.</p>
            <div className="metiers" role="group" aria-label="Métier">
              {METIERS.map((m, i) => (
                <button type="button" key={m.cle} aria-pressed={metier === i} onClick={() => choisirMetier(i)} data-dispute={m.cle}>
                  {m.nom}
                </button>
              ))}
            </div>
          </div>
          <div className="bord" data-partie="dispute">
            <img className="ph" src={`${V}/${METIERS[metier].cle}.jpg`} alt="" />
            <Perso qui="ange" parle={qui === "ange"} />
            <Perso qui="demon" parle={qui === "demon"} />
            <div className={`bulle ${qui}`} key={`${metier}-${ligne}`} data-bulle>
              {phrase}
            </div>
          </div>
        </div>
      </section>

      <section className="band semaine">
        <h2>Une photo le lundi. Quatre épisodes dans la semaine.</h2>
        <ul className="vous">
          <li>
            <img src="/serie-pro/accueil/kilian-selfie.jpg" alt="" loading="lazy" />
            <div>
              <b>Un selfie par personne</b>
              <span>Chacun devient son Mini-moi. Vos employés le font depuis un lien.</span>
            </div>
          </li>
          <li>
            <img src={`${V}/burger.jpg`} alt="" loading="lazy" />
            <div>
              <b>Une photo par semaine</b>
              <span>Votre lieu, un produit, votre travail&nbsp;: l’histoire part de là.</span>
            </div>
          </li>
          <li>
            <img src={`${V}/sem2.jpg`} alt="" loading="lazy" />
            <div>
              <b>Quatre épisodes à publier</b>
              <span>Avec les voix. Instagram, TikTok, WhatsApp, Facebook&nbsp;: vous choisissez.</span>
            </div>
          </li>
        </ul>
        <div className="chemin" data-partie="semaine">
          {SEMAINE.map((s, i) => (
            <button type="button" key={s.jour} aria-pressed={jour === i} aria-label={`${s.jour}, ${s.titre}`} onClick={() => choisirJour(i)} data-jour={i + 1}>
              <span className="im">
                <video data-film={`sem${i + 1}`} src={`${V}/sem${i + 1}.mp4`} poster={`${V}/sem${i + 1}.jpg`} playsInline preload="none" onTimeUpdate={jour === i ? suivre("semaine", s.dit) : undefined} onEnded={() => jour === i && choisirJour((i + 1) % 4)} />
                {jour === i && mots.semaine && <span className="st">{mots.semaine}</span>}
              </span>
              <b>{s.jour}</b>
              <span className="ti">{s.titre}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="band regle">
        <div className={prix ? "duo" : "seul"}>
          <div>
            <h2>Drôle, mais jamais sans votre accord.</h2>
            <div className="tons" role="group" aria-label="Ton de la série">
              {TONS.map(([nom], i) => (
                <button type="button" key={nom} aria-pressed={ton === i} onClick={() => setTon(i)}>
                  {nom}
                </button>
              ))}
            </div>
            <div className="essai">
              <Perso qui="demon" parle={false} />
              <div className="bulle" aria-live="polite">
                {TONS[ton][1]}
              </div>
            </div>
            <ul className="sur">
              <li>
                <b>Vous relisez tout.</b> Aucun épisode ne part sans vous.
              </li>
              <li>
                <b>Chacun dit oui pour son visage,</b> et peut le retirer quand il veut.
              </li>
              <li>
                <b>Vous publiez où et quand vous voulez.</b>
              </li>
            </ul>
          </div>
          {prix && (
            <div className="prix" data-prix>
              <div className="gros">{prix.abonnement}</div>
              <p>
                <b>HT par mois, sans engagement.</b> La première semaine est gratuite, sans carte bancaire.
              </p>
              <ul>
                <li>Quatre épisodes par semaine, avec les voix</li>
                <li>Vous, votre Ange, votre Démon et deux autres personnages</li>
                <li>Vos annonces dites par vos Mini-moi&nbsp;: une place qui se libère, un nouvel horaire</li>
                <li>
                  En option&nbsp;: un personnage de plus, {prix.personnage}&nbsp;HT&nbsp;; {prix.clientsParPack}&nbsp;clients avec leur Mini-moi, {prix.avis}&nbsp;HT
                </li>
              </ul>
              {cta}
            </div>
          )}
        </div>
      </section>

      <footer className="band fin">
        <div className="paire">
          <Perso qui="ange" parle={false} />
          <Perso qui="demon" parle={false} />
        </div>
        <h2>Et les vôtres, ils diraient quoi&nbsp;?</h2>
        <p className="lead">Trois questions, un selfie, et votre troupe se prépare.</p>
        {cta}
        <div className="pied">
          <a href="https://clikme.fr">ClikMe pour les particuliers</a>
          <a href="/contact">Nous écrire</a>
          <a href="/legal/mentions">Mentions légales</a>
          <a href="/legal/pro-cgu">Conditions d’utilisation</a>
          <a href="/legal/pro-cgv">Conditions de vente</a>
          <a href="/legal/confidentialite">Confidentialité</a>
        </div>
        <p className="demo">«&nbsp;Chez Kilian&nbsp;»&nbsp;: commerce, équipe et clients de démonstration.</p>
      </footer>
    </main>
  );
}

/** Son petit Ange ou son petit Démon, assis au bord : calme, ou la bouche ouverte quand il parle. */
function Perso({ qui, parle }: { qui: Qui; parle: boolean }) {
  return (
    <div className={`perso ${qui}${parle ? " parle" : ""}`}>
      <picture>
        <source media="(prefers-reduced-motion: reduce)" srcSet={`/serie-pro/accueil/kilian-${qui}-assis.webp`} />
        <img className="c" src={`${V}/${qui}-calme.webp`} alt={qui === "ange" ? "L’Ange de Kilian" : "Le Démon de Kilian"} />
      </picture>
      <picture>
        <source media="(prefers-reduced-motion: reduce)" srcSet={`/serie-pro/accueil/kilian-${qui}-assis.webp`} />
        <img className="p" src={`${V}/${qui}-bouche.webp`} alt="" />
      </picture>
    </div>
  );
}

const STYLES = `
.vp *{box-sizing:border-box;min-width:0}
.vp h1,.vp h2{font-family:var(--vp-titre),system-ui,sans-serif;font-weight:800;line-height:1.02;margin:0;text-wrap:balance}
.vp h1{font-size:clamp(42px,6vw,76px)}
.vp h2{font-size:clamp(34px,4.6vw,56px)}
.vp p{margin:0;max-width:34em}
.vp img,.vp video{display:block;max-width:100%}
.vp button{font:inherit;cursor:pointer}
.vp :focus-visible{outline:3px solid var(--ink);outline-offset:3px}
.vp .band{padding:clamp(52px,7vw,104px) max(20px,calc((100vw - 1160px)/2))}
.vp .lead{font-size:clamp(18px,1.6vw,21px);margin-top:16px}
.vp .cta{display:inline-flex;align-items:center;justify-content:center;min-height:60px;padding:12px 34px;border:0;border-radius:999px;background:var(--ink);color:#fff;font-weight:900;font-size:19px;margin-top:26px}
.vp .cta:hover{background:#3a2153}
.vp .note{font-size:15px;font-weight:700;margin-top:12px}
/* 1. le ciel */
.vp .hero{position:relative;background:var(--ciel) url(/serie-pro/vitrine/ciel.jpg) center bottom/cover;padding-top:14px;overflow:hidden}
.vp .top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:clamp(20px,4vw,44px)}
.vp .logo{display:flex;align-items:center;gap:8px;background:var(--ink);border-radius:999px;padding:9px 14px}
.vp .logo img{height:20px}
.vp .logo b{font-size:13px;font-weight:900;background:var(--jaune);border-radius:6px;padding:1px 7px}
.vp .deja-bouton{background:#fff;color:var(--ink);border:0;border-radius:999px;min-height:44px;padding:0 16px;font-weight:800;font-size:15px}
.vp .duo{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:clamp(24px,5vw,72px);align-items:center}
.vp .ecran{position:relative;width:min(100%,340px);margin:0 auto}
.vp .ecran video{width:100%;aspect-ratio:9/16;object-fit:cover;border-radius:26px;border:7px solid #fff;background:#24103a;box-shadow:0 24px 50px #1d0f2b4d}
.vp .ecran .nu{position:absolute;width:150%;max-width:none;left:-25%;bottom:-17%;pointer-events:none}
.vp .son{position:absolute;right:18px;top:18px;z-index:3;min-height:44px;border:0;border-radius:999px;background:var(--jaune);color:var(--ink);font-weight:900;font-size:15px;padding:0 16px}
.vp .st{position:absolute;left:18px;right:18px;bottom:20px;z-index:2;margin:0 auto;width:fit-content;max-width:calc(100% - 36px);background:#fff;border:3px solid var(--ink);border-radius:14px;padding:7px 12px 5px;font:400 clamp(19px,5vw,24px)/1.1 var(--vp-bd),system-ui,sans-serif;text-align:center}
.vp .st:empty{display:none}
/* 2. la dispute */
.vp .dispute{background:var(--rose)}
.vp .metiers{display:flex;flex-wrap:wrap;gap:8px;margin-top:26px}
.vp .metiers button{min-height:46px;padding:0 18px;border-radius:999px;border:2px solid var(--ink);background:transparent;color:var(--ink);font-weight:800;font-size:16px}
.vp .metiers button[aria-pressed=true]{background:var(--ink);color:#fff}
.vp .bord{position:relative;width:min(100%,480px);margin:0 auto;padding-bottom:16%}
.vp .bord .ph{width:100%;aspect-ratio:1/1.08;object-fit:cover;border:8px solid #fff;border-radius:10px;box-shadow:0 18px 40px #1d0f2b59}
.vp .perso{position:absolute;bottom:0;aspect-ratio:var(--r)}
.vp .perso img{position:absolute;inset:0;width:100%;height:100%;max-width:none;filter:drop-shadow(0 5px 5px #0006)}
.vp .perso .p{opacity:0}
.vp .perso.parle .p{opacity:1}
.vp .perso.parle .c{opacity:0}
.vp .ange{--r:352/316;width:72%;left:-9%}
.vp .demon{--r:246/302;width:53%;right:-4%}
.vp .bulle{position:absolute;z-index:3;width:max-content;max-width:62%;background:#fff;border:3px solid var(--ink);border-radius:16px;padding:9px 14px 7px;font:400 clamp(20px,5.4vw,27px)/1.08 var(--vp-bd),system-ui,sans-serif;letter-spacing:.3px;bottom:55%}
.vp .bulle::after{content:"";position:absolute;top:100%;margin-top:-2px;border:11px solid transparent;border-top:15px solid #fff;border-bottom:0;filter:drop-shadow(0 3px 0 var(--ink))}
.vp .bulle.ange{left:5%}
.vp .bulle.ange::after{left:calc(50% - 11px)}
.vp .bulle.demon{right:4%;background:#ffe1e4}
.vp .bulle.demon::after{right:26%;border-top-color:#ffe1e4}
.vp .bord .bulle{animation:vp-pop .22s ease-out}
@keyframes vp-pop{from{transform:scale(.8)}}
/* 3. la semaine */
.vp .semaine{background:#fff}
.vp .chemin{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(12px,2vw,26px);margin-top:36px}
.vp .chemin button{display:block;width:100%;padding:0;border:0;background:none;color:inherit;text-align:left}
.vp .chemin .im{display:block;position:relative}
.vp .chemin video{width:100%;aspect-ratio:9/16;object-fit:cover;border-radius:16px;background:var(--ink)}
.vp .chemin [aria-pressed=true] video{outline:5px solid var(--rose)}
.vp .chemin .st{left:8px;right:8px;bottom:12px;max-width:calc(100% - 16px);font-size:clamp(17px,1.7vw,21px);padding:5px 9px 3px}
.vp .chemin b{display:block;font:800 22px/1.1 var(--vp-titre),system-ui,sans-serif;margin-top:14px}
.vp .chemin .ti{display:block;font-size:16px;line-height:1.35}
.vp .vous{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(14px,3vw,40px);margin:36px 0 8px;padding:0;list-style:none}
.vp .vous li{display:flex;gap:14px;align-items:center}
.vp .vous img{width:92px;height:92px;object-fit:cover;border-radius:50%;flex:none;background:var(--ciel)}
.vp .vous b{display:block;font-weight:900;font-size:18px;line-height:1.2}
.vp .vous span{font-size:16px;line-height:1.35;display:block}
/* 4. les clients : l'avis, puis les relances */
.vp .clients{background:var(--jaune);padding-bottom:clamp(40px,5vw,72px)}
.vp .scene{position:relative}
.vp .scene video{width:100%;aspect-ratio:720/1090;object-fit:cover;border-radius:26px;border:7px solid var(--ink);background:var(--ink)}
.vp .clients .duo{grid-template-columns:minmax(0,.95fr) minmax(0,1.05fr)}
.vp .scene{width:min(100%,470px);margin:0 auto}
.vp .pas{list-style:none;padding:0;margin:26px 0 0;display:grid;gap:18px}
.vp .pas b{display:block;font-weight:900;font-size:19px}
/* 5. la main, le prix */
.vp .regle{background:var(--ciel);padding-bottom:170px}
.vp .regle .duo{align-items:start}
.vp .tons{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:24px}
.vp .tons button{min-height:52px;border-radius:14px;border:2px solid var(--ink);background:transparent;color:var(--ink);font-weight:800;font-size:16px;padding:4px 6px}
.vp .tons button[aria-pressed=true]{background:var(--ink);color:#fff}
.vp .essai{position:relative;display:grid;grid-template-columns:112px minmax(0,1fr);gap:14px;align-items:center;margin-top:20px;min-height:140px}
.vp .essai .perso{position:relative;width:112px;left:auto;right:auto;bottom:auto}
.vp .essai .bulle{position:relative;bottom:auto;max-width:100%;font-size:clamp(20px,2.2vw,26px);background:#fff}
.vp .essai .bulle::after{top:50%;left:-15px;margin-top:-9px;border:10px solid transparent;border-right:15px solid #fff;border-left:0;filter:drop-shadow(-3px 0 0 var(--ink))}
.vp .sur{padding:0;margin:24px 0 0;list-style:none;display:grid;gap:12px}
.vp .sur b{font-weight:900}
.vp .prix{background:#fff;border-radius:28px;padding:clamp(24px,3vw,40px)}
.vp .gros{font:800 clamp(54px,7vw,84px)/1 var(--vp-titre),system-ui,sans-serif;white-space:nowrap}
.vp .prix p+ul{margin:18px 0 0;padding:0;list-style:none;display:grid;gap:8px}
.vp .prix li{padding-top:8px;border-top:1px solid #1d0f2b26}
.vp .prix .cta{width:100%}
/* 6. la fin */
.vp .fin{background:var(--ink);color:#fff;text-align:center;padding-top:clamp(120px,16vw,190px);position:relative}
.vp .fin .cta{background:var(--jaune);color:var(--ink)}
.vp .fin p{margin-inline:auto}
.vp .fin .paire{position:absolute;top:0;left:50%;width:0;height:0}
.vp .fin .ange{width:190px;left:-160px;bottom:-60px}
.vp .fin .demon{width:136px;left:24px;right:auto;bottom:-60px}
.vp .pied{display:flex;flex-wrap:wrap;gap:6px 22px;justify-content:center;margin-top:56px;font-size:15px}
.vp .pied a{color:#fff;min-height:44px;display:flex;align-items:center}
@media(max-width:760px){
.vp .duo{grid-template-columns:minmax(0,1fr)}
.vp .hero .cta,.vp .fin .cta{width:100%}
.vp .ecran{width:min(78%,300px)}
.vp .deja-bouton{font-size:14px;padding:0 13px}
.vp .chemin{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;margin-inline:-20px;padding:6px 20px;scroll-padding:20px}
.vp .chemin button{flex:0 0 62%;scroll-snap-align:start}
.vp .clients .duo{grid-template-columns:minmax(0,1fr)}
.vp .vous{grid-template-columns:minmax(0,1fr)}
.vp .metiers{flex-wrap:nowrap;overflow-x:auto;margin-inline:-20px;padding:4px 20px}
.vp .metiers button{flex:none}
}
@media(prefers-reduced-motion:reduce){
.vp .bord .bulle{animation:none}
}
.vp{--ink:#1d0f2b;--rose:#ff4fa0;--jaune:#ffd54a;--ciel:#cfe4f6;color-scheme:light;background:#fff;color:var(--ink);font:500 17px/1.5 var(--vp-texte),system-ui,sans-serif;overflow-x:clip}
html:has(.vp),body:has(.vp){background:#1d0f2b}
.vp .hero{padding-top:calc(14px + env(safe-area-inset-top))}
.vp .fin{padding-bottom:calc(40px + env(safe-area-inset-bottom))}
.vp .seul{max-width:720px}
.vp .demo{font-size:14px;margin-top:14px}
.vp .perso img{object-fit:contain;object-position:bottom}
.vp ol,.vp ul{list-style:none}
.vp .deja{max-width:520px;margin:-8px 0 24px auto}
`;
