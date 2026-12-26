"use client";

/**
 * 🎬 FAIRE JOUER SON MINI-MOI (lot MC2, maquette https://claude.ai/artifact/JZvwP3zqYU1fTMP5GMCbkW, écrans 16 à 28 et 46) :
 *   · « Qu'est-ce que tu veux faire ? » : une photo, une pensée, une question, deux choix, Ange et Démon ;
 *   · la scène : ce qu'il voit est dessiné dans un canvas (`mini-scene.ts`), et c'est l'image exacte qu'il partage ;
 *   · un souvenir rouvert : « Refaire la même », « Partager ».
 */
import { useEffect, useRef, useState } from "react";
import { chargerMarche, type Marche } from "../marche";
import { Rond } from "./amis";
import { MOMENTS_DU_JOUR, type VideoDuJour, AMIS_PAR_SCENE, DIT_SUR_LE_BORD, IDEES_MINI, PHOTOS_MINI, rolesMontres, costume, deQui, ideeMini, ilYA, mouvementMini, nomCible, roleMini, type CarnetPublic, type IdeeMini, type MouvementMini, type PlaceMini, type RoleMini } from "@/lib/direct/mini-clikme";
import { BORD, HAUTE, LARGE, poseDansLImage, type Pose } from "@/lib/direct/mini-scene";
import { reduireImage } from "@/lib/direct/reduire-image";
import { Cadenas, EcranMini, Trace } from "../ecrans";
import { CLIP_MAX, filmer, formatDuClip } from "../film";
import { partagerFichier, partagerImage } from "../partage";
import { Toile, offertPar } from "../toile";
import { MaVoix } from "./voix";

export type SouvenirVu = CarnetPublic["souvenirs"][number];
/** Ce avec quoi la scène s'ouvre (une idée, ou un souvenir à refaire). */
export type Depart = { idee: IdeeMini; place?: PlaceMini; textes?: string[]; /** 👯 avec les Mini-moi qu'ils prêtent */ avec?: Avec[]; /** 🚶 en balade : ce mouvement */ mouvement?: MouvementMini };
export type Avec = { ami: string; role: RoleMini };
/** Ce qu'un ami dit, avant qu'on l'écrive à sa place. */
const IL_DIT = ["C’est moi qui ai tout mangé.", "J’ai peur des fourmis."];
const imageDuRole = (c: CarnetPublic, r: RoleMini) => c.roles.find((x) => x.cle === r)?.image ?? "";
const imageDuMoment = (id: string, n: number) => `/api/mini/moment?v=${encodeURIComponent(id)}&n=${n}`;
const photoDuCatalogue = (cle: string) => `/mini/photos/${cle}.webp`;

// ─── (16) « Qu'est-ce que tu veux faire ? » ──────────────────────────────────────────────────────────────────────────────

const VIGNETTES: Record<IdeeMini, { fond: string; photo?: string; signe?: string; film?: boolean; lire?: boolean }> = {
  photo: { fond: "#2c1b3a", photo: "parc" },
  video: { fond: "#2c1b3a", photo: "canape", film: true },
  balade: { fond: "#2c1b3a", photo: "parc", film: true },
  jour: { fond: "#2c1b3a", photo: "rooftop", lire: true },
  pensee: { fond: "#c4126a", signe: "« … »" },
  question: { fond: "#2450c8", signe: "?" },
  choix: { fond: "linear-gradient(90deg,#c4126a 50%,#2450c8 50%)", signe: "A / B" },
  dispute: { fond: "#2c1b3a", photo: "rooftop" },
  verdict: { fond: "#2c1b3a", photo: "cafe" },
};
export function QueFaire({ c, retour, onIdee, avecUnAmi, mouvement }: { c: CarnetPublic; /** 🚶 pas encore de mouvement : l'ouvrir */ mouvement: () => void; retour: () => void; onIdee: (i: IdeeMini) => void; avecUnAmi: () => void }) {
  const [mot, setMot] = useState("");
  return (
    <EcranMini retour={retour}>
      <h1 style={{ fontSize: 27 }}>Qu’est-ce que tu veux faire ?</h1>
      <div className="pm-idees">
        {IDEES_MINI.map((i) => {
          const v = VIGNETTES[i.cle];
          const manque: RoleMini[] = i.roles.filter((r) => !c.roles.some((x) => x.cle === r));
          const sansMarche = i.cle === "balade" && !c.mouvements.some((m) => m.pret);
          const enTournage = sansMarche && c.mouvements.length > 0;
          const ferme = manque.length > 0 || sansMarche;
          const roles: readonly RoleMini[] = i.roles.length ? i.roles : [c.role];
          return (
            <button key={i.cle} type="button" className="pm-idee" aria-label={ferme ? `${i.nom}, fermé` : i.nom} onClick={() => (enTournage ? setMot("Il s’entraîne. Une minute !") : sansMarche ? mouvement() : manque.length ? setMot("Il te faut ton Ange et ton Démon.") : onIdee(i.cle))} data-idee={i.cle} data-ferme={ferme ? "" : undefined}>
              <span className="pm-vignette" style={{ background: v.photo ? `center/cover url(${photoDuCatalogue(v.photo)})` : v.fond }}>
                {v.film ? <span className="pm-tourne">Ça filme</span> : null}
                {v.lire ? (
                  <span className="pm-lecture">
                    <Trace t="lire" taille={24} />
                  </span>
                ) : null}
                {v.signe ? <span className="pm-signe">{v.signe}</span> : null}
                {roles.map((r, k) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={r} src={manque.includes(r) ? costume(r) : imageDuRole(c, r)} alt="" style={{ left: roles.length > 1 ? `${28 + k * 44}%` : "50%", height: roles.length > 1 ? 96 : 122 }} />
                ))}
                {ferme ? <Cadenas /> : null}
              </span>
              <span>{i.nom}</span>
            </button>
          );
        })}
        <button type="button" className="pm-idee" onClick={avecUnAmi} data-idee="ami">
          <span className="pm-vignette" style={{ background: `center/cover url(${photoDuCatalogue("cafe")})` }}>
            {[imageDuRole(c, c.role), c.amis.find((a) => a.prets.length)?.prets[0].image ?? costume("normal")].map((src, k) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={k} src={src} alt="" style={{ left: `${28 + k * 44}%`, height: 96 }} />
            ))}
          </span>
          <span>Avec un ami</span>
        </button>
      </div>
      <p className="pm-sous" role="status">
        {mot}
      </p>
    </EcranMini>
  );
}

// ─── (17, 18, 20, 24 à 28) la scène ──────────────────────────────────────────────────────────────────────────────────────

type Garder = (o: { idee: IdeeMini; place: PlaceMini; textes: string[]; role: RoleMini; image: string }) => Promise<boolean>;
export function Studio({ c, depart, retour, changerRole, garder, encore, erreur, surprendre, preter, lireVideos }: { /** 📺 */ lireVideos: () => Promise<VideoDuJour[]>; c: CarnetPublic; depart: Depart; retour: () => void; changerRole: (r: RoleMini) => void; garder: Garder; encore: () => void; erreur: string; surprendre: (o: { place: PlaceMini; textes: string[]; role: RoleMini; amis: { id: string; role: RoleMini }[]; image: string }) => Promise<boolean>; preter: (r: RoleMini) => void }) {
  const idee = ideeMini(depart.idee)!;
  const [place, setPlace] = useState<PlaceMini>(depart.place ?? "photo");
  const [avec, setAvec] = useState<Avec[]>(depart.avec ?? []);
  const [textes, setTextes] = useState<string[]>(() => [...idee.textes.map((t, k) => depart.textes?.[k] ?? (depart.mouvement ? mouvementMini(depart.mouvement)!.salut : t)), ...(depart.avec ?? []).map((_, k) => IL_DIT[k])]);
  // (une photo du catalogue par sa clé, ou la sienne : elle ne quitte son téléphone que dans l'image finie)
  const [photo, setPhoto] = useState<string>(idee.cle === "dispute" ? "rooftop" : idee.cle === "verdict" ? "cafe" : PHOTOS_MINI[0].cle);
  const [siennes, setSiennes] = useState<string[]>(["", ""]);
  const [pose, setPose] = useState<Pose>(idee.cle === "balade" ? { x: 540, y: 1010, h: 620 } : PHOTOS_MINI[0].pose);
  // (ses amis dans la photo : à côté de lui, puis où il les glisse)
  const [posesAmis, setPosesAmis] = useState<(Pose | null)[]>([null, null]);
  const [change, setChange] = useState(false);
  const [prete, setPrete] = useState(false);
  const [envoi, setEnvoi] = useState<"" | "part" | "fait">("");
  const [mot, setMot] = useState("");
  const toile = useRef<HTMLCanvasElement | null>(null);
  const fichier = useRef<HTMLInputElement | null>(null);
  const pour = useRef(0);
  // 🎥 (MC7) sa vidéo, sa voix, le clip une fois tourné ; ⚖️ qui a raison
  const [film, setFilm] = useState<HTMLVideoElement | null>(null);
  const [adresseFilm, setAdresseFilm] = useState("");
  const [voix, setVoix] = useState<AudioBuffer | null>(null);
  const [force, setForce] = useState(0);
  const [clip, setClip] = useState<{ fichier: File; url: string } | null>(null);
  const [gagne, setGagne] = useState<0 | 1 | null>(null);
  const clipVideo = useRef<HTMLInputElement | null>(null);
  const [videos, setVideos] = useState<VideoDuJour[] | null>(null);
  const [laVideo, setLaVideo] = useState(0);
  const [moment, setMoment] = useState(0);
  useEffect(() => {
    if (idee.cle === "jour") void lireVideos().then(setVideos);
  }, [idee.cle, lireVideos]);
  const deFilm = idee.cle === "video" || idee.cle === "balade";
  // 🚶 en balade : un de ses mouvements, avec le Mini-moi qui l'a appris
  const balade = idee.cle === "balade";
  const marcheurs = c.mouvements.filter((m) => m.pret);
  const [mouvement, setMouvement] = useState<MouvementMini | null>(depart.mouvement ?? null);
  const marcheur = balade ? (marcheurs.find((m) => m.cle === mouvement) ?? marcheurs[0]) : undefined;
  const [marche, setMarche] = useState<Marche | null>(null);
  const roleJoue = marcheur?.role ?? c.role;
  const [saVideo, sens] = [marcheur?.video ?? "", marcheur?.cle];
  useEffect(() => {
    if (!saVideo || !sens) return;
    let parti = false;
    void chargerMarche(saVideo, sens)
      .then((m) => !parti && setMarche(m))
      .catch(() => !parti && setMot("Il a trébuché. Reviens dans un instant."));
    return () => {
      parti = true;
    };
  }, [saVideo, sens]);

  const avecPhoto = idee.cle === "photo" || idee.cle === "dispute" || idee.cle === "verdict";
  const devant = idee.cle === "photo" || deFilm;
  const libre = devant && place === "photo";
  const catalogue = PHOTOS_MINI.some((p) => p.cle === photo);
  const photos = avecPhoto ? [catalogue ? photoDuCatalogue(photo) : siennes[0]] : idee.cle === "choix" ? siennes : idee.cle === "jour" && videos?.[laVideo] ? [imageDuMoment(videos[laVideo].id, moment)] : [];
  const amis = avec.flatMap((a) => {
    const ami = c.amis.find((x) => x.id === a.ami);
    const image = ami?.prets.find((r) => r.cle === a.role)?.image;
    return ami && image ? [{ ...a, ami, image }] : [];
  });
  // 📺 les vidéos du jour : laquelle, et quel moment
  const duJour = idee.cle === "jour" ? (videos ?? [])[laVideo] : undefined;
  const cote = pose.x < 540 ? 1 : -1;
  const poses = [pose, ...amis.map((_, k) => posesAmis[k] ?? poseDansLImage({ ...pose, x: Math.min(840, Math.max(240, pose.x + (k ? -cote : cote) * 400)), y: pose.y + k * 60 }))];
  const pretables = c.amis.filter((a) => a.prets.length);
  const images = [...(idee.roles.length ? [...idee.roles] : [roleJoue]).map((r) => imageDuRole(c, r)), ...amis.map((a) => a.image)];
  const toucherAmi = (id: string) => {
    const k = avec.findIndex((a) => a.ami === id);
    setEnvoi("");
    setPosesAmis([null, null]);
    if (k >= 0) {
      setAvec(avec.filter((a) => a.ami !== id));
      setTextes(textes.filter((_, i) => i !== k + 1));
    } else {
      // (déjà complet : il prend la place du dernier)
      const n = Math.min(avec.length, AMIS_PAR_SCENE - 1);
      setAvec([...avec.slice(0, n), { ami: id, role: c.amis.find((x) => x.id === id)!.prets[0].cle }]);
      setTextes([...textes.slice(0, n + 1), IL_DIT[n]]);
    }
  };
  const badge = offertPar(c.commerce);

  const choisirPhoto = (cle: string) => {
    setPhoto(cle);
    setPose(PHOTOS_MINI.find((p) => p.cle === cle)?.pose ?? { x: 540, y: 1000, h: 520 });
    setEnvoi("");
  };
  const ajouter = (k: number) => {
    pour.current = k;
    fichier.current?.click();
  };
  const recevoir = async (f: File | undefined) => {
    if (!f) return;
    const image = await reduireImage(f, 1600, 0.88).catch(() => "");
    if (!image) return setMot("Cette photo ne s’ouvre pas. Essaie une autre.");
    setMot("");
    setSiennes((x) => x.map((y, k) => (k === pour.current ? image : y)));
    if (avecPhoto) choisirPhoto("mienne");
  };
  /** Sa vidéo choisie (ou filmée) : elle ne quitte pas son téléphone. */
  const recevoirFilm = (f: File | undefined) => {
    if (!f) return;
    setMot("");
    setFilm(null);
    setAdresseFilm(URL.createObjectURL(f));
  };
  const tourner = async () => {
    setMot("");
    setEnvoi("part");
    const image = toile.current!.toDataURL("image/jpeg", 0.88);
    const fichier = await filmer({ canvas: toile.current!, voix, film: deFilm ? film : null, parle: setForce }).catch(() => null);
    setForce(0);
    if (!fichier?.size) {
      setMot("Le clip n’a pas pu se faire. Réessaie.");
      return setEnvoi("");
    }
    setClip({ fichier, url: URL.createObjectURL(fichier) });
    const ok = await garder({ idee: idee.cle, place, textes, role: roleJoue, image });
    setEnvoi(ok ? "fait" : "");
  };
  const envoyer = async () => {
    if (deFilm || (voix && !amis.length)) return tourner();
    const image = toile.current!.toDataURL("image/jpeg", 0.88);
    if (amis.length) {
      setEnvoi("part");
      if (!(await surprendre({ place, textes, role: c.role, amis: amis.map((a) => ({ id: a.ami.id, role: a.role })), image }))) setEnvoi("");
      return;
    }
    if (envoi === "fait") return partagerImage(image);
    setEnvoi("part");
    // (le partage d'abord : le téléphone le refuse s'il ne suit pas tout de suite le geste)
    const [, ok] = await Promise.all([partagerImage(image).catch(() => undefined), garder({ idee: idee.cle, place, textes, role: c.role, image })]);
    setEnvoi(ok ? "fait" : "");
  };
  const ecrire = (k: number, t: string) => {
    setTextes((x) => x.map((y, i) => (i === k ? t : y)));
    setEnvoi("");
  };

  if (clip)
    return (
      <EcranMini
        retour={() => {
          setClip(null);
          setEnvoi("");
        }}
        titre={idee.nom}
        erreur={erreur}
      >
        <video src={clip.url} controls autoPlay loop playsInline style={{ display: "block", width: "100%", aspectRatio: `${LARGE} / ${HAUTE}`, borderRadius: 22, background: "#21132d" }} data-clip />
        <h1 style={{ marginTop: 18 }}>Ton clip est prêt !</h1>
        {envoi === "fait" ? (
          <p className="pm-sous" role="status" style={{ color: "#ffd23f" }} data-garde>
            C’est dans tes souvenirs
          </p>
        ) : null}
        <div className="pm-pousse" />
        <button type="button" className="pm-btn" onClick={() => void partagerFichier(clip.fichier)} data-partager-clip>
          Partager
        </button>
        <button type="button" className="pm-btn b" style={{ marginTop: 10 }} onClick={encore} data-encore>
          Une autre
        </button>
      </EcranMini>
    );
  const tourne = envoi === "part" && (deFilm || Boolean(voix));
  return (
    <EcranMini retour={retour} titre={idee.nom} erreur={mot || erreur}>
      {devant && !balade ? (
        <div className="pm-deux" role="group" aria-label="Où il est">
          {(
            [
              ["photo", deFilm ? "Dans la vidéo" : "Dans la photo"],
              ["bord", "Sur le bord"],
            ] as const
          ).map(([k, nom]) => (
            <button
              key={k}
              type="button"
              aria-pressed={place === k}
              onClick={() => {
                setPlace(k);
                setEnvoi("");
                const deja: string[] = [DIT_SUR_LE_BORD, idee.textes[0]];
                if (!deFilm && !avec.length && deja.includes(textes[0])) setTextes([k === "bord" ? DIT_SUR_LE_BORD : idee.textes[0]]);
              }}
              data-place={k}
            >
              {nom}
            </button>
          ))}
        </div>
      ) : null}
      <div style={{ position: "relative", flex: "none" }}>
        <Toile
          toile={toile}
          idee={idee.cle}
          place={place}
          textes={deFilm && !film ? [] : textes}
          pose={pose}
          poses={amis.length ? poses : undefined}
          badge={badge}
          images={images}
          photos={photos}
          film={film}
          source={duJour ? `YouTube · ${duJour.chaine}` : undefined}
          marche={balade ? marche : null}
          gagne={gagne}
          force={force}
          onPrete={setPrete}
          onPose={
            libre
              ? (p, k) => {
                  if (k) setPosesAmis(posesAmis.map((q, i) => (i === k - 1 ? p : (q ?? poses[i + 1] ?? null))));
                  else {
                    // (les autres restent où ils sont)
                    setPosesAmis(posesAmis.map((q, i) => q ?? poses[i + 1] ?? null));
                    setPose(p);
                  }
                  setEnvoi("");
                }
              : undefined
          }
        />
        {tourne ? <span className="pm-tourne">Ça filme</span> : null}
        {deFilm && !film ? (
          <button type="button" className="pm-filmer" onClick={() => clipVideo.current?.click()} data-filmer>
            <Trace t="plus" />
            Ta vidéo
          </button>
        ) : null}
        {idee.roles.length || tourne || balade ? null : (
          <button type="button" className="pm-changer" onClick={() => setChange((x) => !x)} aria-expanded={change} data-changer>
            <span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={images[0]} alt="" />
            </span>
            Changer
          </button>
        )}
        {idee.cle === "choix"
          ? [0, 1].map((k) => (
              <button key={k} type="button" className="pm-plus" style={{ left: `calc(${25 + k * 50}% - 24px)`, top: "11%" }} aria-label={`Une photo pour ${textes[k] || "ce choix"}`} onClick={() => ajouter(k)} data-photo-choix={k}>
                <Trace t="plus" />
              </button>
            ))
          : null}
        {libre && !tourne ? (
          <div className="pm-taille">
            {(
              [
                ["plus", "Plus grand", 1.12],
                ["moins", "Plus petit", 0.89],
              ] as const
            ).map(([t, nom, k]) => (
              <button
                key={t}
                type="button"
                aria-label={nom}
                onClick={() => {
                  setPose((p) => poseDansLImage({ ...p, h: p.h * k }));
                  setEnvoi("");
                }}
                data-taille={t}
              >
                <Trace t={t} taille={22} />
              </button>
            ))}
          </div>
        ) : null}
      </div>
      {change ? (
        <div className="pm-coffre">
          {rolesMontres(c.roles.map((r) => r.cle)).map((r) => {
            const o = c.roles.some((x) => x.cle === r.cle);
            return (
              <button
                key={r.cle}
                type="button"
                className={o ? "" : "ferme"}
                disabled={!o}
                aria-pressed={c.role === r.cle}
                aria-label={o ? r.nom : `${r.nom}, fermé`}
                onClick={() => {
                  changerRole(r.cle);
                  setChange(false);
                  setEnvoi("");
                }}
                data-changer-pour={r.cle}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={o ? imageDuRole(c, r.cle) : costume(r.cle)} alt="" />
                {o ? null : <Cadenas />}
              </button>
            );
          })}
        </div>
      ) : null}
      {avecPhoto ? (
        <div className="pm-photos">
          {PHOTOS_MINI.map((p) => (
            <button key={p.cle} type="button" aria-label={p.nom} aria-pressed={photo === p.cle} onClick={() => choisirPhoto(p.cle)} style={{ backgroundImage: `url(${photoDuCatalogue(p.cle)})` }} data-photo={p.cle} />
          ))}
          <button type="button" className="mienne" aria-label="Ma photo" aria-pressed={!catalogue} onClick={() => ajouter(0)} style={siennes[0] ? { backgroundImage: `url(${siennes[0]})` } : undefined} data-ma-photo>
            <Trace t="plus" />
          </button>
        </div>
      ) : null}
      {idee.cle === "photo" && pretables.length ? (
        <div className="pm-amis" style={{ marginTop: 14 }} role="group" aria-label="Avec un ami">
          {pretables.map((a) => (
            <button key={a.id} type="button" aria-pressed={avec.some((x) => x.ami === a.id)} onClick={() => toucherAmi(a.id)} data-avec={a.id}>
              <Rond a={a} taille={54} />
              <span>{a.prenom}</span>
            </button>
          ))}
        </div>
      ) : null}
      {amis.some((a) => a.ami.prets.length > 1)
        ? amis.map((a) => (
            <div key={a.ami.id} className="pm-coffre" role="group" aria-label={`Quel Mini-moi ${deQui(a.ami.prenom)}`}>
              {a.ami.prets.map((r) => (
                <button key={r.cle} type="button" aria-pressed={a.role === r.cle} aria-label={roleMini(r.cle).nom.replace(/^Mon /, "")} onClick={() => setAvec(avec.map((x) => (x.ami === a.ami.id ? { ...x, role: r.cle } : x)))} data-role-ami={r.cle}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.image} alt="" />
                </button>
              ))}
            </div>
          ))
        : null}
      <input ref={fichier} type="file" accept="image/*" hidden onChange={(e) => void recevoir(e.target.files?.[0]).finally(() => (e.target.value = ""))} data-fichier-photo />
      {deFilm ? (
        <>
          <input ref={clipVideo} type="file" accept="video/*" hidden onChange={(e) => {
              recevoirFilm(e.target.files?.[0]);
              e.target.value = "";
            }} data-fichier-video />
          {adresseFilm ? (
            // (posée dans la page, à peine visible : l'iPhone ne la lit pas sinon)
            <video
              key={adresseFilm}
              src={adresseFilm}
              muted
              loop
              playsInline
              autoPlay
              aria-hidden
              style={{ position: "absolute", width: 2, height: 2, opacity: 0.01, pointerEvents: "none" }}
              onLoadedData={(e) => {
                setFilm(e.currentTarget);
                void e.currentTarget.play().catch(() => undefined);
              }}
              onError={() => {
                setAdresseFilm("");
                setMot("Cette vidéo ne s’ouvre pas. Essaie une autre.");
              }}
            />
          ) : null}
          {film ? (
            <button type="button" className="pm-lien" style={{ marginTop: 4 }} onClick={() => clipVideo.current?.click()} data-autre-video>
              Une autre vidéo
            </button>
          ) : (
            <p className="pm-sous" style={{ marginTop: 12 }}>
              {CLIP_MAX} secondes au plus
            </p>
          )}
        </>
      ) : null}
      {idee.cle === "jour" && videos ? (
        videos.length ? (
          <>
            <div className="pm-photos" style={{ gridTemplateColumns: "repeat(4,minmax(0,1fr))" }} role="group" aria-label="Quelle vidéo">
              {videos.map((v, k) => (
                <button
                  key={v.id}
                  type="button"
                  aria-label={v.titre}
                  aria-pressed={laVideo === k}
                  onClick={() => {
                    setLaVideo(k);
                    setMoment(0);
                    setEnvoi("");
                  }}
                  style={{ backgroundImage: `url(${imageDuMoment(v.id, 0)})` }}
                  data-video-du-jour={k}
                />
              ))}
            </div>
            <span className="pm-l">Le moment que tu commentes</span>
            <div className="pm-photos" style={{ gridTemplateColumns: "repeat(4,minmax(0,1fr))", marginTop: 6 }} role="group" aria-label="Quel moment">
              {Array.from({ length: MOMENTS_DU_JOUR }, (_, k) => (
                <button
                  key={k}
                  type="button"
                  aria-label={`Moment ${k + 1}`}
                  aria-pressed={moment === k}
                  onClick={() => {
                    setMoment(k);
                    setEnvoi("");
                  }}
                  style={{ backgroundImage: duJour ? `url(${imageDuMoment(duJour.id, k)})` : undefined }}
                  data-moment={k}
                />
              ))}
            </div>
          </>
        ) : (
          <p className="pm-sous" style={{ marginTop: 14 }}>
            Les vidéos d’aujourd’hui arrivent. Reviens tout à l’heure.
          </p>
        )
      ) : null}
      {marcheurs.length > 1 && balade ? (
        <div className="pm-mouv" role="group" aria-label="Son mouvement">
          {marcheurs.map((m) => (
            <button
              key={m.cle}
              type="button"
              aria-pressed={marcheur?.cle === m.cle}
              onClick={() => {
                if (marcheur?.cle === m.cle) return;
                setMarche(null);
                setMouvement(m.cle);
                setTextes([mouvementMini(m.cle)!.salut]);
              }}
              data-marche={m.cle}
            >
              <Trace t={m.cle} taille={30} />
              <span>{nomCible(m.cle)}</span>
            </button>
          ))}
        </div>
      ) : null}
      {idee.cle === "verdict" ? (
        <div className="pm-deux" style={{ margin: "14px 0 0" }} role="group" aria-label="Qui a raison ?">
          {(["Le Démon a raison", "L’Ange a raison"] as const).map((nom, k) => (
            <button key={nom} type="button" aria-pressed={gagne === k} onClick={() => {
                setGagne(gagne === k ? null : (k as 0 | 1));
                setEnvoi("");
              }} data-raison={k}>
              {nom}
            </button>
          ))}
        </div>
      ) : null}
      <div className={idee.textes.length > 1 && idee.cle === "choix" ? "pm-cote" : ""}>
        {textes.map((t, k) => (
          <label key={k} className="pm-l">
            {devant || idee.cle === "jour" ? (k ? `Ce que dit ${amis[k - 1]?.ami.prenom ?? "ton ami"}` : amis.length ? "Ce que je dis" : "Ce qu’il dit") : idee.roles.length ? (k ? "Mon Ange dit" : "Mon Démon dit") : idee.cle === "choix" ? (k ? "Ou" : "Plutôt") : idee.cle === "question" ? "Ta question" : "Ta pensée"}
            <input className="pm-champ" value={t} maxLength={idee.max} onChange={(e) => ecrire(k, e.target.value)} onFocus={(e) => e.target.select()} data-dire={k} />
          </label>
        ))}
      </div>
      {!idee.roles.length && idee.cle !== "choix" && !amis.length && formatDuClip() ? (
        <MaVoix
          voix={voix}
          onVoix={(v) => {
            setVoix(v);
            setEnvoi("");
          }}
          onMot={setMot}
        />
      ) : null}
      {amis.length && !c.pretes.length ? (
        <button type="button" className="pm-regle" role="switch" aria-checked={false} onClick={() => preter(c.role)} data-preter-aussi>
          <span style={{ flex: 1 }}>
            <b>Je prête le mien aussi</b>
            <small>{amis[0].ami.prenom} pourra se venger</small>
          </span>
          <span className="pm-inter">
            <i />
          </span>
        </button>
      ) : null}
      <div className="pm-pousse" />
      {envoi === "fait" ? (
        <p className="pm-sous" role="status" style={{ color: "#ffd23f", margin: "0 0 10px" }} data-garde>
          C’est dans tes souvenirs
        </p>
      ) : null}
      <button type="button" className="pm-btn" disabled={!prete || envoi === "part" || (deFilm && !film) || (balade && !marche) || (idee.cle === "jour" && !duJour) || (idee.cle === "verdict" && gagne === null) || !textes.some((t) => t.trim()) || (amis.length > 0 && !c.pretes.length)} onClick={() => void envoyer()} data-partager>
        {tourne ? "Ça filme…" : envoi === "part" ? "Un instant…" : deFilm || (voix && !amis.length) ? "Faire mon clip" : amis.length ? "Envoyer la surprise" : envoi === "fait" ? "Partager encore" : "Partager"}
      </button>
      {envoi === "fait" ? (
        <button type="button" className="pm-btn b" style={{ marginTop: 10 }} onClick={encore} data-encore>
          Une autre
        </button>
      ) : null}
    </EcranMini>
  );
}

// ─── (46) un souvenir rouvert ────────────────────────────────────────────────────────────────────────────────────────────

/** Un souvenir en image : sa scène, déjà complète ; son avis, redessiné (il était assis devant la photo du pro). */
export function ImageDuSouvenir({ c, x, toile }: { c: CarnetPublic; x: SouvenirVu; toile: React.RefObject<HTMLCanvasElement | null> }) {
  if (x.scene)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={x.photo} alt={x.phrase} style={{ display: "block", width: "100%", aspectRatio: `${LARGE} / ${HAUTE}`, borderRadius: 22, background: "#21132d" }} />
    );
  const phrase = x.phrase.length > 90 ? `${x.phrase.slice(0, 88).trimEnd()}…` : x.phrase;
  return <Toile toile={toile} idee="photo" place="bord" textes={[phrase]} pose={{ x: 540, y: BORD, h: 640 }} badge={offertPar(x.lieu)} images={[imageDuRole(c, x.role) || c.roles[0].image]} photos={[x.photo ?? ""]} />;
}
export function UnSouvenir({ c, x, retour, refaire, retirer, attente, erreur }: { c: CarnetPublic; x: SouvenirVu; retour: () => void; refaire: () => void; retirer: () => void; attente: string; erreur: string }) {
  const toile = useRef<HTMLCanvasElement | null>(null);
  const possible = !x.scene || ((x.scene.idee !== "balade" || c.mouvements.some((m) => m.pret)) && (ideeMini(x.scene.idee)?.roles ?? []).every((r) => c.roles.some((y) => y.cle === r)));
  return (
    <EcranMini retour={retour} titre={ilYA(x.le)} attente={attente} erreur={erreur}>
      <ImageDuSouvenir c={c} x={x} toile={toile} />
      <h1 style={{ marginTop: 18 }}>Lui, il s’en souvient</h1>
      {x.avec?.length ? <p className="pm-sous">Avec {x.avec.join(" et ")}</p> : null}
      <div className="pm-pousse" />
      {possible ? (
        <button type="button" className="pm-btn" onClick={refaire} data-refaire>
          {x.scene && !x.surprise ? "Refaire la même" : "En faire une autre"}
        </button>
      ) : null}
      <button type="button" className="pm-btn b" style={{ marginTop: 10 }} onClick={() => void partagerImage(x.scene ? (x.photo ?? "") : toile.current!.toDataURL("image/jpeg", 0.88)).catch(() => undefined)} data-partager-souvenir>
        Partager
      </button>
      {x.scene ? (
        <button type="button" className="pm-lien" onClick={retirer} data-retirer-souvenir>
          Retirer ce souvenir
        </button>
      ) : null}
    </EcranMini>
  );
}
