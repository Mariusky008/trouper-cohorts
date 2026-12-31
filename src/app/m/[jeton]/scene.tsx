"use client";

/**
 * 🎬 L'ATELIER DE « CRÉER » (`docs/univers/album.md` § 33) : la scène en grand, dessinée dans un canvas (`mini-scene-grande.ts`) ;
 * c'est l'image exacte qu'il envoie. Puis le clip prêt, et un souvenir rouvert.
 */
import { useRef, useState, type ReactNode } from "react";
import { AMIS_PAR_SCENE, PHOTOS_MINI, deQui, ideeMini, ilYA, mouvementMini, nomCible, roleMini, type CarnetPublic, type IdeeMini, type MouvementMini, type PlaceMini, type RoleMini } from "@/lib/direct/mini-clikme";
import type { Pose } from "@/lib/direct/mini-scene";
import { poseDansLaGrande } from "@/lib/direct/mini-scene-grande";
import { reduireImage } from "@/lib/direct/reduire-image";
import { Trace } from "../ecrans";
import { CLIP_MAX, filmer, formatDuClip } from "../film";
import { AVEC_MES_AMIS, enFichier, partagerAilleurs, partagerFichier, partagerImage, type Conversation } from "../partage";
import { PleineScene, Tete } from "../pleine";
import { Toile, ToileGrande, offertPar } from "../toile";
import { Rond } from "./amis";
import { EN_BALADE, Film, IL_DIT, PourQui, aCote, fondsDe, imageDuRole, photoDuCatalogue, useMarche } from "./creer";
import { J_ECOUTE, MaVoix } from "./voix";

export type SouvenirVu = CarnetPublic["souvenirs"][number];
/** Ce avec quoi la scène s'ouvre (une idée, ou un souvenir à refaire). */
export type Depart = { idee: IdeeMini; place?: PlaceMini; textes?: string[]; /** 👯 avec les Mini-moi qu'ils prêtent */ avec?: Avec[]; /** 🚶 en balade : ce mouvement */ mouvement?: MouvementMini };
export type Avec = { ami: string; role: RoleMini };

type Garder = (o: { idee: IdeeMini; place: PlaceMini; textes: string[]; role: RoleMini; image: string }) => Promise<boolean>;
export function Studio({ c, pour: qui, chez, depart, retour, changer, garder, encore, erreur, surprendre, preter, feuille }: { c: CarnetPublic; /** 💬 pour qui il crée : un seul bouton le lui envoie */ pour?: Conversation; chez: { nav: ReactNode; cote: ReactNode }; depart: Depart; retour: () => void; /** « Qui est sur la scène ? » */ changer: () => void; garder: Garder; encore: () => void; erreur: string; surprendre: (o: { place: PlaceMini; textes: string[]; role: RoleMini; amis: { id: string; role: RoleMini }[]; image: string }) => Promise<boolean>; preter: (r: RoleMini) => void; feuille?: ReactNode }) {
  const idee = ideeMini(depart.idee)!;
  const [avec, setAvec] = useState<Avec[]>(depart.avec ?? []);
  const [textes, setTextes] = useState<string[]>(() => {
    // (deux choix, d'avant : « Resto » et « Canapé », en deux textes)
    const deja = depart.textes && depart.textes.length > idee.textes.length ? [depart.textes.filter(Boolean).join(" ou ") + "\u00a0?"] : depart.textes;
    return [...idee.textes.map((t, k) => deja?.[k] ?? (depart.mouvement ? mouvementMini(depart.mouvement)!.salut : t)), ...(depart.avec ?? []).map((_, k) => IL_DIT[k])];
  });
  // (une photo du catalogue par sa clé, ou la sienne : elle ne quitte son téléphone que dans l'image finie)
  const [photo, setPhoto] = useState<string>(idee.cle === "dispute" ? "rooftop" : idee.cle === "verdict" ? "burger" : PHOTOS_MINI[0].cle);
  const [siennes, setSiennes] = useState<string[]>(["", ""]);
  const [pose, setPose] = useState<Pose>(idee.cle === "photo" ? PHOTOS_MINI[0].pose : { x: 540, y: 1240, h: 640 });
  // (ses amis dans la photo : à côté de lui, puis où il les glisse)
  const [posesAmis, setPosesAmis] = useState<(Pose | null)[]>([null, null]);
  const [montreAmis, setMontreAmis] = useState(Boolean(depart.avec?.length));
  const [prete, setPrete] = useState(false);
  const [envoi, setEnvoi] = useState<"" | "part" | "fait">("");
  const [mot, setMot] = useState("");
  const toile = useRef<HTMLCanvasElement | null>(null);
  const outils = useRef<HTMLDivElement | null>(null);
  const fichier = useRef<HTMLInputElement | null>(null);
  const pour = useRef(0);
  // 🎥 (MC7) sa vidéo, sa voix, le clip une fois tourné ; ⚖️ qui a raison
  const [film, setFilm] = useState<HTMLVideoElement | null>(null);
  const [adresseFilm, setAdresseFilm] = useState("");
  const [voix, setVoix] = useState<AudioBuffer | null>(null);
  const [force, setForce] = useState(0);
  const [part, setPart] = useState(false);
  const [clip, setClip] = useState<{ fichier: File; url: string } | null>(null);
  const [gagne, setGagne] = useState<0 | 1 | null>(null);
  const clipVideo = useRef<HTMLInputElement | null>(null);
  // 🚶 en balade : un de ses mouvements, avec le Mini-moi qui l'a appris
  const balade = idee.cle === "balade";
  const deFilm = idee.cle === "video" || balade;
  const marcheurs = c.mouvements.filter((m) => m.pret);
  const [mouvement, setMouvement] = useState<MouvementMini | null>(depart.mouvement ?? null);
  const marcheur = balade ? (marcheurs.find((m) => m.cle === mouvement) ?? marcheurs[0]) : undefined;
  const [poseMarche, setPoseMarche] = useState<Pose | null>(null);
  const marche = useMarche(marcheur?.video ?? "", marcheur?.cle, () => setMot("Il a trébuché. Reviens dans un instant."));
  const roleJoue = marcheur?.role ?? c.role;

  const deux = idee.cle === "dispute" || idee.cle === "verdict";
  const avecPhoto = idee.cle === "photo" || deux;
  const libre = idee.cle === "photo" || deFilm;
  const mienne = photo === "mienne";
  const laPhoto = mienne ? siennes[0] : photoDuCatalogue(photo);
  const amis = avec.flatMap((a) => {
    const ami = c.amis.find((x) => x.id === a.ami);
    const image = ami?.prets.find((r) => r.cle === a.role)?.image;
    return ami && image ? [{ ...a, ami, image }] : [];
  });
  const laPose = balade ? (poseMarche ?? EN_BALADE[marcheur?.cle ?? "dos"]) : pose;
  const poses = libre ? [laPose, ...amis.map((_, k) => posesAmis[k] ?? aCote(laPose, k))] : [];
  const pretables = c.amis.filter((a) => a.prets.length);
  const images = [...(idee.roles.length ? [...idee.roles] : [roleJoue]).map((r) => imageDuRole(c, r) || c.roles[0].image), ...amis.map((a) => a.image)];
  const bouger = (p: Pose) => (balade ? setPoseMarche(p) : setPose(p));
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

  const choisirPhoto = (cle: string) => {
    setPhoto(cle);
    setPose(PHOTOS_MINI.find((p) => p.cle === cle)?.pose ?? { x: 540, y: 1240, h: 640 });
    setPosesAmis([null, null]);
    setEnvoi("");
  };
  const ajouter = (k: number) => {
    pour.current = k;
    fichier.current?.click();
  };
  const recevoir = async (f: File | undefined) => {
    if (!f) return;
    const image = await reduireImage(f, 1920, 0.88).catch(() => "");
    if (!image) return setMot("Cette photo ne s’ouvre pas. Essaie une autre.");
    setMot("");
    setSiennes((x) => x.map((y, k) => (k === pour.current ? image : y)));
    setEnvoi("");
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
    const ok = await garder({ idee: idee.cle, place: "photo", textes, role: roleJoue, image });
    setEnvoi(ok ? "fait" : "");
  };
  const envoyer = async () => {
    if (deFilm || (voix && !amis.length)) return tourner();
    const image = toile.current!.toDataURL("image/jpeg", 0.88);
    if (amis.length) {
      setEnvoi("part");
      if (!(await surprendre({ place: "photo", textes, role: c.role, amis: amis.map((a) => ({ id: a.ami.id, role: a.role })), image }))) setEnvoi("");
      return;
    }
    if (qui) {
      setMot("");
      setEnvoi("part");
      if (envoi !== "fait") void garder({ idee: idee.cle, place: "photo", textes, role: c.role, image });
      if (!(await chezLui(await enFichier(image)))) setEnvoi("");
      return;
    }
    if (envoi === "fait") return partagerImage(image);
    setEnvoi("part");
    // (le partage d'abord : le téléphone le refuse s'il ne suit pas tout de suite le geste)
    const part = partagerImage(image).catch(() => undefined);
    const ok = await garder({ idee: idee.cle, place: "photo", textes, role: c.role, image });
    setEnvoi(ok ? "fait" : "");
    await part;
  };
  /** 💬 Dans sa conversation, qui s'ouvre. */
  const chezLui = async (f: File) => {
    const rate = await (AVEC_MES_AMIS.current?.envoyer(qui!, f) ?? Promise.resolve("Ça n’a pas marché. Réessaie.")).catch(() => "Ça n’a pas marché. Réessaie.");
    if (rate) setMot(rate);
    else AVEC_MES_AMIS.current?.aller(qui!);
    return !rate;
  };
  /** 📤 WhatsApp, ses réseaux, ou son téléphone. */
  const ailleurs = () => {
    const image = toile.current!.toDataURL("image/jpeg", 0.88);
    if (envoi !== "fait") void garder({ idee: idee.cle, place: "photo", textes, role: c.role, image }).then((ok) => ok && setEnvoi("fait"));
    void enFichier(image).then(partagerAilleurs);
  };
  const ecrire = (k: number, t: string) => {
    setTextes((x) => x.map((y, i) => (i === k ? t : y)));
    setEnvoi("");
  };

  if (clip)
    return (
      <PleineScene
        decor={c.role}
        retour={() => {
          setClip(null);
          setEnvoi("");
        }}
        chez={chez}
        erreur={mot || erreur}
        titre={qui ? <PourQui a={qui} /> : <h1>Ton clip est prêt !</h1>}
        vue={<LeClip src={clip.url} />}
      >
        {envoi === "fait" ? (
          <p className="pm-cr-dit" role="status" data-garde>
            C’est dans tes souvenirs
          </p>
        ) : null}
        <div className="pm-cr-rangee">
          <button
            type="button"
            className="pm-cr-btn"
            disabled={part}
            onClick={() => {
              if (!qui) return void partagerFichier(clip.fichier);
              setMot("");
              setPart(true);
              void chezLui(clip.fichier).then(() => setPart(false));
            }}
            data-partager-clip
          >
            <Trace t="envoi" taille={22} />
            {part ? "Ça part…" : qui ? `Envoyer à ${qui.prenom}` : "Envoyer"}
          </button>
          {qui ? (
            <button type="button" className="pm-cr-rond" onClick={() => void partagerAilleurs(clip.fichier)} aria-label="Partager ailleurs" data-partager-ailleurs>
              <Trace t="partager" taille={23} />
            </button>
          ) : null}
        </div>
        <button type="button" className="pm-cr-lien" onClick={encore} data-encore>
          Une autre
        </button>
      </PleineScene>
    );
  const tourne = envoi === "part" && (deFilm || Boolean(voix));
  const sansFilm = deFilm && !film;
  const nomDuTexte = (k: number) => (deux ? (k ? "Mon Ange dit" : "Mon Démon dit") : k ? `Ce que dit ${amis[k - 1]?.ami.prenom ?? "ton ami"}` : amis.length ? "Ce que je dis" : idee.cle === "question" ? "Ta question" : idee.cle === "pensee" ? "Ta pensée" : idee.cle === "choix" ? "Tes deux choix" : "Ce qu’il dit");
  const seul = !idee.roles.length && !balade && !tourne;
  return (
    <PleineScene
      decor={c.role}
      retour={retour}
      erreur={mot && mot !== J_ECOUTE ? mot : erreur}
      outils={outils}
      feuille={feuille}
      chez={chez}
      titre={qui ? <PourQui a={qui} petit={libre} /> : <span style={{ flex: 1 }} />}
      droite={
        tourne ? null : (
          <>
            {idee.cle === "photo" && pretables.length ? (
              <button type="button" className="pm-cr-rond" aria-pressed={montreAmis} aria-label="Avec un ami" onClick={() => setMontreAmis((x) => !x)} data-avec-un-ami>
                <Trace t="avec" taille={22} />
              </button>
            ) : null}
            {libre && !sansFilm
              ? (
                  [
                    ["moins", "Plus petit", 0.89],
                    ["plus", "Plus grand", 1.12],
                  ] as const
                ).map(([t, nom, k]) => (
                  <button
                    key={t}
                    type="button"
                    className="pm-cr-rond"
                    aria-label={nom}
                    onClick={() => {
                      bouger(poseDansLaGrande({ ...laPose, h: laPose.h * k }));
                      setEnvoi("");
                    }}
                    data-taille={t}
                  >
                    <Trace t={t} taille={22} />
                  </button>
                ))
              : null}
            {seul ? (
              <button type="button" className="pm-cr-rond" onClick={changer} aria-label="Changer de Mini-moi" data-changer>
                <Tete src={images[0]} role={c.role} />
              </button>
            ) : null}
          </>
        )
      }
      vue={
        <>
          <ToileGrande
            toile={toile}
            idee={idee.cle}
            textes={sansFilm ? [] : textes}
            images={images}
            photos={fondsDe(idee.cle, c.role, idee.cle === "choix" ? [siennes[0] || photoDuCatalogue("burger"), siennes[1] || photoDuCatalogue("canape")] : deFilm ? [balade ? "/mini/creer/rue.jpg" : "/mini/creer/video.jpg"] : [laPhoto])}
            poses={poses}
            badge={offertPar(c.commerce)}
            film={film}
            marche={balade ? marche : null}
            gagne={gagne}
            force={force}
            echelle={deFilm || voix ? 2 / 3 : 1}
            onPrete={setPrete}
            bas={outils}
            onPose={
              libre && !sansFilm
                ? (p, k) => {
                    // (les autres restent où ils sont)
                    if (amis.length) setPosesAmis(posesAmis.map((q, i) => (k && i === k - 1 ? p : (q ?? poses[i + 1] ?? null))));
                    if (!k) bouger(p);
                    setEnvoi("");
                  }
                : undefined
            }
          />
          {tourne ? <span className="pm-cr-filme">Ça filme</span> : null}
          {sansFilm ? (
            <button type="button" className="pm-cr-vide" onClick={() => clipVideo.current?.click()} data-filmer>
              <span>
                <i>
                  <Trace t="plus" taille={34} />
                </i>
                {balade ? "Filme ta rue" : "Ta vidéo"}
                <small>{CLIP_MAX} secondes au plus</small>
              </span>
            </button>
          ) : null}
          {adresseFilm ? (
            <Film
              key={adresseFilm}
              src={adresseFilm}
              pret={setFilm}
              rate={() => {
                setAdresseFilm("");
                setMot("Cette vidéo ne s’ouvre pas. Essaie une autre.");
              }}
            />
          ) : null}
        </>
      }
    >
      <input ref={fichier} type="file" accept="image/*" hidden onChange={(e) => void recevoir(e.target.files?.[0]).finally(() => (e.target.value = ""))} data-fichier-photo />
      {deFilm ? (
        <input
          ref={clipVideo}
          type="file"
          accept="video/*"
          hidden
          onChange={(e) => {
            recevoirFilm(e.target.files?.[0]);
            e.target.value = "";
          }}
          data-fichier-video
        />
      ) : null}
      {avecPhoto ? (
        <div className="pm-cr-bande petites" role="group" aria-label="La photo">
          <button type="button" aria-label="Ma photo" aria-pressed={mienne} onClick={() => ajouter(0)} data-ma-photo>
            <span className="v" style={siennes[0] ? { backgroundImage: `url(${siennes[0]})` } : undefined}>
              <Trace t="plus" />
            </span>
          </button>
          {[...(idee.cle === "verdict" ? [{ cle: "burger", nom: "Le burger" }] : []), ...PHOTOS_MINI].map((p) => (
            <button key={p.cle} type="button" aria-label={p.nom} aria-pressed={photo === p.cle} onClick={() => choisirPhoto(p.cle)} data-photo={p.cle}>
              <span className="v" style={{ backgroundImage: `url(${photoDuCatalogue(p.cle)})` }} />
            </button>
          ))}
        </div>
      ) : null}
      {idee.cle === "choix" ? (
        <div className="pm-cr-bande petites" role="group" aria-label="Tes deux photos">
          {[0, 1].map((k) => (
            <button key={k} type="button" aria-label={k ? "La photo de droite" : "La photo de gauche"} onClick={() => ajouter(k)} data-photo-choix={k}>
              <span className="v" style={{ backgroundImage: `linear-gradient(#160d1f59,#160d1f59),url(${siennes[k] || photoDuCatalogue(k ? "canape" : "burger")})` }}>
                <Trace t="plus" />
              </span>
            </button>
          ))}
        </div>
      ) : null}
      {montreAmis && idee.cle === "photo" ? (
        <div className="pm-cr-bande petites" role="group" aria-label="Avec un ami">
          {pretables.map((a) => (
            <button key={a.id} type="button" aria-pressed={avec.some((x) => x.ami === a.id)} onClick={() => toucherAmi(a.id)} data-avec={a.id}>
              <span style={{ display: "grid", placeItems: "center", marginBottom: 4 }}>
                <Rond a={a} taille={50} />
              </span>
              {a.prenom}
            </button>
          ))}
          {amis
            .filter((a) => a.ami.prets.length > 1)
            .flatMap((a) =>
              a.ami.prets.map((r) => (
                <button key={`${a.ami.id} ${r.cle}`} type="button" aria-pressed={a.role === r.cle} aria-label={`${roleMini(r.cle).nom.replace(/^Mon /, "")} ${deQui(a.ami.prenom)}`} onClick={() => setAvec(avec.map((x) => (x.ami === a.ami.id ? { ...x, role: r.cle } : x)))} data-role-ami={r.cle}>
                  <span className="v">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={r.image} alt="" style={{ height: 50 }} />
                  </span>
                </button>
              )),
            )}
        </div>
      ) : null}
      {marcheurs.length > 1 && balade && !tourne ? (
        <div className="pm-cr-bande noms" role="group" aria-label="Son mouvement">
          {marcheurs.map((m) => (
            <button
              key={m.cle}
              type="button"
              aria-pressed={marcheur?.cle === m.cle}
              onClick={() => {
                if (marcheur?.cle === m.cle) return;
                setMouvement(m.cle);
                setPoseMarche(null);
                setTextes([mouvementMini(m.cle)!.salut]);
              }}
              data-marche={m.cle}
            >
              {nomCible(m.cle)}
            </button>
          ))}
        </div>
      ) : null}
      {idee.cle === "verdict" ? (
        <div className="pm-cr-choix" role="group" aria-label="Qui a raison ?">
          {(["Le Démon a raison", "L’Ange a raison"] as const).map((nom, k) => (
            <button
              key={nom}
              type="button"
              aria-pressed={gagne === k}
              onClick={() => {
                setGagne(gagne === k ? null : (k as 0 | 1));
                setEnvoi("");
              }}
              data-raison={k}
            >
              {nom}
            </button>
          ))}
        </div>
      ) : null}
      {mot === J_ECOUTE ? (
        <p className="pm-cr-dit" role="status">
          {mot}
        </p>
      ) : null}
      {sansFilm
        ? null
        : textes.map((t, k) => (
            <div key={k} className="pm-dire">
              <Tete src={images[k] ?? images[0]} role={idee.roles[k]} taille={38} />
              <input value={t} maxLength={idee.max} aria-label={nomDuTexte(k)} onChange={(e) => ecrire(k, e.target.value)} onFocus={(e) => e.target.select()} disabled={tourne} data-dire={k} />
              {!k && !idee.roles.length && !amis.length && !tourne && formatDuClip() ? (
                <MaVoix
                  voix={voix}
                  onVoix={(v) => {
                    setVoix(v);
                    setEnvoi("");
                  }}
                  onMot={setMot}
                />
              ) : null}
            </div>
          ))}
      {amis.length && !c.pretes.length ? (
        <button type="button" className="pm-cr-regle" role="switch" aria-checked={false} onClick={() => preter(c.role)} data-preter-aussi>
          <span style={{ flex: 1 }}>
            Je prête le mien aussi
            <small>{amis[0].ami.prenom} pourra se venger</small>
          </span>
          <span className="pm-inter">
            <i />
          </span>
        </button>
      ) : null}
      {envoi === "fait" ? (
        <p className="pm-cr-dit" role="status" data-garde>
          C’est dans tes souvenirs
        </p>
      ) : null}
      {sansFilm ? (
        <button type="button" className="pm-cr-btn" onClick={() => clipVideo.current?.click()} data-choisir-video>
          {balade ? "Filmer ma rue" : "Choisir ma vidéo"}
        </button>
      ) : (
        <div className="pm-cr-rangee">
        <button type="button" className="pm-cr-btn" disabled={!prete || envoi === "part" || (balade && !marche) || (idee.cle === "verdict" && gagne === null) || !textes.some((t) => t.trim()) || (amis.length > 0 && !c.pretes.length)} onClick={() => void envoyer()} data-partager>
          {tourne || envoi === "part" || (idee.cle === "verdict" && gagne === null) ? null : <Trace t="envoi" taille={22} />}
          {tourne ? "Ça filme…" : envoi === "part" ? "Un instant…" : deFilm || (voix && !amis.length) ? "Faire mon clip" : idee.cle === "verdict" && gagne === null ? "Qui a raison ?" : amis.length && !(qui && amis.length === 1 && amis[0].ami.id === qui.id) ? "Envoyer la surprise" : qui ? `Envoyer à ${qui.prenom}` : "Envoyer"}
        </button>
        {qui && !amis.length && !deFilm && !voix ? (
          <button type="button" className="pm-cr-rond" disabled={!prete || envoi === "part" || (idee.cle === "verdict" && gagne === null)} onClick={ailleurs} aria-label="Partager ailleurs" data-partager-ailleurs>
            <Trace t="partager" taille={23} />
          </button>
        ) : null}
        </div>
      )}
      {envoi === "fait" ? (
        <button type="button" className="pm-cr-lien" onClick={encore} data-encore>
          Une autre
        </button>
      ) : film && !tourne ? (
        <button type="button" className="pm-cr-lien" onClick={() => clipVideo.current?.click()} data-autre-video>
          Une autre vidéo
        </button>
      ) : null}
    </PleineScene>
  );
}

/** Son clip, en boucle ; le toucher l'arrête et le relance (le téléphone refuse parfois de le lancer tout seul, avec le son). */
function LeClip({ src }: { src: string }) {
  const [tourne, setTourne] = useState(false);
  const video = useRef<HTMLVideoElement | null>(null);
  return (
    <>
      <video ref={video} className="net" src={src} autoPlay loop playsInline onPlay={() => setTourne(true)} onPause={() => setTourne(false)} data-clip />
      <button type="button" className="pm-cr-vide" style={{ background: "none" }} onClick={() => void (tourne ? video.current?.pause() : video.current?.play().catch(() => undefined))} aria-label={tourne ? "Mettre en pause" : "Voir mon clip"} data-lire-clip>
        {tourne ? null : (
          <span>
            <i>
              <Trace t="lire" taille={34} />
            </i>
          </span>
        )}
      </button>
    </>
  );
}

// ─── un souvenir rouvert ─────────────────────────────────────────────────────────────────────────────────────────────────

/** Son avis, redessiné (il était assis devant la photo du pro). */
function SonAvis({ c, x, toile }: { c: CarnetPublic; x: SouvenirVu; toile: React.RefObject<HTMLCanvasElement | null> }) {
  const phrase = x.phrase.length > 90 ? `${x.phrase.slice(0, 88).trimEnd()}…` : x.phrase;
  return (
    <div className="pm-demi">
      <Toile toile={toile} textes={[phrase]} badge={offertPar(x.lieu)} images={[imageDuRole(c, x.role) || c.roles[0].image]} photos={[x.photo ?? ""]} />
    </div>
  );
}
export function UnSouvenir({ c, x, retour, refaire, retirer, attente, erreur }: { c: CarnetPublic; x: SouvenirVu; retour: () => void; refaire: () => void; retirer: () => void; attente: string; erreur: string }) {
  const toile = useRef<HTMLCanvasElement | null>(null);
  const possible = !x.scene || ((x.scene.idee !== "balade" || c.mouvements.some((m) => m.pret)) && (ideeMini(x.scene.idee)?.roles ?? []).every((r) => c.roles.some((y) => y.cle === r)));
  return (
    <PleineScene
      decor={x.role}
      retour={retour}
      titre={<h1>{ilYA(x.le)}</h1>}
      attente={attente}
      erreur={erreur}
      vue={
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {x.photo ? <img className="trouble" src={x.photo} alt="" /> : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {x.scene ? <img className="net" src={x.photo} alt={x.phrase} /> : <SonAvis c={c} x={x} toile={toile} />}
        </>
      }
    >
      <div className="pm-cr-mots">
        <h1>Lui, il s’en souvient</h1>
        {x.avec?.length ? <p>Avec {x.avec.join(" et ")}</p> : null}
      </div>
      <button type="button" className="pm-cr-btn" onClick={() => void partagerImage(x.scene ? (x.photo ?? "") : toile.current!.toDataURL("image/jpeg", 0.88)).catch(() => undefined)} data-partager-souvenir>
        <Trace t="envoi" taille={22} />
        Envoyer
      </button>
      {possible ? (
        <button type="button" className="pm-cr-btn verre" onClick={refaire} data-refaire>
          {x.scene && !x.surprise && x.scene.idee !== "jour" ? "Refaire la même" : "En faire une autre"}
        </button>
      ) : null}
      {x.scene ? (
        <button type="button" className="pm-cr-lien" onClick={retirer} data-retirer-souvenir>
          Retirer ce souvenir
        </button>
      ) : null}
    </PleineScene>
  );
}
