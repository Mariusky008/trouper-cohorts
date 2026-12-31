"use client";

/**
 * 🎬 CRÉER, DANS MESSAGES (`docs/univers/album.md` § 33 et § 39, maquette https://claude.ai/artifact/2q9FouQD5sML5UFM45ysUo) :
 *   · huit idées, en plein écran, déjà jouées par son Mini-moi : on glisse, on touche le gros bouton ;
 *   · « Qui est sur la scène ? » : ses Mini-moi, ceux pour rire, ses mouvements, ses amis ;
 *   · ce qui s'achète se montre : il marche dans une vraie rue, le Héros est assis au-dessus de sa ville.
 */
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { MOUVEMENTS_MINI, PHOTOS_MINI, PRIX_MINI_CENTIMES, RIRE_MINI, ROLES_MINI, SUPER_MINI, TRIO, costume, creditsPour, enEurosSeulement, estRoleSuper, ideeMini, lotDe, mouvementMini, nomLot, roleMini, type CarnetPublic, type Cible, type IdeeMini, type MouvementMini, type RoleMini, type RoleRire } from "@/lib/direct/mini-clikme";
import { enCreditsEtEuros } from "@/lib/direct/mini-film";
import { NUAGE, decorDe } from "@/lib/direct/mini-decors";
import { fondDuMonde } from "@/lib/direct/mini-monde";
import { ASSISE, type Pose } from "@/lib/direct/mini-scene";
import { AU_REBORD, GRANDE, poseDansLaGrande } from "@/lib/direct/mini-scene-grande";
import { Cadenas, Trace } from "../ecrans";
import { chargerDemo, chargerMarche, type Marche } from "../marche";
import { DelaiSuper, useDelaiSuper } from "./delai-super";
import type { Conversation } from "../partage";
import { FeuilleEnBas, PleineScene, Tete } from "../pleine";
import { ToileGrande } from "../toile";
import { RangeeAmis } from "./amis";
import { AvecGeste } from "./moi-vivant";

export const enEuros = (centimes: number) => `${(centimes / 100).toFixed(2).replace(".", ",")} €`;
export const photoDuCatalogue = (cle: string) => `/mini/creer/${cle}.webp`;
export const imageDuRole = (c: Pick<CarnetPublic, "roles">, r: RoleMini) => c.roles.find((x) => x.cle === r)?.image ?? "";
/** Où il marche : au milieu de la rue, ses pieds sur les pavés (il se tient debout : `ASSISE` est à ses genoux). */
export const EN_BALADE: Record<MouvementMini, Pose> = { dos: debout(790), recule: debout(830), court: debout(790) };
function debout(h: number): Pose {
  return { x: 540, y: GRANDE * 0.71 - h * (1 - ASSISE), h };
}
/** Ce qu'un ami dit, avant qu'on l'écrive à sa place. */
export const IL_DIT = ["C’est moi qui ai tout mangé.", "J’ai peur des fourmis."];
/** 👯 Son ami, à côté de lui dans la photo (`k` : le premier, ou le second). */
export const aCote = (lui: Pose, k: number): Pose => {
  const cote = (lui.x < 540 ? 1 : -1) * (k ? -1 : 1);
  return poseDansLaGrande({ ...lui, x: Math.min(860, Math.max(220, lui.x + cote * 420)), y: lui.y + k * 60 });
};
/** 💬 Celui pour qui il crée : sa tête, en haut. */
export const PourQui = ({ a, petit }: { a: Conversation; /** sa tête seulement : les boutons prennent la place */ petit?: boolean }) => (
  <>
    <span className="pm-cr-pour" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {a.image ? <img src={a.image} alt="" /> : a.prenom.slice(0, 1).toUpperCase()}
    </span>
    <h1 data-pour={a.id} aria-label={`Pour ${a.prenom}`}>{petit ? null : `Pour ${a.prenom}`}</h1>
  </>
);
/** Ce qu'il y a derrière lui (et sous lui), quand il est assis sur un rebord ou un nuage. */
export function fondsDe(idee: IdeeMini, role: RoleMini, photos: [string, string?]): string[] {
  const d = decorDe(role);
  const pierre = role === "ange" ? decorDe("normal") : d;
  if (idee === "pensee") return [pierre.image, pierre.muret];
  if (idee === "question") {
    const ville = fondDuMonde("tokyo");
    return [ville?.image ?? pierre.image, ville?.muret ?? pierre.muret];
  }
  if (idee === "choix") return [photos[0], photos[1] ?? "", decorDe("normal").muret];
  return idee === "dispute" || idee === "verdict" ? [photos[0], NUAGE] : [photos[0]];
}

/** 🎥 Une vidéo de la page (muette, à peine visible : l'iPhone ne la lit pas sinon), à dessiner dans la scène. */
export function Film({ src, joue = true, pret, rate }: { src: string; joue?: boolean; pret: (v: HTMLVideoElement) => void; rate?: () => void }) {
  const v = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    if (joue) void v.current?.play().catch(() => undefined);
    else v.current?.pause();
  }, [joue]);
  return (
    <video
      ref={v}
      src={src}
      muted
      loop
      playsInline
      autoPlay={joue}
      preload="auto"
      aria-hidden
      style={{ position: "absolute", width: 2, height: 2, opacity: 0.01, pointerEvents: "none" }}
      onLoadedData={(e) => {
        pret(e.currentTarget);
        if (joue) void e.currentTarget.play().catch(() => undefined);
      }}
      onError={rate}
    />
  );
}
/** 🚶 Sa démarche : la sienne, ou (pas encore à lui) celle d'un autre, pour voir. */
export function useMarche(video: string, mouvement: MouvementMini | undefined, rate?: () => void): Marche | null {
  const [la, setLa] = useState<{ cle: string; m: Marche } | null>(null);
  const cle = mouvement ? `${mouvement} ${video}` : "";
  const siRate = useRef(rate);
  useEffect(() => {
    siRate.current = rate;
  });
  useEffect(() => {
    if (!mouvement) return;
    let parti = false;
    void (video ? chargerMarche(video, mouvement) : chargerDemo(mouvement))
      .then((m) => !parti && setLa({ cle, m }))
      .catch(() => !parti && siRate.current?.());
    return () => {
      parti = true;
    };
  }, [cle, video, mouvement]);
  return la && la.cle === cle ? la.m : null;
}

/** La caméra tourne, dans la vidéo du canapé : de combien le canapé se décale (en % de la largeur), chaque demi-seconde. */
const CANAPE = [0, -0.3, -0.8, -1.9, -4.2, -5.8, -7.5, -8.6, -9.4, -8.6, -7.2, -6.1, -5.6];
const suivreLeCanape = (t: number) => {
  const i = Math.min(CANAPE.length - 1.001, Math.max(0, t * 2));
  const k = Math.floor(i);
  return (CANAPE[k] + (CANAPE[k + 1] - CANAPE[k]) * (i - k)) / 100;
};
/** Il marche dans une vraie rue : la vidéo, et lui (ou, pas encore à lui, celui qui montre). */
export function EnBalade({ mouvement, video, dit, joue = true, bas }: { mouvement: MouvementMini; video: string; dit: string; joue?: boolean; bas?: RefObject<HTMLElement | null> }) {
  const [film, setFilm] = useState<HTMLVideoElement | null>(null);
  const marche = useMarche(video, mouvement);
  return (
    <>
      <ToileGrande idee="balade" textes={marche ? [dit] : []} images={[]} photos={["/mini/creer/rue.jpg"]} film={joue ? film : null} marche={marche} poses={marche ? [EN_BALADE[mouvement]] : []} badge={null} echelle={2 / 3} bas={bas} />
      <Film src="/mini/creer/rue.mp4" joue={joue} pret={setFilm} />
    </>
  );
}
function DansLaVideo({ image, dit, joue, bas }: { image: string; dit: string; joue: boolean; bas: RefObject<HTMLElement | null> }) {
  const [film, setFilm] = useState<HTMLVideoElement | null>(null);
  return (
    <>
      <ToileGrande idee="video" textes={[dit]} images={[image]} photos={["/mini/creer/video.jpg"]} film={joue ? film : null} poses={[{ x: 640, y: 1130, h: 700 }]} suivre={suivreLeCanape} badge={null} echelle={2 / 3} bas={bas} />
      <Film src="/mini/creer/canape.mp4" joue={joue} pret={setFilm} />
    </>
  );
}

// ─── l'accueil ───────────────────────────────────────────────────────────────────────────────────────────────────────────

const IDEES: { cle: IdeeMini; nom: string; bouton: string; signe?: "image"; /** sa vignette */ fond: string[] }[] = [
  { cle: "photo", nom: "Photo", bouton: "Choisir ma photo", signe: "image", fond: [photoDuCatalogue("cafe")] },
  { cle: "video", nom: "Vidéo", bouton: "Choisir ma vidéo", fond: ["/mini/creer/video.jpg"] },
  { cle: "balade", nom: "Balade", bouton: "Le faire marcher", fond: ["/mini/creer/rue.jpg"] },
  { cle: "dispute", nom: "Ange et Démon", bouton: "Les faire parler", fond: [photoDuCatalogue("rooftop")] },
  { cle: "verdict", nom: "Verdict", bouton: "Montrer mon assiette", signe: "image", fond: [photoDuCatalogue("burger")] },
  { cle: "pensee", nom: "Pensée", bouton: "Écrire ma pensée", fond: [decorDe("normal").image] },
  { cle: "question", nom: "Question", bouton: "Poser ma question", fond: [fondDuMonde("tokyo")?.image ?? ""] },
  { cle: "choix", nom: "Deux choix", bouton: "Choisir les deux", fond: [photoDuCatalogue("burger"), photoDuCatalogue("canape")] },
];
const DUO: readonly RoleMini[] = ["demon", "ange"];
export type Rappel = { mot: ReactNode; ouvrir: () => void; attributs: Record<string, string> };
export type Numero = { id: string; clip: string; image: string; fini: () => void };
export function AccueilCreer({ c, depart, pour, ami, chez, retour, attente, erreur, rappel, numero, creer, ouvrirRole, ouvrirMouvement, feuille, changer }: { c: CarnetPublic; /** l'idée où il était */ depart: IdeeMini; /** 💬 il vient de cette conversation */ pour?: Conversation; /** le Mini-moi qu'il lui prête : déjà dans la photo */ ami?: string; chez: { nav: ReactNode; cote: ReactNode }; /** vers « Messages », ou sa conversation */ retour: () => void; attente: string; erreur: string; rappel: Rappel | null; numero?: Numero; creer: (i: IdeeMini) => void; ouvrirRole: (r: RoleMini) => void; ouvrirMouvement: (m: MouvementMini) => void; feuille?: ReactNode; changer: () => void }) {
  const bande = useRef<HTMLDivElement | null>(null);
  const defile = useRef<HTMLDivElement | null>(null);
  const outils = useRef<HTMLButtonElement | null>(null);
  const [i, setI] = useState(() => Math.max(0, IDEES.findIndex((x) => x.cle === depart)));
  const aller = (k: number, vite = false) => {
    const d = defile.current;
    const n = Math.min(IDEES.length - 1, Math.max(0, k));
    if (d) d.scrollTo({ left: n * d.clientWidth, behavior: vite || Math.abs(n - i) > 1 ? "instant" : "smooth" });
  };
  const debut = useRef(i);
  useEffect(() => {
    const d = defile.current;
    if (!d) return;
    // (l'écran change de taille : la même idée reste devant)
    const r = new ResizeObserver(() => d.scrollTo({ left: debut.current * d.clientWidth, behavior: "instant" }));
    r.observe(d);
    return () => r.disconnect();
  }, []);
  useEffect(() => {
    debut.current = i;
    const b = bande.current;
    const la = b?.children[i] as HTMLElement | undefined;
    if (b && la) b.scrollTo({ left: la.offsetLeft - b.clientWidth / 2 + la.clientWidth / 2, behavior: "smooth" });
  }, [i]);

  const image = imageDuRole(c, c.role) || c.roles[0].image;
  const marcheur = c.mouvements.find((m) => m.pret);
  const enTournage = !marcheur && c.mouvements.length > 0;
  const manque = DUO.filter((r) => !c.roles.some((x) => x.cle === r));
  const arrive = manque.length > 0 && manque.every((r) => c.seFabriquent.includes(r));
  const ferme = (cle: IdeeMini) => (cle === "balade" ? !marcheur : (cle === "dispute" || cle === "verdict") && manque.length > 0);
  const vue = (cle: IdeeMini, joue: boolean) => {
    const idee = ideeMini(cle)!;
    if (cle === "balade") return <EnBalade mouvement={marcheur?.cle ?? "dos"} video={marcheur?.video ?? ""} dit={mouvementMini(marcheur?.cle ?? "dos")!.salut} joue={joue} bas={outils} />;
    if (cle === "video") return <DansLaVideo image={image} dit={idee.textes[0]} joue={joue} bas={outils} />;
    const deux = cle === "dispute" || cle === "verdict";
    const pose: Pose = cle === "photo" ? PHOTOS_MINI[0].pose : AU_REBORD;
    const enNumero = joue && numero && !deux ? numero : undefined;
    const avecLui = cle === "photo" && ami && !enNumero ? ami : "";
    return (
      <ToileGrande
        idee={cle}
        textes={enNumero ? [] : [...idee.textes, ...(avecLui ? [IL_DIT[0]] : [])]}
        images={deux ? DUO.map((r) => imageDuRole(c, r) || costume(r)) : avecLui ? [image, avecLui] : [image]}
        photos={fondsDe(cle, c.role, [cle === "choix" || cle === "verdict" ? photoDuCatalogue("burger") : photoDuCatalogue(cle === "photo" ? "cafe" : "rooftop"), photoDuCatalogue("canape")])}
        poses={cle === "photo" ? [pose, ...(avecLui ? [aCote(pose, 0)] : [])] : []}
        badge={null}
        vit={joue}
        sansLui={Boolean(enNumero)}
        echelle={2 / 3}
        bas={outils}
        dessus={enNumero ? (hauteur) => {
          const h = (pose.h / GRANDE) * hauteur;
          return (
            <span style={{ position: "absolute", left: `${(pose.x / 1080) * 100}%`, top: ((pose.y - pose.h * (cle === "photo" ? ASSISE : 0.765)) / GRANDE) * hauteur, height: h, transform: "translateX(-50%)" }}>
              <AvecGeste geste={{ cle: enNumero.id, clip: enNumero.clip, image: enNumero.image, miroir: false, fini: enNumero.fini }} hauteur={h}>
                {null}
              </AvecGeste>
            </span>
          );
        } : undefined}
      />
    );
  };
  const la = IDEES[i];
  const attend = la.cle === "balade" ? enTournage : arrive && ferme(la.cle);
  return (
    <PleineScene
      decor={c.role}
      chez={chez}
      idees
      retour={retour}
      attente={attente}
      erreur={erreur}
      vue={
        <div
          className="pm-cr-defile"
          ref={defile}
          tabIndex={0}
          role="group"
          aria-label="Ce que tu peux créer"
          onScroll={(e) => {
            const d = e.currentTarget;
            const n = Math.round(d.scrollLeft / Math.max(1, d.clientWidth));
            if (n !== i && IDEES[n]) setI(n);
          }}
          onKeyDown={(e) => {
            const pas = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            if (!pas) return;
            e.preventDefault();
            aller(i + pas);
          }}
        >
          {IDEES.map((x, k) => (
            <section key={x.cle} aria-label={x.nom} aria-hidden={k !== i}>
              {Math.abs(k - i) < 2 ? vue(x.cle, k === i) : null}
            </section>
          ))}
        </div>
      }
      titre={pour ? <PourQui a={pour} /> : <h1>On crée quoi ?</h1>}
      droite={
        <button type="button" className="pm-cr-rond" onClick={changer} aria-label="Changer de Mini-moi" data-qui-joue={c.role}>
          <Tete src={image} role={c.role} />
        </button>
      }
      rappel={
        rappel ? (
          <button type="button" className="pm-cr-rappel" onClick={rappel.ouvrir} {...rappel.attributs}>
            <i />
            {rappel.mot}
          </button>
        ) : null
      }
      feuille={feuille}
    >
      <button
        type="button"
        className="pm-cr-btn"
        ref={outils}
        disabled={attend}
        onClick={() => (!ferme(la.cle) ? creer(la.cle) : la.cle === "balade" ? ouvrirMouvement(c.droitsMouvement[0] ?? "dos") : ouvrirRole(manque[0]))}
        data-c-est-parti={la.cle}
      >
        {la.signe ? <Trace t={la.signe} taille={22} /> : null}
        {attend ? (la.cle === "balade" ? "Il s’entraîne…" : "Ils arrivent…") : la.bouton}
      </button>
      <div className="pm-cr-bande" ref={bande} role="group" aria-label="Les idées">
        {IDEES.map((x, k) => (
          <button key={x.cle} type="button" aria-pressed={k === i} onClick={() => aller(k)} data-idee={x.cle} data-ferme={ferme(x.cle) ? "" : undefined}>
            <span className="v" style={{ backgroundImage: x.fond.map((f) => `url(${f})`).join(","), ...(x.fond.length > 1 ? { backgroundSize: "50% 100%", backgroundPosition: "0 0,100% 0", backgroundRepeat: "no-repeat" } : {}) }}>
              {(x.cle === "dispute" || x.cle === "verdict" ? DUO : [c.role]).map((r, n, deux) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={r} src={imageDuRole(c, r) || costume(r)} alt="" style={{ height: deux.length > 1 ? "88%" : "118%", left: deux.length > 1 ? `${28 + n * 44}%` : "50%" }} />
              ))}
              {ferme(x.cle) ? <Cadenas /> : null}
            </span>
            {x.nom}
          </button>
        ))}
      </div>
    </PleineScene>
  );
}

/** « Qui est sur la scène ? » */
export function QuiSurLaScene({ c, fermer, choisir, ouvrir, ouvrirMouvement, ouvrirAmi, inviter }: { c: CarnetPublic; fermer: () => void; choisir: (r: RoleMini) => void; ouvrir: (r: RoleMini) => void; ouvrirMouvement: (m: MouvementMini) => void; ouvrirAmi: (id: string) => void; inviter?: () => void }) {
  const carte = (r: { cle: RoleMini; nom: string }) => {
    const o = c.roles.find((x) => x.cle === r.cle);
    const arrive = c.seFabriquent.includes(r.cle);
    const sonImage = o?.image ?? (c.rire.essai?.role === r.cle && c.rire.essai.image ? c.rire.essai.image : costume(r.cle));
    return (
      <button key={r.cle} type="button" aria-pressed={c.role === r.cle} aria-label={o ? r.nom : `${r.nom}, ${arrive ? "il arrive" : "fermé"}`} onClick={() => (o ? choisir(r.cle) : ouvrir(r.cle))} style={{ backgroundImage: `url(${decorDe(r.cle).image})` }} data-coffre={r.cle} data-ouvert={o ? "" : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={sonImage} alt="" />
        <b>{arrive && !o ? "Il arrive…" : r.nom.replace(/^Mon /, "")}</b>
        {o || arrive ? null : <Cadenas />}
      </button>
    );
  };
  return (
    <FeuilleEnBas nom="Qui est sur la scène ?" fermer={fermer} data-qui-sur-la-scene>
      <h2>Qui est sur la scène ?</h2>
      {c.vente || SUPER_MINI.some((r) => c.roles.some((x) => x.cle === r.cle) || c.droits.includes(r.cle)) ? <div className="pm-cr-six super">{SUPER_MINI.map(carte)}</div> : null}
      <div className="pm-cr-six">{ROLES_MINI.map(carte)}</div>
      <h3>Pour rire</h3>
      <div className="pm-cr-six quatre">{RIRE_MINI.map(carte)}</div>
      {c.billet ? null : (
        <>
          <h3>Il marche</h3>
          <div className="pm-mouv" role="group" aria-label="Ses mouvements">
            {MOUVEMENTS_MINI.map((m) => {
              const x = c.mouvements.find((y) => y.cle === m.cle);
              const paye = c.droitsMouvement.includes(m.cle);
              return (
                <button key={m.cle} type="button" className={x ? "" : "ferme"} disabled={Boolean(x && !x.pret)} aria-label={x ? m.nom : `${m.nom}, ${paye ? "à ouvrir" : "fermé"}`} onClick={() => ouvrirMouvement(m.cle)} data-mouvement={m.cle} data-etat={x ? (x.pret ? "pret" : "tourne") : paye ? "paye" : "ferme"}>
                  <Trace t={m.cle} taille={26} />
                  <span>{x && !x.pret ? "Il s’entraîne…" : m.nom}</span>
                  {x || paye ? null : <Cadenas />}
                </button>
              );
            })}
          </div>
        </>
      )}
      {c.amis.length || inviter ? (
        <>
          <h3>Mes amis</h3>
          <RangeeAmis c={c} ouvrir={ouvrirAmi} inviter={inviter} />
        </>
      ) : null}
    </FeuilleEnBas>
  );
}

// ─── ce qui s'ouvre, montré avant de l'avoir ─────────────────────────────────────────────────────────────────────────────

const A_VENDRE: Record<Exclude<RoleMini, RoleRire> | MouvementMini, { titre: string; sous: string; dit: string }> = {
  dos: { titre: "Il marche devant toi", sous: "Tu filmes ta rue, il s’y promène. Avec ta tête.", dit: "Allez, suis-moi !" },
  recule: { titre: "Il recule en te parlant", sous: "Tu filmes ta rue, il s’y promène. Avec ta tête.", dit: "Dis-moi s’il y a un poteau." },
  court: { titre: "Il court vers toi", sous: "Tu filmes ta rue, il s’y promène. Avec ta tête.", dit: "Attends-moi !" },
  normal: { titre: "Toi, en Mini-moi", sous: "Avec ta tête.", dit: "Sors-moi de là !" },
  ange: { titre: "Ton Ange", sous: "La petite voix raisonnable.", dit: "Tu te lèves à 7 h." },
  demon: { titre: "Ton Démon", sous: "La petite voix qui t’entraîne.", dit: "Encore cinq minutes !" },
  super: { titre: "Ton Super Mini-moi", sous: "Il soulève les messages de tes amis, les casse, ou les imite.", dit: "Montre-moi un message." },
  heros: { titre: "Ton Héros", sous: "Il s’assoit au-dessus de la ville.", dit: "Sors-moi de là !" },
  detective: { titre: "Ton Détective", sous: "Il enquête sur tes amis.", dit: "C’est louche…" },
  showman: { titre: "Ton Showman", sous: "Il fait le show à ta place.", dit: "Lumière sur moi !" },
};
export const enVente = (x: Cible) => A_VENDRE[x as keyof typeof A_VENDRE] ?? { titre: roleMini(x as RoleMini).nom, sous: "Avec ta tête.", dit: roleMini(x as RoleMini).salut };
/** Les trois du trio, côte à côte. */
const COTE_A_COTE: Pose[] = [{ ...AU_REBORD, h: 520 }, { ...AU_REBORD, x: 236, h: 440 }, { ...AU_REBORD, x: 844, h: 430 }];
/** Ce qu'il va avoir (ou vient d'avoir), en plein écran : dans la rue, sur son rebord, ou les trois ensemble. */
export function EnVitrine({ c, cible, trio, dit, bas }: { c: Pick<CarnetPublic, "roles"> & Partial<Pick<CarnetPublic, "mouvements" | "rire">>; cible: Cible; trio?: boolean; dit?: string; bas?: RefObject<HTMLElement | null> }) {
  const [film, setFilm] = useState<{ de: string; v: HTMLVideoElement } | null>(null);
  const m = mouvementMini(cible);
  if (m) return <EnBalade key={m.cle} mouvement={m.cle} video={c.mouvements?.find((x) => x.cle === m.cle && x.pret)?.video ?? ""} dit={dit ?? m.salut} bas={bas} />;
  const role = trio ? "normal" : (cible as RoleMini);
  const d = decorDe(role === "ange" ? "normal" : role);
  const image = (r: RoleMini) => imageDuRole(c, r) || (c.rire?.essai?.role === r ? c.rire.essai.image : "") || costume(r);
  return (
    <>
      <ToileGrande idee="pensee" textes={[dit ?? enVente(role).dit]} images={trio ? ["normal" as const, "demon" as const, "ange" as const].map(image) : [image(role)]} photos={[d.image, d.muret]} film={film?.de === d.film ? film.v : null} poses={trio ? COTE_A_COTE : [{ ...AU_REBORD, h: 730 }]} badge={null} vit echelle={2 / 3} bas={bas} />
      <Film key={d.film} src={d.film} pret={(v) => setFilm({ de: d.film, v })} />
    </>
  );
}

export function Vendre({ c, cible, retour, attente, erreur, fabriquer, cadenas, payer, inviter, revenir }: { c: CarnetPublic; cible: Cible; retour: () => void; attente: string; erreur: string; /** payé, ou gagné : il s'ouvre */ fabriquer: (x: Cible) => void; cadenas: (x: Cible) => void; payer: (x: Cible) => void; inviter: () => void; revenir: (x: Cible) => void }) {
  const [x, setX] = useState<Cible>(cible);
  const outils = useRef<HTMLHeadingElement | null>(null);
  const m = mouvementMini(x);
  const fermes = ROLES_MINI.map((r) => r.cle).filter((r) => !c.roles.some((y) => y.cle === r));
  const pasPayes = fermes.filter((r) => !c.droits.includes(r));
  const lot = m ? [] : lotDe(pasPayes, x as RoleMini);
  const trio = lot.length > 1;
  const paye = m ? c.droitsMouvement.includes(m.cle) : c.droits.includes(x as RoleMini);
  const arrive = c.seFabriquent.includes(x as RoleMini);
  // (les autres du même genre, encore fermés)
  const seul = estRoleSuper(x);
  const delai = useDelaiSuper(seul);
  const autres: Cible[] = seul ? [] : m ? MOUVEMENTS_MINI.map((y) => y.cle).filter((y) => !c.mouvements.some((z) => z.cle === y)) : fermes.filter((r) => !TRIO.includes(r) || r === x);
  const chez = c.commerce.replace(/^chez\s+/i, "");
  const { titre, sous } = enVente(x);
  return (
    <PleineScene decor={m || trio ? "normal" : (x as RoleMini)} retour={retour} attente={attente} erreur={erreur} vue={<EnVitrine c={c} cible={x} trio={trio} dit={arrive ? "J’enfile mon costume !" : trio ? "On te manque, avoue." : undefined} bas={outils} />}>
      <div className="pm-cr-mots">
        <h1 ref={outils} data-a-ouvrir={x}>
          {trio ? nomLot(lot) : titre}
        </h1>
        <p>{trio ? "Ils ont toujours quelque chose à dire." : sous}</p>
        {seul && !paye && !arrive ? <DelaiSuper jours={delai} /> : null}
      </div>
      {autres.length > 1 && !trio ? (
        <div className="pm-cr-bande noms centre" role="group" aria-label="Les autres">
          {autres.map((y) => (
            <button key={y} type="button" aria-pressed={y === x} onClick={() => setX(y)} data-autre-cible={y}>
              {(y === "court" ? "Il court" : mouvementMini(y)?.nom) ?? roleMini(y as RoleMini).nom.replace(/^Mon /, "")}
            </button>
          ))}
        </div>
      ) : null}
      {arrive ? (
        <button type="button" className="pm-cr-btn or" disabled data-il-arrive>
          Une petite minute…
        </button>
      ) : paye ? (
        <button type="button" className="pm-cr-btn or" onClick={() => fabriquer(x)} data-ouvrir-paye>
          L’ouvrir
        </button>
      ) : c.cles > 0 && !seul ? (
        <button type="button" className="pm-cr-btn or" onClick={() => cadenas(x)} data-j-ouvre>
          L’ouvrir avec mon cadenas
        </button>
      ) : (
        <>
          {c.vente ? (
            <button type="button" className="pm-cr-btn or" onClick={() => payer(x)} data-facon="achat">
              {trio ? "Les" : "L’"}avoir pour {enEurosSeulement(x) ? enEuros(PRIX_MINI_CENTIMES) : enCreditsEtEuros(creditsPour(x, false))}
            </button>
          ) : null}
          {!seul && (c.commerce || c.revenir) ? (
            <div className="pm-cr-deux">
              {c.commerce ? (
                <button type="button" className="pm-cr-btn verre" onClick={inviter} aria-label={`Gratuit : un ami vient chez ${chez}`} data-facon="ami">
                  Gratuit avec un ami
                </button>
              ) : null}
              {c.revenir ? (
                <button type="button" className="pm-cr-btn verre" onClick={() => revenir(x)} aria-label={`Gratuit : je reviens chez ${chez}`} data-facon="retour">
                  Gratuit si j’y retourne
                </button>
              ) : null}
            </div>
          ) : null}
          {c.vente ? <small>Payé une fois, à toi pour toujours</small> : null}
        </>
      )}
    </PleineScene>
  );
}
