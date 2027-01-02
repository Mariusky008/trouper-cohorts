"use client";

/** 🏃 L'ESSAI DE LA CHASSE, LES ÉCRANS : entrer, se retrouver, découvrir son rôle, jouer dehors, voir le film (`docs/univers/chasse.md`). */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ChevronLeft, Footprints, Hand, Mic, Share2, X, Zap } from "lucide-react";
import * as R from "@/lib/direct/chasse";
import { PERSOS, portraitDe, type Perso } from "@/lib/direct/chasse";
import { CAPS } from "@/lib/direct/chasse-ville";
import { Film } from "./film";
import { Micro } from "./micro";
import { enPleineChasse, lireGarde, Partie, PERDU_MS, souvenirs, type Joueur } from "./moteur";
import { Seul, SOUVENIRS_SEUL, VITESSE } from "./seul";
import { Ville } from "./ville";

const nouveauCode = () => {
  const lettres = "abcdefghjkmnpqrstuvwxyz23456789";
  return [...crypto.getRandomValues(new Uint8Array(10))].map((n) => lettres[n % lettres.length]).join("");
};
type Boussole = DeviceOrientationEvent & { webkitCompassHeading?: number };
type AvecPermission = { requestPermission?: () => Promise<string> };
const PLEIN = "w-full rounded-full bg-[#ffd23f] py-4 text-[17px] font-extrabold text-[#1b1028] disabled:opacity-45";

function Tete({ perso, taille = 48, className = "" }: { perso: string; taille?: number; className?: string }) {
  return (
    <span className={`block shrink-0 overflow-hidden rounded-full bg-[#2b1a3c] ${className}`} style={{ width: taille, height: taille }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={portraitDe(perso)} alt="" className="h-full w-full scale-[1.25] object-cover object-[50%_28%]" />
    </span>
  );
}

export function EssaiChasse({ code: recu }: { code: string | null }) {
  const [partie, setPartie] = useState<Partie | null>(null);
  const [micro, setMicro] = useState<Micro | null>(null);
  const [cap, setCap] = useState<number | null>(null);
  const [seul, setSeul] = useState<Seul | null>(null);
  const [amis, setAmis] = useState(false);
  const aFermer = useRef<(() => void)[]>([]);
  useEffect(() => {
    const f = aFermer.current;
    return () => f.forEach((x) => x());
  }, []);

  const entrer = async (prenom: string, perso: Perso, dire: (s: string) => void) => {
    // (dans le geste du doigt : le son, puis la boussole, que l'iPhone ne donne qu'à ce moment)
    const ctx = new AudioContext();
    void ctx.resume();
    const D = typeof DeviceOrientationEvent === "undefined" ? undefined : (DeviceOrientationEvent as unknown as AvecPermission);
    await D?.requestPermission?.().catch(() => "");
    let flux: MediaStream;
    try {
      flux = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true }, video: false });
    } catch {
      dire("Le micro est refusé. Autorise-le pour ce site, puis recommence : la Chasse se joue avec la voix.");
      void ctx.close();
      return;
    }
    const gps = await new Promise<string>((ok) => (navigator.geolocation ? navigator.geolocation.getCurrentPosition(() => ok(""), (e) => ok(e.code === 1 ? "La position est refusée. Autorise-la pour ce site, puis recommence." : ""), { enableHighAccuracy: true, timeout: 15_000 }) : ok("Ce téléphone ne donne pas sa position.")));
    if (gps) {
      dire(gps);
      flux.getTracks().forEach((t) => t.stop());
      void ctx.close();
      return;
    }
    const tourne = (e: Event) => {
      const o = e as Boussole;
      const c = o.webkitCompassHeading ?? (o.absolute && o.alpha !== null ? 360 - o.alpha : null);
      if (c !== null) setCap(Math.round(c / 5) * 5);
    };
    window.addEventListener("deviceorientationabsolute", tourne);
    window.addEventListener("deviceorientation", tourne);
    const code = recu ?? nouveauCode();
    if (!recu) window.history.replaceState(null, "", `?s=${code}`);
    const p = await Partie.entrer(code, { prenom, perso }, !recu, ctx);
    const m = new Micro(flux, ctx);
    aFermer.current.push(() => {
      p.fermer();
      m.fermer();
      window.removeEventListener("deviceorientationabsolute", tourne);
      window.removeEventListener("deviceorientation", tourne);
      void ctx.close();
    });
    setMicro(m);
    setPartie(p);
  };
  const jouerSeul = (perso: Perso) => {
    const ctx = seul?.moi.ctx ?? new AudioContext();
    void ctx.resume();
    seul?.fermer();
    const s = new Seul(perso, ctx, roleSuivant());
    aFermer.current.push(() => s.fermer());
    setSeul(s);
  };
  if (seul) return <Jeu key={seul.moi.moi.id} partie={seul.moi} seul={seul} micro={null} cap={null} encore={() => jouerSeul(seul.moi.moi.perso as Perso)} />;
  if (!recu && !amis) return <Accueil jouer={jouerSeul} amis={() => setAmis(true)} />;
  if (!partie || !micro) return <Entree retour={recu ? undefined : () => setAmis(false)} recu={recu} entrer={entrer} />;
  return <Jeu partie={partie} micro={micro} cap={cap} />;
}

/** Un rôle après l'autre : d'abord la proie, le plus simple à comprendre. */
function roleSuivant(): "proie" | "chasseur" | "taupe" {
  const ordre = ["proie", "chasseur", "taupe"] as const;
  let n = 0;
  try {
    n = Number(localStorage.getItem("clikme-chasse-role") ?? 0) || 0;
    localStorage.setItem("clikme-chasse-role", String(n + 1));
  } catch {
    // (mémoire refusée : on recommence par la proie)
  }
  return ordre[n % 3];
}

function Accueil({ jouer, amis }: { jouer: (perso: Perso) => void; amis: () => void }) {
  const [perso, setPerso] = useState<Perso>("jean");
  return (
    <main className="relative flex min-h-dvh flex-col justify-end overflow-hidden bg-[#120a1c] text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={portraitDe(perso)} alt="" className="absolute inset-x-0 top-0 h-[70%] w-full object-cover object-[50%_22%] lg:inset-y-0 lg:left-auto lg:right-0 lg:h-full lg:w-1/2" />
      <div className="relative bg-gradient-to-t from-[#120a1c] via-[#120a1c] via-70% to-transparent px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-32 lg:flex lg:min-h-dvh lg:w-[55%] lg:flex-col lg:justify-center lg:bg-gradient-to-r lg:px-16 lg:pt-10">
        <div className="mx-auto w-full max-w-md lg:mx-0">
          <h1 className="text-[3rem] font-extrabold leading-none">La Chasse</h1>
          <p className="mt-3 text-pretty text-[17px] leading-snug text-white/85">Une proie, trois chasseurs, et l’un d’eux ment. Dans quel camp seras-tu ?</p>
          <div role="radiogroup" aria-label="Ton Mini-moi" className="mt-5 grid grid-cols-5 gap-2">
            {PERSOS.map((p) => (
              <button key={p.id} type="button" role="radio" aria-checked={perso === p.id} aria-label={p.nom} onClick={() => setPerso(p.id)} className={`aspect-[3/4] overflow-hidden rounded-2xl ${perso === p.id ? "shadow-[0_0_0_3px_#ffd23f]" : "opacity-65"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={portraitDe(p.id)} alt="" className="h-full w-full object-cover object-[50%_25%]" />
              </button>
            ))}
          </div>
          <button type="button" onClick={() => jouer(perso)} className={`mt-5 ${PLEIN}`} data-seul>Jouer seul, maintenant</button>
          <p className="mt-2 text-center text-[14px] leading-snug text-white/70">Trois minutes, sans sortir. Les Mini-moi jouent les autres.</p>
          <button type="button" onClick={amis} className="mt-3 w-full rounded-full bg-white/12 py-3.5 text-[16px] font-bold" data-amis>Avec mes amis, dehors</button>
        </div>
      </div>
    </main>
  );
}

const sansEffet = () => () => undefined;
function Entree({ recu, entrer, retour }: { retour?: () => void; recu: string | null; entrer: (prenom: string, perso: Perso, dire: (s: string) => void) => Promise<void> }) {
  // (le téléphone a rechargé la page en pleine partie : on revient sous le même nom)
  const brut = useSyncExternalStore(sansEffet, () => (recu && lireGarde(recu) ? (enPleineChasse(lireGarde(recu)) ? "joue" : "oui") : ""), () => "");
  const garde = useMemo(() => (brut && recu ? lireGarde(recu) : null), [brut, recu]);
  const [prenom, setPrenom] = useState("");
  const [perso, setPerso] = useState<Perso>(recu ? "elodie" : "jean");
  const [accord, setAccord] = useState(false);
  const [souci, setSouci] = useState("");
  const [ouvre, setOuvre] = useState(false);
  const pret = garde ? true : prenom.trim().length > 0 && accord;
  const aller = async () => {
    setOuvre(true);
    setSouci("");
    await entrer(garde?.prenom ?? prenom.trim(), (garde?.perso as Perso | undefined) ?? perso, setSouci);
    setOuvre(false);
  };
  return (
    <main className="flex min-h-dvh flex-col items-center bg-[#120a1c] px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-[calc(env(safe-area-inset-top)+1.75rem)] text-white">
      <div className="w-full max-w-md">
        {retour && (
          <button type="button" onClick={retour} className="-ml-2 mb-3 flex items-center gap-1 py-2 text-[15px] font-bold text-white/80">
            <ChevronLeft size={20} aria-hidden /> Retour
          </button>
        )}
        <h1 className="text-balance text-[2rem] font-extrabold leading-[1.05]">{garde ? (brut === "joue" ? "La partie continue" : "On en refait une ?") : recu ? "Tes amis t’attendent pour la Chasse" : "La Chasse, entre amis, dehors"}</h1>
        {garde ? (
          <p className="mt-3 text-[16px] leading-snug text-white/80">{brut === "joue" ? "Ta page s’est rechargée. Reprends ta place" : "Retrouvez-vous au même endroit"}, {garde.prenom}.</p>
        ) : (
          <>
            <p className="mt-3 text-pretty text-[16px] leading-snug text-white/80">Le sort désigne une proie. Les autres la cherchent pendant un quart d’heure, à trois cents mètres autour. À partir de quatre, l’un des chasseurs ment.</p>
            <label className="mt-6 block text-[14px] font-bold" htmlFor="prenom">Ton prénom</label>
            <input id="prenom" value={prenom} onChange={(e) => setPrenom(e.target.value.slice(0, 16))} autoComplete="given-name" className="mt-1.5 w-full rounded-2xl bg-white/10 px-4 py-3.5 text-[17px] font-semibold outline-offset-2" />
            <div role="radiogroup" aria-label="Ton Mini-moi" className="mt-5 grid grid-cols-5 gap-2">
              {PERSOS.map((p) => (
                <button key={p.id} type="button" role="radio" aria-checked={perso === p.id} aria-label={p.nom} onClick={() => setPerso(p.id)} className={`aspect-[3/4] overflow-hidden rounded-2xl ${perso === p.id ? "shadow-[0_0_0_3px_#ffd23f]" : "opacity-65"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={portraitDe(p.id)} alt="" className="h-full w-full object-cover object-[50%_25%]" />
                </button>
              ))}
            </div>
            <label className="mt-6 flex items-start gap-3 rounded-2xl bg-white/[.07] p-4 text-[15px] leading-snug">
              <input type="checkbox" checked={accord} onChange={(e) => setAccord(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#ffd23f]" />
              <span>J’ai 18 ans ou plus. Pendant la partie, j’accepte que mes amis entendent mes messages et voient ma position quand le jeu la montre. Rien n’est gardé sur un serveur.</span>
            </label>
            <p className="mt-4 text-[14px] leading-snug text-white/70">On marche, on regarde avant de traverser, on n’entre nulle part. N’importe qui peut arrêter la partie à tout moment.</p>
          </>
        )}
        {souci && <p role="alert" className="mt-4 text-[15px] font-semibold text-[#ffb4a8]">{souci}</p>}
        <button type="button" disabled={!pret || ouvre} onClick={() => void aller()} className={`mt-6 ${PLEIN}`} data-entrer>
          {ouvre ? "On ouvre le micro et la position…" : brut === "joue" ? "Reprendre" : garde ? "Je rejoue" : recu ? "Rejoindre" : "Ouvrir la Chasse"}
        </button>
      </div>
    </main>
  );
}

function bip(ctx: AudioContext, notes: [number, number, number][], force = 0.25) {
  for (const [f, a, d] of notes) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(force, ctx.currentTime + a);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + a + d);
    o.connect(g).connect(ctx.destination);
    o.start(ctx.currentTime + a);
    o.stop(ctx.currentTime + a + d);
  }
}

function Jeu({ partie: p, seul, micro, cap, encore }: { partie: Partie; seul?: Seul; micro: Micro | null; cap: number | null; encore?: () => void }) {
  const version = useSyncExternalStore(p.abonner, p.lireVersion, () => 0);
  const [vuRole, setVuRole] = useState(() => p.jeu !== null);
  // l'écran reste allumé : verrouillé, le téléphone ne donne plus sa position
  useEffect(() => {
    let v: WakeLockSentinel | null = null;
    const garder = async () => {
      if (document.hidden) return;
      void p.ctx.resume();
      v = (await navigator.wakeLock?.request("screen").catch(() => null)) ?? null;
    };
    void garder();
    document.addEventListener("visibilitychange", garder);
    return () => {
      document.removeEventListener("visibilitychange", garder);
      void v?.release();
    };
  }, [p]);
  const derniere = p.nouvelles.at(-1);
  useEffect(() => {
    if (derniere?.grave) bip(p.ctx, [[196, 0, 1.2], [294, 0.18, 1.2], [392, 0.36, 1.6]]);
  }, [derniere?.id, derniere?.grave, p]);
  useEffect(() => {
    if (!p.coeur) return;
    const t = window.setInterval(() => {
      bip(p.ctx, [[58, 0, 0.16], [52, 0.24, 0.2]], 0.6);
      navigator.vibrate?.([45, 120, 45]);
    }, 1100);
    return () => window.clearInterval(t);
  }, [p, p.coeur]);

  if (p.issue) return <Fin p={p} version={version} encore={encore} />;
  if (!p.jeu) return seul ? <main className="min-h-dvh bg-[#120a1c]" /> : <Salle p={p} />;
  if (!vuRole)
    return (
      <Role
        p={p}
        seul={Boolean(seul)}
        suite={() => {
          setVuRole(true);
          if (seul) seul.attendre(false);
        }}
      />
    );
  return <Rue p={p} seul={seul} micro={micro} cap={cap} />;
}

function Salle({ p }: { p: Partie }) {
  const [mot, setMot] = useState("");
  const la = p.ceuxLa();
  const gens: (Joueur & { gps: boolean })[] = [{ ...p.moi, gps: (p.precision ?? 999) <= 50 }, ...la];
  const tous = gens.length >= R.JOUEURS_MIN && gens.length <= R.JOUEURS_MAX;
  const gps = gens.every((g) => g.gps);
  const memoire = R.rappels(souvenirs(), p.moi.prenom, gens.map((g) => g.prenom));
  const lien = `${window.location.origin}/essai-chasse?s=${p.code}`;
  const envoyer = async () => {
    try {
      if (navigator.share) return await navigator.share({ text: "On fait une Chasse ? Rejoins-moi :", url: lien });
      await navigator.clipboard.writeText(lien);
      setMot("Lien copié.");
    } catch {
      // (partage refermé)
    }
  };
  return (
    <main className="flex min-h-dvh flex-col items-center bg-[#120a1c] px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-[calc(env(safe-area-inset-top)+1.75rem)] text-white">
      <div className="flex w-full max-w-md flex-1 flex-col">
        <h1 className="text-balance text-[1.75rem] font-extrabold leading-tight">{gens.length < R.JOUEURS_MIN ? "Il faut être au moins trois" : gens.length < 4 ? "À quatre, il y a une taupe" : "Vous êtes prêts"}</h1>
        {memoire.map((m) => (
          <p key={m} className="mt-2 text-[16px] font-semibold text-[#ffd23f]" data-rappel>{m}</p>
        ))}
        <ul className="mt-6 space-y-3">
          {gens.map((g) => (
            <li key={g.id} className="flex items-center gap-3.5">
              <Tete perso={g.perso} taille={60} />
              <span className="text-[18px] font-bold">{g.prenom}</span>
              <span className={`ml-auto text-[14px] ${g.gps ? "text-white/70" : "text-[#ffb46b]"}`}>{g.gps ? "Position trouvée" : "Cherche sa position"}</span>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => void envoyer()} className="mt-5 flex items-center justify-center gap-2 rounded-full bg-white/12 py-3.5 text-[16px] font-bold">
          <Share2 size={18} aria-hidden /> Inviter par un lien
        </button>
        {mot && <p role="status" className="mt-2 text-center text-[14px] text-white/75">{mot}</p>}
        {p.souciGps && <p role="alert" className="mt-4 text-[15px] font-semibold text-[#ffb4a8]">{p.souciGps}</p>}
        {!p.relie && <p role="status" className="mt-4 text-[15px] text-[#ffb46b]">On se connecte…</p>}
        <div className="mt-auto pt-8">
          <p className="mb-4 text-pretty text-[15px] leading-snug text-white/75">Mettez-vous tous au même endroit, dehors, à ciel ouvert. Gardez l’écran allumé pendant toute la partie.</p>
          {p.chef ? (
            <button type="button" disabled={!tous || !gps} onClick={() => p.lancer()} className={PLEIN} data-lancer>
              {!tous ? (gens.length > R.JOUEURS_MAX ? "Six joueurs au plus" : "On attend tes amis") : gps ? "Tirer au sort" : "On attend toutes les positions"}
            </button>
          ) : (
            <p className="text-center text-[16px] font-bold">Celui qui a invité lance la partie.</p>
          )}
        </div>
      </div>
    </main>
  );
}

function Role({ p, suite, seul }: { p: Partie; suite: () => void; seul: boolean }) {
  const [montre, setMontre] = useState(seul);
  const memoire = seul && p.jeu ? R.rappels(souvenirs(SOUVENIRS_SEUL), p.moi.prenom, p.jeu.joueurs.map((j) => j.prenom)) : [];
  const proie = p.nom(p.jeu?.proie);
  const dit = {
    proie: { titre: "La proie, c’est toi", texte: `${seul ? "Disparais avant qu’ils partent, puis tiens trois minutes" : "Tu as deux minutes pour disparaître. Tiens un quart d’heure"} sans sortir du cercle.${p.jeu?.yATaupe ? ` ${p.nom(p.jeu.taupe)} est la taupe : chez les chasseurs, mais avec toi.` : ""}`, fond: "#5b1230", qui: p.moi.perso },
    taupe: { titre: "Tu es la taupe", texte: `Les autres te croient chasseur. En vrai, tu es avec ${proie}. Mens-leur, envoie-les ailleurs, et ne te fais pas prendre.`, fond: "#38176b", qui: p.moi.perso },
    chasseur: { titre: `Trouvez ${proie}`, texte: `${seul ? `${proie} part devant. De temps en temps, la ville s’allume et vous montre sa position.` : `${proie} part devant pendant deux minutes. La ville vous montre sa position toutes les trois minutes.`}${p.jeu?.yATaupe ? " Attention : l’un de vous ment." : ""}`, fond: "#5a3210", qui: p.joueur(p.jeu?.proie)?.perso ?? "" },
  }[p.role ?? "chasseur"];
  if (!montre)
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-[#120a1c] px-7 text-center text-white">
        <h1 className="text-balance text-[2rem] font-extrabold leading-tight">Cache ton écran aux autres</h1>
        <button type="button" onClick={() => setMontre(true)} className={`${PLEIN} max-w-xs`} data-voir-role>Voir qui je suis</button>
      </main>
    );
  return (
    <main className="relative flex min-h-dvh flex-col justify-end overflow-hidden text-white" style={{ background: dit.fond }} data-role={p.role}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={portraitDe(dit.qui)} alt="" className="absolute inset-0 h-[74%] w-full object-cover object-[50%_18%] lg:left-auto lg:right-0 lg:h-full lg:w-1/2" />
      <div className="relative w-full px-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-40 lg:flex lg:min-h-dvh lg:w-1/2 lg:flex-col lg:justify-center lg:px-16 lg:pt-6" style={{ background: `linear-gradient(transparent, ${dit.fond} 42%)` }}>
        <h1 className="text-balance text-[2.4rem] font-extrabold leading-none">{dit.titre}</h1>
        {memoire.map((x) => <p key={x} className="mt-2 text-[16px] font-bold text-[#ffd23f]" data-rappel>{x}</p>)}
        <p className="mt-3 text-pretty text-[17px] leading-snug text-white/90">{dit.texte}</p>
        {seul && <p className="mt-2 text-[15px] font-semibold text-white/80">Touche une rue pour y aller.</p>}
        <button type="button" onClick={suite} className={`mt-6 ${PLEIN}`} data-partir>C’est parti</button>
      </div>
    </main>
  );
}

function Rue({ p, seul, micro, cap }: { p: Partie; seul?: Seul; micro: Micro | null; cap: number | null }) {
  const s = p.temps();
  /** (seul, tout va plus vite : on compte le temps de la personne, pas celui de la partie) */
  const montre = (x: number) => R.montre(x / (seul ? VITESSE : 1));
  const [ecrit, setEcrit] = useState<string | null>(null);
  const [accuse, setAccuse] = useState(false);
  const [stop, setStop] = useState(false);
  const [court, setCourt] = useState(false);
  const [bas, setBas] = useState(false);
  // (seul, la ville s'arrête pendant qu'on lit ou qu'on écrit)
  const lit = accuse || stop || ecrit !== null;
  useEffect(() => {
    if (seul) seul.attendre(lit);
  }, [seul, lit]);
  const jeu = p.jeu;
  const role = p.role;
  if (!jeu || !role) return null;
  const proie = p.nom(jeu.proie);
  const avance = s < R.AVANCE;
  const ville = R.villeAllumee(s);
  const suivante = R.prochaineVille(s);
  const vue = p.vueProie;
  const age = vue ? (p.la - vue.le) / 1000 : Infinity;
  const ici = p.ici;
  const voitProie = role !== "proie" && vue && age < 90 && !p.eteints;
  const hors = ici && Math.hypot(ici.x, ici.y) > R.rayonA(s);
  const absents = jeu.joueurs.filter((j) => j.id !== p.moi.id && p.la - (p.presents.get(j.id)?.vu ?? jeu.t0) > PERDU_MS).map((j) => j.prenom);
  const caches = jeu.joueurs.filter((j) => j.id !== p.moi.id && !absents.includes(j.prenom) && p.presents.get(j.id)?.cache).map((j) => j.prenom);
  const derniere = p.nouvelles.at(-1);
  const etat =
    role === "proie"
      ? p.onMeVoit
        ? { ville: "La ville s’allume : ils te voient", court: "Tu cours : ils te voient", dehors: "Reviens dans le cercle : ils te voient", immobile: "Bouge : ils te voient", taupe: "Ta taupe est démasquée : ils te voient" }[p.onMeVoit]
        : avance
          ? "Disparais. Ils partent bientôt."
          : p.coeur
            ? "Quelqu’un est tout près"
            : "Personne ne te voit"
      : p.eteints
        ? `Téléphone éteint encore ${montre(p.eteintsJusque - s)}`
        : p.onMeVoit
          ? `Tu cours : ${proie} te voit`
          : avance
            ? `${proie} prend de l’avance`
            : voitProie && ici && vue
              ? `${proie}, à ${Math.round(R.ecart(ici, vue) / 5) * 5} m${cap !== null ? `, ${R.vers(R.cap(ici, vue), cap)}` : ""}${age > 6 ? `, il y a ${Math.round(age / (seul ? VITESSE : 1))} s` : ""}`
              : `${proie} est dans le cercle`;
  const rouge = Boolean(p.onMeVoit) || hors;
  const autres = p.chasseurs.filter((j) => j.id !== p.moi.id);
  return (
    <main className={`relative flex h-dvh select-none flex-col overflow-hidden text-white transition-colors duration-500 ${ville ? "bg-[#4a2a0c]" : rouge ? "bg-[#4a0f1f]" : "bg-[#120a1c]"}`} data-jeu={role} data-vu={p.onMeVoit ?? ""}>
      {seul && <Ville seul={seul} p={p} />}
      <div className={seul ? "pointer-events-none relative bg-gradient-to-b from-[#120a1c]/95 via-[#120a1c]/70 to-transparent pb-10" : ""}>
      <header className="flex items-start gap-3 px-5 pt-[calc(env(safe-area-inset-top)+.9rem)]">
        <div>
          <p className="text-[2.6rem] font-extrabold leading-none tabular-nums" data-reste>{montre(avance && role !== "proie" ? R.AVANCE - s : R.DUREE - s)}</p>
          <p className="mt-1 text-[14px] text-white/75">{avance ? (role === "proie" ? `Ils partent dans ${montre(R.AVANCE - s)}` : "avant de partir") : suivante ? `La ville s’allume dans ${montre(suivante - s)}` : "Dernière minute"}</p>
        </div>
        <button type="button" onClick={() => setStop(true)} className="pointer-events-auto ml-auto flex items-center gap-1.5 rounded-full bg-white/12 px-4 py-3 text-[14px] font-bold" data-stop>
          <X size={16} aria-hidden /> Arrêter
        </button>
      </header>

      <p role="status" className="px-5 pt-3 text-balance text-[1.35rem] font-extrabold leading-tight" data-etat>{etat}</p>
      {derniere && !p.eteints && p.la - derniere.le < 15_000 && <p key={derniere.id} className="px-5 pt-1 text-[15px] leading-snug text-[#ffd23f]" data-nouvelle>{derniere.texte}</p>}
      {(p.souciGps || (ici && p.la - ici.le > 20_000)) && <p role="alert" className="px-5 pt-1 text-[14px] font-semibold text-[#ffb4a8]">{p.souciGps || "On ne trouve plus ta position. Va à ciel ouvert."}</p>}
      {(absents.length > 0 || caches.length > 0) && <p className="px-5 pt-1 text-[14px] text-white/70">{absents.length ? `On n’a plus de nouvelles de ${absents.join(" et ")}.` : `${caches.join(" et ")} a quitté l’écran.`}</p>}

      </div>
      {seul ? <div className="pointer-events-none min-h-0 flex-1" /> : <Radar p={p} s={s} cap={cap} voitProie={Boolean(voitProie)} age={age} />}

      <footer className={`relative mx-auto w-full max-w-xl space-y-3 px-5 ${seul ? "pointer-events-none pt-4 [&>*]:pointer-events-auto" : ""} pb-[calc(env(safe-area-inset-bottom)+1rem)]`}>
        {p.parle && (
          <p className="flex items-center gap-2.5 text-[15px] font-bold" role="status">
            <Tete perso={p.joueur(p.parle.qui)?.perso ?? ""} taille={38} className="shadow-[0_0_0_3px_#ffd23f]" /> {p.nom(p.parle.qui)} parle{p.parle.bas ? ", rien qu’à toi" : ""}
          </p>
        )}
        {role === "chasseur" && p.pres && !p.eteints && (
          <button type="button" onClick={() => p.attraper()} className="flex w-full items-center justify-center gap-3 rounded-full bg-white py-5 text-[1.35rem] font-extrabold text-[#1b1028]" data-attraper>
            <Hand size={26} aria-hidden /> C’est toi, {proie} !
          </button>
        )}
        {role === "taupe" && p.pres && <p className="text-[16px] font-bold text-[#cbb2ff]">{proie} est juste à côté. Ne dis rien.</p>}
        {role === "proie" &&
          (ecrit === null ? (
            <button type="button" disabled={!ici} onClick={() => setEcrit("")} className="flex w-full items-center justify-center gap-2.5 rounded-full bg-[#3a2748] py-3.5 text-[16px] font-bold" data-phrase>
              <Footprints size={20} aria-hidden /> Laisser une phrase ici
            </button>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                p.laisser(ecrit);
                setEcrit(null);
              }}
              className="space-y-2"
            >
              <p className="text-[14px] text-white/75">Le premier chasseur qui passe ici la lira.</p>
              <div className="flex gap-2">
                <input autoFocus value={ecrit} onChange={(e) => setEcrit(e.target.value.slice(0, 60))} aria-label="Ta phrase" className="min-w-0 flex-1 select-text rounded-full bg-[#3a2748] px-5 text-[16px]" />
                <button type="submit" className="rounded-full bg-[#ffd23f] px-5 py-3.5 text-[16px] font-extrabold text-[#1b1028]" data-poser>{ecrit.trim() ? "Poser" : "Fermer"}</button>
              </div>
            </form>
          ))}
        {micro && role !== "proie" && !p.eteints && p.demasquee !== p.moi.id && <Parler p={p} micro={micro} bas={false} texte="Garde le doigt et parle aux chasseurs" />}
        {micro && role === "taupe" && <Parler p={p} micro={micro} bas texte={`Tout bas, à ${proie}`} />}
        {micro && role === "proie" && jeu.taupe && <Parler p={p} micro={micro} bas texte={`Tout bas, à ${p.nom(jeu.taupe)}`} />}
        {seul && role !== "proie" && !p.eteints && !avance && (
          <div className="rounded-3xl bg-[#120a1c]/85 p-3">
            <p className="flex items-center justify-between px-1 pb-2 text-[14px] font-bold">
              {bas ? "Ils sont…" : role === "taupe" ? "La proie est…" : "Dis aux chasseurs : la proie est…"}
              {role === "taupe" && <button type="button" onClick={() => setBas(!bas)} className="rounded-full bg-[#6b3fd1] px-3 py-1.5 text-[13px]" data-bas>{bas ? "Parler aux chasseurs" : `Parler tout bas à ${proie}`}</button>}
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {CAPS.map((c, i) => (
                <button key={c} type="button" disabled={!bas && p.demasquee === p.moi.id} onClick={() => p.ecrire(bas ? `Ils sont ${c}.` : `La proie est ${c} !`, bas, i)} className={`rounded-full py-3 text-[14px] font-extrabold disabled:opacity-40 ${bas ? "bg-[#6b3fd1]" : "bg-[#ffd23f] text-[#1b1028]"}`} data-dire={i}>{c}</button>
              ))}
            </div>
          </div>
        )}
        {seul && role === "proie" && jeu.taupe && p.demasquee !== jeu.taupe && !avance && (
          <button type="button" onClick={() => p.ecrire("Où sont-ils ?", true)} className="w-full rounded-full bg-[#6b3fd1] py-3.5 text-[16px] font-extrabold" data-demander>Demander à {p.nom(jeu.taupe)} où ils sont</button>
        )}
        {seul && (role === "proie" || !avance) && (
          <button
            type="button"
            aria-pressed={court}
            onClick={() => {
              seul.courir(!court);
              setCourt(!court);
            }}
            className={`flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-[16px] font-extrabold ${court ? "bg-[#ff4d6d]" : "bg-[#3a2748]"}`}
            data-courir
          >
            <Zap size={18} aria-hidden /> {court ? "Tu cours : ça se voit" : "Courir"}
          </button>
        )}
        {role !== "proie" && jeu.yATaupe && !p.accusation && !p.eteints && !avance && (
          <button type="button" onClick={() => setAccuse(true)} className="w-full py-1.5 text-[15px] font-bold text-white/80 underline underline-offset-4" data-accuser>Je sais qui ment</button>
        )}
      </footer>

      {accuse && (
        <Feuille titre="Qui est la taupe ?" fermer={() => setAccuse(false)}>
          <p className="text-[15px] leading-snug text-white/80">Une seule accusation pour tous les chasseurs. Si c’est faux, vos téléphones s’éteignent un moment.</p>
          <div className="mt-4 space-y-2.5">
            {autres.map((j) => (
              <button
                key={j.id}
                type="button"
                onClick={() => {
                  p.accuser(j.id);
                  setAccuse(false);
                }}
                className="flex w-full items-center gap-3.5 rounded-2xl bg-white/10 p-2.5 text-left text-[18px] font-bold"
                data-suspect={j.prenom}
              >
                <Tete perso={j.perso} taille={54} /> {j.prenom}
              </button>
            ))}
          </div>
        </Feuille>
      )}
      {stop && (
        <Feuille titre="Arrêter pour tout le monde ?" fermer={() => setStop(false)}>
          <p className="text-[15px] leading-snug text-white/80">La partie s’arrête, et les chemins de chacun sont effacés tout de suite.</p>
          <button type="button" onClick={() => p.arreter()} className={`mt-4 ${PLEIN}`} data-stop-oui>Arrêter la partie</button>
        </Feuille>
      )}
    </main>
  );
}

function Feuille({ titre, fermer, children }: { titre: string; fermer: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-10 flex items-end bg-black/60" onClick={fermer}>
      <div role="dialog" aria-modal="true" aria-label={titre} onClick={(e) => e.stopPropagation()} className="w-full rounded-t-[2rem] bg-[#24142f] px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-6">
        <h2 className="mb-2 text-[1.4rem] font-extrabold leading-tight">{titre}</h2>
        {children}
        <button type="button" onClick={fermer} className="mt-3 w-full py-3 text-[16px] font-bold text-white/80">Revenir au jeu</button>
      </div>
    </div>
  );
}

function Parler({ p, micro, bas, texte }: { p: Partie; micro: Micro; bas: boolean; texte: string }) {
  const [parle, setParle] = useState(false);
  const [mot, setMot] = useState("");
  const delai = useRef<number | undefined>(undefined);
  const enCours = useRef(false);
  const finir = useCallback(async () => {
    window.clearTimeout(delai.current);
    if (!enCours.current) return;
    enCours.current = false;
    setParle(false);
    const son = await micro.finir().catch(() => null);
    if (son) p.parler(son, bas);
    setMot(son ? "" : "Garde le doigt plus longtemps, et parle fort.");
  }, [micro, p, bas]);
  useEffect(() => () => void finir(), [finir]);
  return (
    <div>
      <button
        type="button"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          if (!micro.commencer()) return;
          enCours.current = true;
          setParle(true);
          setMot("");
          navigator.vibrate?.(30);
          delai.current = window.setTimeout(() => void finir(), R.VOIX_MAX_S * 1000);
        }}
        onPointerUp={() => void finir()}
        onPointerCancel={() => void finir()}
        onContextMenu={(e) => e.preventDefault()}
        style={{ touchAction: "none", WebkitTouchCallout: "none" }}
        className={`flex w-full items-center justify-center gap-2.5 rounded-full py-4 text-[16px] font-extrabold transition-transform ${parle ? "scale-[1.03] bg-white text-[#1b1028]" : bas ? "bg-[#6b3fd1]" : "bg-[#ffd23f] text-[#1b1028]"}`}
        data-parler={bas ? "bas" : "tous"}
      >
        <Mic size={20} aria-hidden /> {parle ? "Relâche pour envoyer" : texte}
      </button>
      {mot && <p role="status" className="mt-1.5 text-center text-[14px] text-white/75">{mot}</p>}
    </div>
  );
}

/** Ce que le téléphone sait : moi au milieu, le cercle du terrain, et ceux que les règles me laissent voir. Devant moi est en haut. */
function Radar({ p, s, cap, voitProie, age }: { p: Partie; s: number; cap: number | null; voitProie: boolean; age: number }) {
  const ici = p.ici;
  const jeu = p.jeu;
  if (!ici || !jeu) return <div className="flex min-h-0 flex-1 items-center justify-center text-[16px] text-white/70">On cherche ta position…</div>;
  const role = p.role;
  const tourne = ((cap ?? 0) * Math.PI) / 180;
  const portee = 170;
  const E = 150 / portee;
  const place = (l: R.Lieu) => {
    const x = (l.x - ici.x) * E;
    const y = (l.y - ici.y) * E;
    const r = { x: x * Math.cos(tourne) - y * Math.sin(tourne), y: -(x * Math.sin(tourne) + y * Math.cos(tourne)) };
    const d = Math.hypot(r.x, r.y);
    const max = 138;
    return { x: d > max ? (r.x * max) / d : r.x, y: d > max ? (r.y * max) / d : r.y, loin: d > max, brut: r };
  };
  const centre = place({ x: 0, y: 0 }).brut;
  const gens: { id: string; l: R.Lieu; proie?: boolean }[] = [];
  for (const [id, a] of p.autres) {
    if (p.la - a.le > 30_000) continue;
    // (la proie ne voit un chasseur que s'il court, ou quand la ville s'allume)
    if (role === "proie" ? a.court || R.villeAllumee(s) : !p.eteints) gens.push({ id, l: a });
  }
  if (voitProie && p.vueProie) gens.push({ id: jeu.proie, l: p.vueProie, proie: true });
  return (
    <div className="min-h-0 flex-1 p-3">
      <svg viewBox="-160 -160 320 320" className="h-full w-full" role="img" aria-label="Ce que tu vois autour de toi">
        <defs>
          <radialGradient id="lueur"><stop offset="0" stopColor="#ffb84d" stopOpacity=".34" /><stop offset="1" stopColor="#ffb84d" stopOpacity="0" /></radialGradient>
          <clipPath id="rond"><circle r="156" /></clipPath>
          <clipPath id="tete"><circle r="20" /></clipPath>
        </defs>
        <circle r="156" fill="rgba(255,255,255,.05)" />
        <circle r="156" fill="url(#lueur)" />
        <g clipPath="url(#rond)">
          <circle cx={centre.x} cy={centre.y} r={R.rayonA(s) * E} fill="none" stroke="#ffd23f" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" />
          {[50, 100].map((m) => <circle key={m} r={m * E} fill="none" stroke="rgba(255,255,255,.16)" />)}
          {role === "proie" && p.phrases.map((x, i) => { const q = place(x); return <text key={i} x={q.x} y={q.y} textAnchor="middle" fontSize="11" fontWeight="800" fill={x.lue.length ? "#ffd23f" : "rgba(255,255,255,.65)"}>{x.texte.length > 22 ? `${x.texte.slice(0, 21)}…` : x.texte}</text>; })}
        </g>
        <text x="0" y={-100 * E - 4} textAnchor="middle" fontSize="10" fill="rgba(255,255,255,.6)">100 m</text>
        {cap === null && <text x="0" y="-142" textAnchor="middle" fontSize="12" fontWeight="800" fill="rgba(255,255,255,.75)">Nord</text>}
        {gens.map(({ id, l, proie }) => {
          const q = place(l);
          const r = proie ? 1.25 : 0.8;
          return (
            <g key={id} transform={`translate(${q.x} ${q.y}) scale(${r})`} opacity={proie ? Math.max(0.4, 1 - age / 110) : 1} data-vu-ici={p.nom(id)}>
              <circle r="23" fill={proie ? "#fff" : "#ffd23f"} />
              <image href={portraitDe(p.joueur(id)?.perso ?? "")} x="-26" y="-27" width="52" height="81" preserveAspectRatio="xMidYMin slice" clipPath="url(#tete)" />
              <text y="37" textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff" stroke="#120a1c" strokeWidth="3" paintOrder="stroke">{p.nom(id)}</text>
            </g>
          );
        })}
        <path d="M0 -13 L9 10 L0 5 L-9 10 Z" fill="#fff" />
      </svg>
    </div>
  );
}

function Fin({ p, version, encore }: { p: Partie; version: number; encore?: () => void }) {
  const [assez, setAssez] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setAssez(true), 11_000);
    return () => window.clearTimeout(t);
  }, []);
  const pret = assez || p.toutLeMonde;
  useEffect(() => {
    if (pret) p.memoriser();
  }, [pret, p, version]);
  const { jeu, issue } = p;
  if (!jeu || !issue) return null;
  const proie = p.nom(jeu.proie);
  const camp = p.role === "chasseur" ? "chasseurs" : "proie";
  const gagne = issue.issue === "attrapee" ? camp === "chasseurs" : camp === "proie";
  const titre = issue.issue === "arret" ? "La partie est arrêtée" : issue.issue === "attrapee" ? (p.role === "proie" ? `Fini : ${p.nom(issue.par)} est devant toi` : `${issue.par === p.moi.id ? "Tu as" : `${p.nom(issue.par)} a`} trouvé ${proie}`) : p.role === "proie" ? "Tu leur as échappé" : `${proie} vous a échappé`;
  return (
    <main className="flex min-h-dvh flex-col items-center gap-5 bg-[#120a1c] px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-[calc(env(safe-area-inset-top)+1.75rem)] text-white" data-fin={issue.issue}>
      <div className="w-full max-w-md text-center">
        <h1 className="text-balance text-[2rem] font-extrabold leading-[1.05]">{titre}</h1>
        {issue.issue === "arret" ? (
          <p className="mt-3 text-[16px] text-white/80">Les chemins et les voix sont effacés.</p>
        ) : (
          <p className="mt-2 text-[17px] font-semibold text-[#ffd23f]" data-taupe={p.taupe ? p.nom(p.taupe) : ""}>
            {gagne ? "Tu gagnes. " : "Tu perds. "}
            {p.taupe ? (p.taupe === p.moi.id ? "La taupe, c’était toi." : `La taupe, c’était ${p.nom(p.taupe)}.`) : ""}
          </p>
        )}
      </div>
      {issue.issue !== "arret" && (pret ? <Film partie={p} /> : <p role="status" className="py-24 text-[16px] text-white/75">On rassemble les chemins et les voix de tout le monde…</p>)}
      <p className="max-w-sm text-pretty text-center text-[14px] leading-snug text-white/70">{encore ? "Ils se souviendront de cette partie. La prochaine fois, tu changes de rôle." : "Retrouvez-vous. En fermant cette page, les chemins et les voix disparaissent de ton téléphone."}</p>
      <button type="button" onClick={encore ?? (() => window.location.reload())} className="rounded-full bg-white/12 px-7 py-3.5 text-[16px] font-bold" data-encore>On en refait une</button>
    </main>
  );
}
