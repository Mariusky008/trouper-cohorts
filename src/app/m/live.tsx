"use client";

/**
 * 🎙️ SE PARLER EN LIVE, DANS LA CONVERSATION (`docs/univers/live.md` § 6, maquette https://claude.ai/artifact/TMMXuGb1YU6SetR9Hqc5eN) : le petit
 * bouton d'en haut, « Tu y vas en qui ? », la proposition dans le fil, puis les deux Mini-moi en grand. Leurs voix vont d'un téléphone
 * à l'autre (`essai-live/telephone.ts`) ; la bouche de chacun est peinte sur son image (`mini-bouche.ts`), sans vidéo ni IA.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { ouvrirCanal, type Canal } from "@/app/essai-live/liaison";
import { useTelephone } from "@/app/essai-live/telephone";
import type { Bouche } from "@/lib/direct/live-bouche";
import { peindreMini, traitsRecus, trouverTraits, type VisageMini } from "@/lib/direct/mini-bouche";
import { estRoleMini, roleMini, type FilPublic, type MessagePublic, type RoleMini } from "@/lib/direct/mini-clikme";
import { decorDe } from "@/lib/direct/mini-decors";
import { LIVE_ATTENTE_MS, QUESTIONS_LIVE, liveEnMots } from "@/lib/direct/mini-live";
import { Trace, garderIci, lireIci } from "./ecrans";

type Mini = { cle: RoleMini; image: string };
type Joueur = { role: RoleMini; image: string; /** `undefined` : on le cherche encore */ traits?: VisageMini };
type MessageLive = Extract<MessagePublic, { quoi: "live" }>;

// ─── son visage ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/** (une adresse à elle : la même image, déjà lue sans permission, ne se laisserait pas peindre) */
const pourPeindre = (src: string) => (/^https?:/.test(src) ? `${src}${src.includes("?") ? "&" : "?"}live=1` : src);
async function chargerImage(src: string): Promise<HTMLImageElement> {
  const im = new Image();
  im.crossOrigin = "anonymous";
  im.src = pourPeindre(src);
  await im.decode();
  return im;
}
/** Leur conversation se relit souvent, avec à chaque fois une adresse neuve pour la même image : en live, on garde la première. */
const premieres = new Map<string, { src: string; le: number }>();
export function memeImage(src: string): string {
  const [chemin] = src.split("?");
  const p = premieres.get(chemin);
  if (p && Date.now() - p.le < 30 * 60_000) return p.src;
  premieres.set(chemin, { src, le: Date.now() });
  return src;
}
/** Trouvé une fois, gardé sur ce téléphone tant que son Mini-moi n'a pas été refait. */
const cleDesTraits = (src: string, im: HTMLImageElement) => `clikme-traits-${new URL(src, location.href).pathname}-${im.naturalWidth}x${im.naturalHeight}`;
export async function sesTraits(src: string): Promise<VisageMini> {
  const im = await chargerImage(src);
  const cle = cleDesTraits(src, im);
  const deja = lireIci(cle);
  if (deja) return traitsRecus(JSON.parse(deja));
  const t = await trouverTraits(im);
  garderIci(cle, JSON.stringify(t));
  return t;
}
/** 😴 Lui, les yeux fermés (`reveil/`) ; vide tant que son visage n'a jamais été cherché ici. */
const endormis = new Map<string, string>();
export async function quiDort(src: string): Promise<string> {
  const [chemin] = src.split("?");
  const la = endormis.get(chemin);
  if (la) return la;
  const im = await chargerImage(src);
  const deja = lireIci(cleDesTraits(src, im));
  const t = deja ? traitsRecus(JSON.parse(deja)) : null;
  const c = document.createElement("canvas");
  const peintre = t ? peindreMini(c, im, t) : null;
  if (!peintre) return "";
  peintre.peindre({ ouverture: 0, forme: 0, paupieres: 1, penche: 0.06, hoche: 0.05, souffle: 0 });
  const petite = document.createElement("canvas");
  petite.height = Math.min(640, c.height);
  petite.width = Math.round((c.width * petite.height) / c.height);
  petite.getContext("2d")!.drawImage(c, 0, 0, petite.width, petite.height);
  peintre.fermer();
  const image = petite.toDataURL("image/png");
  endormis.set(chemin, image);
  return image;
}
/** Ce que l'autre téléphone dit de lui, vérifié : son image est bien celle d'un Mini-moi de cet ami, chez nous. */
function joueurRecu(recu: string | undefined, ami: string, chezNous: string): Joueur | null {
  if (!recu) return null;
  try {
    const x = JSON.parse(recu) as Record<string, unknown>;
    if (!estRoleMini(x.role) || typeof x.image !== "string") return null;
    const u = new URL(x.image, location.href);
    if (u.origin !== new URL(chezNous, location.href).origin || !u.pathname.endsWith(`/mini/${ami}/roles/${x.role}/mini.webp`)) return null;
    return { role: x.role, image: x.image, traits: x.traits === undefined ? undefined : traitsRecus(x.traits) };
  } catch {
    return null;
  }
}

/** Peint son Mini-moi qui parle dans cette boîte ; rend son image, à montrer telle quelle, si ce téléphone ne sait pas la peindre. */
export function useToileQuiParle(tuile: RefObject<HTMLElement | null>, image: string, traits: VisageMini | undefined, bouche: () => Bouche, /** ⏰ il ferme les yeux */ dort?: () => boolean): string {
  const [plat, setPlat] = useState("");
  useEffect(() => {
    const d = tuile.current;
    if (!d) return;
    // (une toile neuve à chaque fois : celle d'avant a rendu sa carte graphique)
    const c = document.createElement("canvas");
    d.append(c);
    let raf = 0;
    let fini = false;
    let peintre: ReturnType<typeof peindreMini> = null;
    void chargerImage(image)
      .then((im) => {
        if (fini) return;
        peintre = peindreMini(c, im, traits ?? null);
        if (!peintre) return setPlat(image);
        setPlat("");
        let elan = 0;
        let clin = performance.now() + 1800;
        const dessine = (t: number) => {
          raf = requestAnimationFrame(dessine);
          const b = bouche();
          elan += (Math.min(1, b.ouverture * 1.5) - elan) * 0.07;
          if (t > clin + 190) clin = t + 1900 + Math.random() * 3200;
          const s = t / 1000;
          peintre!.peindre({
            ouverture: Math.min(1, b.ouverture),
            forme: b.forme,
            paupieres: dort?.() ? 1 : t < clin ? 0 : Math.sin(Math.min(1, (t - clin) / 190) * Math.PI),
            penche: Math.sin(s * 0.7) * 0.022 + Math.sin(s * 2.3) * 0.03 * elan,
            hoche: Math.sin(s * 0.9) * 0.03 + Math.sin(s * 5.1) * 0.05 * elan,
            souffle: Math.sin(s * 1.75) * 0.005,
          });
          c.style.transform = `translateX(-50%) scale(${(1 + elan * 0.03).toFixed(4)})`;
          c.dataset.ouverture = b.ouverture.toFixed(3);
        };
        raf = requestAnimationFrame(dessine);
      })
      .catch(() => fini || setPlat(image));
    return () => {
      fini = true;
      cancelAnimationFrame(raf);
      peintre?.fermer();
      c.remove();
    };
  }, [tuile, image, traits, bouche, dort]);
  return plat;
}
/** Un Mini-moi qui parle, dans son décor. */
export function MiniQuiParle({ j, bouche, nom, fige, dort }: { j: Joueur; bouche: () => Bouche; nom: string; fige?: boolean; /** ⏰ il ferme les yeux */ dort?: () => boolean }) {
  const tuile = useRef<HTMLDivElement | null>(null);
  const { image, traits } = j;
  const plat = useToileQuiParle(tuile, image, traits, bouche, dort);
  const d = decorDe(j.role);
  return (
    <div ref={tuile} className={fige ? "lv-tuile fige" : "lv-tuile"} style={{ "--lumiere": d.lumiere || "none" } as CSSProperties} role="img" aria-label={nom} data-traits={traits ? "la" : traits === undefined ? "cherche" : "aucun"}>
      <video key={d.film} src={d.film} poster={d.image} autoPlay muted loop playsInline aria-hidden="true" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {plat === image ? <img src={image} alt="" /> : null}
    </div>
  );
}

// ─── « Tu y vas en qui ? » ────────────────────────────────────────────────────────────────────────────────────────────────

function Choisir({ minis, role, choisir, mot, faire, fermer, occupe, souci }: { minis: Mini[]; role: RoleMini; choisir: (r: RoleMini) => void; mot: string; faire: () => void; fermer: () => void; occupe: boolean; souci: string }) {
  const boite = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    boite.current?.focus({ preventScroll: true });
    const t = (e: KeyboardEvent) => e.key === "Escape" && fermer();
    window.addEventListener("keydown", t);
    return () => window.removeEventListener("keydown", t);
  }, [fermer]);
  return (
    <div className="lv-voile" onClick={(e) => e.target === e.currentTarget && fermer()}>
      <div className="lv-choix" role="dialog" aria-modal="true" aria-labelledby="lv-qui" tabIndex={-1} ref={boite} data-choisir-pour-le-live>
        <h2 id="lv-qui">Tu y vas en qui ?</h2>
        <div role="radiogroup" aria-labelledby="lv-qui" className={minis.length > 2 ? "lv-minis bande" : minis.length === 1 ? "lv-minis seul" : "lv-minis"}>
          {minis.map((m) => (
            <button key={m.cle} type="button" role="radio" aria-checked={m.cle === role} onClick={() => choisir(m.cle)} style={{ backgroundImage: `url(${decorDe(m.cle).image})` }} data-live-en={m.cle}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.image} alt="" />
              <span>{roleMini(m.cle).nom}</span>
            </button>
          ))}
        </div>
        <p>On entend ta vraie voix. On ne voit jamais ta tête.</p>
        {souci ? (
          <p className="lv-souci" role="alert">
            {souci}
          </p>
        ) : null}
        <button type="button" className="pm-btn pm-jaune" disabled={occupe} onClick={faire} data-aller-en-live>
          {occupe ? "On ouvre ton micro…" : mot}
        </button>
      </div>
    </div>
  );
}

// ─── tout, pour la conversation ──────────────────────────────────────────────────────────────────────────────────────────

export function useLive({ fil, prenom, depart, minis, chezLui, appeler, relire, demanderAge, signaler, quitter }: {
  fil: FilPublic | null;
  prenom: string;
  /** celui qu'il montre dans cette conversation */
  depart: RoleMini;
  minis: Mini[];
  /** l'image de l'ami ici, s'il en montre une (avant qu'il ne dise qui il joue) */
  chezLui: { role: RoleMini; image: string } | null;
  /** rend leur conversation à jour, ou `null` */
  appeler: (faire: string, plus?: Record<string, unknown>) => Promise<FilPublic | null>;
  relire: () => void;
  demanderAge: () => void;
  signaler: () => void;
  quitter: () => void;
}) {
  const [choix, setChoix] = useState<{ pour: "proposer" | "accepter" | "changer"; message?: string } | null>(null);
  const [role, setRole] = useState<RoleMini | null>(null);
  /** le message du live où il est */
  const [ici, setIci] = useState("");
  const [traits, setTraits] = useState<Record<string, VisageMini>>({});
  const [question, setQuestion] = useState<{ n: number; fermee: boolean } | null>(null);
  const [secondes, setSecondes] = useState(0);
  const [menu, setMenu] = useState(false);
  const [mot, setMot] = useState("");
  const debut = useRef(0);
  const finirRef = useRef<(raison: string) => void>(() => undefined);
  const tel = useTelephone({ parti: () => finirRef.current(`${prenom} a raccroché`) });
  const { code, etat, etatAutre, raccrocher, direEtat, boucheMoi, boucheAutre } = tel;
  const droit = fil?.live.droit ?? "non";
  const canal = fil?.live.canal ?? "";
  const lives = fil?.messages.filter((m): m is MessageLive => m.quoi === "live") ?? [];
  const leMien = lives.find((m) => m.id === ici);
  const etatDuMien = leMien?.etat;
  const mienne = Boolean(leMien?.moi);

  // ── leurs deux téléphones se font signe : la proposition, ou la réponse, arrive tout de suite
  const signe = useRef<Canal<{ quoi: string }> | null>(null);
  const relireRef = useRef(relire);
  useEffect(() => void (relireRef.current = relire));
  useEffect(() => {
    if (!canal) return;
    let parti = false;
    void ouvrirCanal<{ quoi: string }>(`clikme-fil-${canal}`, () => relireRef.current(), () => undefined).then((x) => (parti ? x.fermer() : void (signe.current = x)), () => undefined);
    return () => {
      parti = true;
      signe.current?.fermer();
      signe.current = null;
    };
  }, [canal]);
  const faireLive = useCallback(
    async (faire: string, plus?: Record<string, unknown>) => {
      const f = await appeler(faire, plus);
      signe.current?.dire({ quoi: "relis" });
      return f;
    },
    [appeler],
  );

  // ── qui il joue, et son visage
  const cle = minis.find((m) => m.cle === (role ?? depart))?.cle ?? minis[0]?.cle ?? depart;
  const image = memeImage(minis.find((m) => m.cle === cle)?.image ?? "");
  const ouvert = Boolean(choix || code);
  useEffect(() => {
    if (!ouvert || !image || cle in traits) return;
    let parti = false;
    const poser = (t: VisageMini) => parti || setTraits((x) => ({ ...x, [cle]: t }));
    void sesTraits(image).then(poser, () => poser(null));
    return () => void (parti = true);
  }, [ouvert, image, cle, traits]);
  const mesTraits = traits[cle];
  const perso = JSON.stringify({ role: cle, image, traits: mesTraits });
  useEffect(() => {
    if (code) direEtat({ perso });
  }, [code, perso, direEtat]);
  // (gardé d'un dessin à l'autre : un visage neuf referait toute sa toile)
  const recu = etatAutre.perso;
  const amiId = fil?.ami ?? "";
  const joue = useMemo(() => joueurRecu(recu, amiId, image), [recu, amiId, image]);
  const lui = joue ?? (chezLui && { role: chezLui.role, image: memeImage(chezLui.image) });

  // ── la fin
  const finir = async (raison: string) => {
    if (!ici) return raccrocher();
    const s = debut.current ? Math.round((Date.now() - debut.current) / 1000) : 0;
    const m = ici;
    debut.current = 0;
    raccrocher();
    setIci("");
    setQuestion(null);
    setMenu(false);
    setSecondes(0);
    setChoix(null);
    setMot(raison);
    await faireLive(mienne && etatDuMien === "attend" && !s ? "annuler" : "finir", { message: m, secondes: s });
  };
  useEffect(() => void (finirRef.current = (r) => void finir(r)));
  // (il a dit non, il a raccroché, ou personne n'est venu)
  const enLigne = etat !== "attend";
  const ferme = Boolean(ici) && (etatDuMien === "non" || etatDuMien === "manque" || etatDuMien === "fini");
  useEffect(() => {
    if (!ferme) return;
    const t = window.setTimeout(() => {
      raccrocher();
      debut.current = 0;
      setIci("");
      setChoix(null);
      setSecondes(0);
    }, 0);
    return () => window.clearTimeout(t);
  }, [ferme, raccrocher]);
  const attendReponse = Boolean(ici) && mienne && !enLigne && etatDuMien === "attend";
  useEffect(() => {
    if (!attendReponse) return;
    const t = window.setTimeout(() => finirRef.current(""), LIVE_ATTENTE_MS - 5_000);
    // (en secours, si le signe ne passe pas)
    const r = window.setInterval(() => relireRef.current(), 5_000);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(r);
    };
  }, [attendReponse]);
  useEffect(() => {
    if (etat !== "en-direct") return;
    debut.current ||= Date.now();
    const t = window.setInterval(() => setSecondes(Math.round((Date.now() - debut.current) / 1000)), 500);
    return () => window.clearInterval(t);
  }, [etat]);
  useEffect(() => {
    if (!mot) return;
    const t = window.setTimeout(() => setMot(""), 3200);
    return () => window.clearTimeout(t);
  }, [mot]);
  // (il quitte la conversation : le live, ou sa proposition, s'arrête)
  const dernier = useRef({ ici, faireLive, annule: false });
  useEffect(() => void (dernier.current = { ici, faireLive, annule: mienne && etatDuMien === "attend" }));
  useEffect(
    () => () => {
      const { ici: m, faireLive: f, annule } = dernier.current;
      if (m) void f(annule ? "annuler" : "finir", { message: m, secondes: debut.current ? Math.round((Date.now() - debut.current) / 1000) : 0 });
    },
    [],
  );

  // ── y aller
  const fermerChoix = useCallback(() => setChoix(null), []);
  const ouvrir = (pour: "proposer" | "accepter", message?: string) => (droit === "age" ? demanderAge() : setChoix({ pour, message }));
  const partir = async () => {
    if (choix?.pour === "changer") return setChoix(null);
    const { pour, message } = choix ?? {};
    const ok = await tel.entrer(
      async () => {
        const f = await faireLive(pour ?? "proposer", { message });
        const m = f?.messages.filter((x): x is MessageLive => x.quoi === "live" && Boolean(x.code) && (!message || x.id === message)).at(-1);
        if (!m) {
          setChoix(null);
          return "";
        }
        setIci(m.id);
        return m.code;
      },
      "",
      { perso },
    );
    if (ok) setChoix(null);
  };

  // ── la question, la même sur les deux téléphones
  const recue = etatAutre.question;
  const [vue, setVue] = useState<number | undefined>(undefined);
  if (recue !== vue) {
    setVue(recue);
    if (recue !== undefined) setQuestion({ n: recue, fermee: false });
  }
  const poser = () => {
    const n = question ? question.n + 1 : Math.floor(Math.random() * QUESTIONS_LIVE.length);
    setQuestion({ n, fermee: false });
    direEtat({ question: n });
  };
  const laQuestion = question && !question.fermee ? QUESTIONS_LIVE[((Math.floor(question.n) % QUESTIONS_LIVE.length) + QUESTIONS_LIVE.length) % QUESTIONS_LIVE.length] : "";

  const copierMesures = async () => {
    const m = tel.mesures;
    const lignes = [`Mise en relation : ${m?.miseEnRelation ?? "?"} ms`, `Aller-retour : ${m?.allerRetour ?? "?"} ms`, `Attente : ${m?.tampon ?? "?"} ms`, `Voix perdue : ${m?.perdus ?? "?"} %`, `Chemin : ${m?.chemin ?? "?"}`, `Coupures : ${m?.coupures ?? 0}`, navigator.userAgent];
    setMenu(false);
    setMot(await navigator.clipboard.writeText(lignes.join("\n")).then(() => "Mesures copiées", () => "La copie n’a pas marché"));
  };

  const enGrand = Boolean(code && ici) && (enLigne || etatDuMien === "encours");
  const dit =
    etat === "bloque"
      ? "Vos deux réseaux ne se parlent pas. Essayez tous les deux en wifi."
      : etat === "coupe"
        ? "Ça coupe, on vous relie…"
        : etat !== "en-direct"
          ? "On vous relie…"
          : etatAutre.cache
            ? `${prenom} a quitté l’écran`
            : etatAutre.muet
              ? `${prenom} a coupé son micro`
              : "";
  const moi: Joueur = { role: cle, image, traits: mesTraits };
  const boutonRond = (nom: string, faire: () => void, dedans: ReactNode, plus: { classe?: string; presse?: boolean; data: string }) => (
    <button type="button" className={plus.classe ?? "lv-rond"} aria-label={nom} aria-pressed={plus.presse} onClick={faire} data-live-bouton={plus.data}>
      {dedans}
    </button>
  );
  const dessus =
    typeof document === "undefined" || !(choix || code || mot)
      ? null
      : createPortal(
          <div className="lv">
            <StylesDuLive />
            <audio ref={tel.lecteur} autoPlay playsInline />
            {enGrand ? (
              <section className="lv-direct" aria-label={`En live avec ${prenom}`} data-live={etat}>
                {lui ? <MiniQuiParle j={lui} bouche={boucheAutre} nom={`Le Mini-moi de ${prenom}`} fige={etat !== "en-direct"} /> : <div className="lv-tuile" />}
                <MiniQuiParle j={moi} bouche={boucheMoi} nom="Ton Mini-moi" />
                <div className="lv-haut">
                  <span className="lv-verre" data-duree>{`${Math.floor(secondes / 60)}:${String(secondes % 60).padStart(2, "0")}`}</span>
                  <div>
                    {boutonRond("Plus", () => setMenu(!menu), <Trace t="points" />, { data: "plus", presse: menu, classe: "lv-verre lv-points" })}
                    {menu ? (
                      <div className="lv-menu">
                        <button type="button" onClick={() => void copierMesures()}>
                          Copier les mesures
                        </button>
                        <button type="button" className="rouge" onClick={() => window.confirm(`Signaler ${prenom} ? Le live s’arrête, on relira ses messages, et vous ne serez plus amis.`) && void finir("").then(signaler)}>
                          Signaler
                        </button>
                        <button type="button" className="rouge" onClick={() => window.confirm(`Ne plus être ami avec ${prenom} ? Le live s’arrête, vos messages disparaissent.`) && void finir("").then(quitter)}>
                          Ne plus être amis
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
                {dit ? (
                  <p className="lv-dit" role="status">
                    {dit}
                  </p>
                ) : null}
                {tel.sonBloque ? (
                  <button type="button" className="lv-entendre" onClick={tel.debloquer}>
                    Touche pour entendre
                  </button>
                ) : null}
                {etat !== "en-direct" ? null : laQuestion ? (
                  <div className="lv-question" role="status" data-question>
                    <p>{laQuestion}</p>
                    <button type="button" aria-label="Une autre question" onClick={poser} data-autre-question>
                      <Trace t="pousse" />
                    </button>
                    <button type="button" aria-label="Ranger la question" onClick={() => setQuestion(question && { ...question, fermee: true })}>
                      <Trace t="croix" />
                    </button>
                  </div>
                ) : (
                  <button type="button" className="lv-verre lv-une-question" onClick={poser} data-poser-question>
                    Une question ?
                  </button>
                )}
                <div className="lv-barre">
                  {boutonRond(
                    tel.muet ? "Rallumer mon micro" : "Couper mon micro",
                    tel.taire,
                    <>
                      <Trace t="micro" taille={24} />
                      {tel.muet ? <i /> : null}
                    </>,
                    { data: "micro", presse: tel.muet },
                  )}
                  {boutonRond("Quitter le live", () => void finir(""), <Trace t="croix" taille={30} />, { data: "fin", classe: "lv-rond fin" })}
                  {minis.length > 1 ? boutonRond("Changer de Mini-moi", () => setChoix({ pour: "changer" }), <Trace t="moi" taille={24} />, { data: "changer" }) : <span className="lv-rond vide" />}
                </div>
              </section>
            ) : null}
            {choix ? <Choisir minis={minis} role={cle} choisir={setRole} mot={choix.pour === "changer" ? "C’est lui" : choix.pour === "accepter" ? "Rejoindre le live" : `Proposer le live à ${prenom}`} faire={() => void partir()} fermer={fermerChoix} occupe={tel.ouvre} souci={tel.souci} /> : null}
            {mot ? (
              <p className="lv-mot" role="status">
                {mot}
              </p>
            ) : null}
          </div>,
          document.body,
        );

  const possible = Boolean(fil) && droit !== "non" && minis.length > 0;
  return {
    possible,
    proposer: () => ouvrir("proposer"),
    enLive: Boolean(code),
    bouton: possible ? (
      <button type="button" className="pm-points lv-bouton" aria-label={`Proposer un live à ${prenom}`} title="Se parler en live" onClick={() => ouvrir("proposer")} disabled={Boolean(code)} data-live-proposer>
        <Trace t="ondes" taille={21} />
      </button>
    ) : null,
    /** Ce qu'on en voit dans la conversation. */
    ligne: (m: MessageLive): ReactNode => {
      const attend = m.etat === "attend" && (m.moi ? m.id === ici : true);
      const dedans = m.etat === "encours" && m.id !== ici;
      if (!attend && !dedans)
        return (
          <p className="pm-ligne-ciel" data-live-ligne={m.etat}>
            {liveEnMots(m.etat === "attend" ? { ...m, etat: "manque" } : m, prenom)}
          </p>
        );
      const qui = m.moi ? image : chezLui && memeImage(chezLui.image);
      return (
        <div className="lv-carte" data-live-carte={m.moi ? "mienne" : "recue"}>
          <StylesDuLive />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {qui ? <img src={qui} alt="" /> : null}
          <p>
            {dedans ? "Votre live continue" : liveEnMots(m, prenom)}
            <small>{dedans ? "Tu peux y revenir" : m.moi ? "On attend sa réponse…" : "Vos vraies voix, vos Mini-moi"}</small>
          </p>
          <div>
            {dedans ? (
              <button type="button" className="oui" onClick={() => ouvrir(m.moi ? "proposer" : "accepter", m.id)} data-revenir-en-live>
                Revenir
              </button>
            ) : m.moi ? (
              <button type="button" onClick={() => void finir("")} data-annuler-live>
                Annuler
              </button>
            ) : (
              <>
                <button type="button" onClick={() => void faireLive("refuser", { message: m.id })} data-refuser-live>
                  Pas maintenant
                </button>
                <button type="button" className="oui" onClick={() => ouvrir("accepter", m.id)} data-accepter-live>
                  Accepter
                </button>
              </>
            )}
          </div>
        </div>
      );
    },
    dessus,
  };
}

export const StylesDuLive = () => (
  <style href="clikme-live" precedence="default">{`
.pm-points.lv-bouton{background:#ffffff1a;color:#ffffffd9;margin-right:8px}
.pm-points.lv-bouton svg{stroke-width:1.8}
.pm-points.lv-bouton:disabled{opacity:.4;cursor:default}
.lv-carte{flex:none;align-self:stretch;display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:12px;border-radius:22px;background:#1d1229c9;border:1px solid #ffffff2e;color:#fff}
.lv-carte img{width:58px;height:62px;border-radius:17px;object-fit:cover;object-position:50% 0;background:#ffffff1f;flex:none}
.lv-carte p{flex:1;min-width:0;margin:0;font:800 17px/1.25 var(--pm-texte),sans-serif;text-wrap:balance}
.lv-carte small{display:block;margin-top:2px;font:700 14px/1.3 var(--pm-texte),sans-serif;color:#ffffffc9}
.lv-carte div{flex-basis:100%;display:flex;gap:8px}
.lv-carte button{flex:1;min-height:48px;border:0;border-radius:999px;background:#ffffff24;color:#fff;cursor:pointer;font:800 16px var(--pm-texte),sans-serif}
.lv-carte button.oui{background:#ffd23f;color:#1c1026}
.lv{font:700 16px/1.4 var(--pm-texte),system-ui,sans-serif;color:#fff}
.lv button{font-family:inherit;color:inherit;cursor:pointer}
.lv button:focus-visible{outline:3px solid #ffd23f;outline-offset:2px}
.lv-voile{position:fixed;inset:0;z-index:80;background:#0b0610b8;display:flex;align-items:flex-end;justify-content:center}
.lv-choix{width:min(520px,100%);max-height:100%;overflow-y:auto;border-radius:28px 28px 0 0;background:#21132d;padding:20px 16px calc(18px + env(safe-area-inset-bottom));text-align:center;outline:0;animation:lv-monte .28s ease-out}
.lv-choix h2{margin:0 0 14px;font-size:24px;line-height:1.1;font-weight:800}
.lv-choix p{margin:14px 0;color:#ffffffd9;font-size:15px}
.lv-choix .lv-souci{color:#ffb9ad}
.lv-choix .pm-btn{width:100%;min-height:56px;border:0;border-radius:999px;background:#ffd23f;color:#1c1026;font-weight:800;font-size:18px}
.lv-choix .pm-btn:disabled{opacity:.55}
.lv-minis{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.lv-minis.seul{grid-template-columns:minmax(0,210px);justify-content:center}
.lv-minis.bande{grid-template-columns:repeat(3,1fr)}
.lv-minis button{position:relative;height:170px;border:0;border-radius:22px;overflow:hidden;background:#2c1b3a center/cover;padding:0;box-shadow:0 0 0 1px #ffffff30}
.lv-minis.bande button{height:140px}
.lv-minis img{position:absolute;left:50%;top:10px;height:150%;max-width:none;transform:translateX(-50%)}
.lv-minis [aria-checked=true]{box-shadow:0 0 0 4px #ffd23f}
.lv-minis span{position:absolute;inset:auto 0 0;padding:26px 8px 9px;background:linear-gradient(#0000,#000c);font-weight:800;font-size:15px;line-height:1.1}
.lv-direct{position:fixed;inset:0;z-index:70;background:#0b0610;display:flex;flex-direction:column;gap:3px}
.lv-tuile{position:relative;flex:1;min-height:0;min-width:0;overflow:hidden;background:#21132d}
.lv-tuile video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.lv-tuile canvas,.lv-tuile img{position:absolute;left:50%;top:9%;height:122%;width:auto;max-width:none;transform:translateX(-50%);transform-origin:50% 40%;filter:var(--lumiere)}
.lv-tuile.fige canvas,.lv-tuile.fige video{opacity:.6}
.lv-verre{background:#1c1026a6;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.lv-haut{position:absolute;inset:calc(12px + env(safe-area-inset-top)) 12px auto;display:flex;justify-content:space-between;align-items:flex-start}
.lv-haut span.lv-verre{height:44px;padding:0 16px;border-radius:99px;display:flex;align-items:center;font-variant-numeric:tabular-nums}
.lv-haut>div{position:relative}
.lv-points{width:44px;height:44px;border:0;border-radius:50%;display:grid;place-items:center}
.lv-points svg{stroke-width:4.500}
.lv-menu{position:absolute;right:0;top:52px;border-radius:18px;padding:6px;background:#1c1026f2}
.lv-menu button{display:block;width:190px;min-height:46px;border:0;border-radius:13px;background:none;text-align:left;padding:0 14px;font-weight:800;font-size:16px}
.lv-menu .rouge{color:#ff9d8f}
.lv-dit{position:absolute;left:50%;top:32%;transform:translateX(-50%);margin:0;width:max-content;max-width:84%;padding:11px 20px;border-radius:22px;background:#1c1026e6;text-align:center;text-wrap:balance}
.lv-entendre{position:absolute;left:50%;top:22%;transform:translateX(-50%);min-height:52px;padding:0 24px;border:0;border-radius:99px;background:#ffd23f;color:#1c1026!important;font-weight:800;font-size:17px;white-space:nowrap}
.lv-une-question{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);min-height:44px;padding:0 20px;border:0;border-radius:99px;font-weight:800;font-size:15px;white-space:nowrap}
.lv-question{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,calc(100% - 28px));display:flex;align-items:center;gap:2px;padding:12px 6px 12px 20px;border-radius:22px;background:#c41468}
.lv-question p{flex:1;margin:0;font-size:19px;line-height:1.2;font-weight:800;text-wrap:balance}
.lv-question button{width:44px;height:44px;border:0;background:none;display:grid;place-items:center;flex:none}
.lv-barre{position:absolute;inset:auto 0 0;display:flex;justify-content:center;align-items:center;gap:18px;padding:34px 0 calc(16px + env(safe-area-inset-bottom));background:linear-gradient(#0b061000,#0b0610b3)}
.lv-rond{position:relative;width:54px;height:54px;border:0;border-radius:50%;display:grid;place-items:center;background:#1c1026a6;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);flex:none}
.lv-rond.vide{visibility:hidden}
.lv-rond.fin{width:66px;height:66px;background:#e5383b}
.lv-rond[aria-pressed=true]{background:#fff;color:#1c1026}
.lv-rond i{position:absolute;width:30px;height:2.500px;border-radius:9px;background:currentColor;transform:rotate(45deg)}
.lv-mot{position:fixed;z-index:90;left:50%;top:calc(76px + env(safe-area-inset-top));transform:translateX(-50%);margin:0;width:max-content;max-width:86%;padding:11px 20px;border-radius:22px;background:#1c1026f2;text-align:center}
@keyframes lv-monte{from{transform:translateY(24px);opacity:0}}
@media(min-width:900px){.lv-direct{flex-direction:row}.lv-voile{align-items:center}.lv-choix{border-radius:28px;padding-bottom:20px}.lv-dit{left:25%}.lv-entendre{left:25%}}
@media(prefers-reduced-motion:reduce){.lv-choix{animation:none}}
`}</style>
);
