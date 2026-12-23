"use client";

/**
 * 🎬 FAIRE JOUER SON MINI-MOI (lot MC2, maquette https://claude.ai/artifact/JZvwP3zqYU1fTMP5GMCbkW, écrans 16 à 28 et 46) :
 *   · « Qu'est-ce que tu veux faire ? » : une photo, une pensée, une question, deux choix, Ange et Démon ;
 *   · la scène : ce qu'il voit est dessiné dans un canvas (`mini-scene.ts`), et c'est l'image exacte qu'il partage ;
 *   · un souvenir rouvert : « Refaire la même », « Partager ».
 */
import { useEffect, useRef, useState, type PointerEvent as Pointeur } from "react";
import { DIT_SUR_LE_BORD, IDEES_MINI, PHOTOS_MINI, ROLES_MINI, costume, ideeMini, ilYA, type CarnetPublic, type IdeeMini, type PlaceMini, type RoleMini } from "@/lib/direct/mini-clikme";
import { BORD, HAUTE, LARGE, chargerImage, chargerSilhouette, dessinerScene, poseDansLImage, type Lettres, type Pose, type SceneMini } from "@/lib/direct/mini-scene";
import { reduireImage } from "@/lib/direct/reduire-image";
import { Cadenas, EcranMini, Trace } from "../ecrans";

export type SouvenirVu = CarnetPublic["souvenirs"][number];
/** Ce avec quoi la scène s'ouvre (une idée, ou un souvenir à refaire). */
export type Depart = { idee: IdeeMini; place?: PlaceMini; textes?: string[] };
export const offertPar = (commerce: string) => (commerce ? `Offert par ${commerce}` : "");
const imageDuRole = (c: CarnetPublic, r: RoleMini) => c.roles.find((x) => x.cle === r)?.image ?? "";
const photoDuCatalogue = (cle: string) => `/mini/photos/${cle}.webp`;

/** Partage une image (ou l'enregistre quand le téléphone ne sait pas partager). */
export async function partagerImage(adresse: string, nom = "mon-mini-moi.jpg"): Promise<void> {
  const blob = await (await fetch(adresse)).blob();
  const fichier = new File([blob], nom, { type: "image/jpeg" });
  if (navigator.canShare?.({ files: [fichier] })) {
    // (il referme la feuille de partage : ce n'est pas une erreur)
    await navigator.share({ files: [fichier] }).catch(() => undefined);
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nom;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// ─── la scène dessinée ───────────────────────────────────────────────────────────────────────────────────────────────────

type ProprietesToile = Omit<SceneMini, "qui" | "fonds"> & { images: string[]; photos: string[]; toile: React.RefObject<HTMLCanvasElement | null>; onPose?: (p: Pose) => void; onPrete?: (oui: boolean) => void };
function Toile({ images, photos, toile, onPose, onPrete, ...s }: ProprietesToile) {
  const [charges, setCharges] = useState<{ cle: string; qui: SceneMini["qui"]; fonds: SceneMini["fonds"]; lettres: Lettres } | null>(null);
  const cle = JSON.stringify([images, photos]);
  useEffect(() => {
    let parti = false;
    onPrete?.(false);
    void (async () => {
      const [srcs, fonds] = JSON.parse(cle) as [string[], string[]];
      const style = getComputedStyle(toile.current!);
      const lettres: Lettres = { bd: style.getPropertyValue("--pm-bd") || "sans-serif", texte: style.getPropertyValue("--pm-texte") || "sans-serif", titre: style.getPropertyValue("--pm-titre") || "sans-serif" };
      const [qui, f] = await Promise.all([
        Promise.all(srcs.map(chargerSilhouette)),
        Promise.all(fonds.map((p) => (p ? chargerImage(p).catch(() => null) : null))),
        document.fonts.load(`400 50px ${lettres.bd}`).catch(() => null),
        document.fonts.load(`800 32px ${lettres.texte}`).catch(() => null),
        document.fonts.load(`800 32px ${lettres.titre}`).catch(() => null),
      ]);
      if (parti) return;
      setCharges({ cle, qui, fonds: f, lettres });
      onPrete?.(true);
    })().catch(() => undefined);
    return () => {
      parti = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);
  useEffect(() => {
    const c = toile.current;
    if (!c || !charges) return;
    const { mini, bulles } = dessinerScene(c.getContext("2d")!, charges.lettres, { ...s, qui: charges.qui, fonds: charges.fonds });
    // (pour l'essai : de combien la pointe de la bulle est au-dessus de sa tête)
    c.dataset.ecart = String(Math.round(mini[0].y - (bulles[0] ? bulles[0].y + bulles[0].h : mini[0].y)));
  });

  const doigts = useRef(new Map<number, { x: number; y: number }>());
  const ecartement = () => {
    const [a, b] = [...doigts.current.values()];
    return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const bouger = (e: Pointeur<HTMLCanvasElement>) => {
    const avant = doigts.current.get(e.pointerId);
    if (!avant || !onPose) return;
    const k = LARGE / e.currentTarget.getBoundingClientRect().width;
    const large = ecartement();
    doigts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const p = s.pose;
    if (doigts.current.size > 1) onPose(poseDansLImage({ ...p, h: p.h * (large ? ecartement() / large : 1) }));
    else onPose(poseDansLImage({ ...p, x: p.x + (e.clientX - avant.x) * k, y: p.y + (e.clientY - avant.y) * k }));
  };
  const lacher = (e: Pointeur<HTMLCanvasElement>) => void doigts.current.delete(e.pointerId);
  return (
    <canvas
      ref={toile}
      width={LARGE}
      height={HAUTE}
      role="img"
      aria-label={`Ton Mini-moi : ${s.textes.filter(Boolean).join(" / ")}`}
      style={{ display: "block", width: "100%", aspectRatio: `${LARGE} / ${HAUTE}`, borderRadius: 22, background: "#21132d", touchAction: onPose ? "none" : "auto", cursor: onPose ? "grab" : undefined }}
      onPointerDown={(e) => {
        if (!onPose) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        doigts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }}
      onPointerMove={bouger}
      onPointerUp={lacher}
      onPointerCancel={lacher}
      data-toile
      data-prete={charges?.cle === cle ? "" : undefined}
    />
  );
}

// ─── (16) « Qu'est-ce que tu veux faire ? » ──────────────────────────────────────────────────────────────────────────────

const VIGNETTES: Record<IdeeMini, { fond: string; photo?: string; signe?: string }> = {
  photo: { fond: "#2c1b3a", photo: "parc" },
  pensee: { fond: "#c4126a", signe: "« … »" },
  question: { fond: "#2450c8", signe: "?" },
  choix: { fond: "linear-gradient(90deg,#c4126a 50%,#2450c8 50%)", signe: "A / B" },
  dispute: { fond: "#2c1b3a", photo: "rooftop" },
};
export function QueFaire({ c, retour, onIdee }: { c: CarnetPublic; retour: () => void; onIdee: (i: IdeeMini) => void }) {
  const [mot, setMot] = useState("");
  return (
    <EcranMini retour={retour}>
      <h1 style={{ fontSize: 27 }}>Qu’est-ce que tu veux faire ?</h1>
      <div className="pm-idees">
        {IDEES_MINI.map((i) => {
          const v = VIGNETTES[i.cle];
          const manque: RoleMini[] = i.roles.filter((r) => !c.roles.some((x) => x.cle === r));
          const roles: readonly RoleMini[] = i.roles.length ? i.roles : [c.role];
          return (
            <button key={i.cle} type="button" className="pm-idee" aria-label={manque.length ? `${i.nom}, fermé` : i.nom} onClick={() => (manque.length ? setMot("Il te faut ton Ange et ton Démon.") : onIdee(i.cle))} data-idee={i.cle} data-ferme={manque.length ? "" : undefined}>
              <span className="pm-vignette" style={{ background: v.photo ? `center/cover url(${photoDuCatalogue(v.photo)})` : v.fond }}>
                {v.signe ? <span className="pm-signe">{v.signe}</span> : null}
                {roles.map((r, k) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={r} src={manque.includes(r) ? costume(r) : imageDuRole(c, r)} alt="" style={{ left: roles.length > 1 ? `${28 + k * 44}%` : "50%", height: roles.length > 1 ? 96 : 122 }} />
                ))}
                {manque.length ? <Cadenas /> : null}
              </span>
              <span>{i.nom}</span>
            </button>
          );
        })}
      </div>
      <p className="pm-sous" role="status">
        {mot}
      </p>
    </EcranMini>
  );
}

// ─── (17, 18, 20, 24 à 28) la scène ──────────────────────────────────────────────────────────────────────────────────────

type Garder = (o: { idee: IdeeMini; place: PlaceMini; textes: string[]; role: RoleMini; image: string }) => Promise<boolean>;
export function Studio({ c, depart, retour, changerRole, garder, encore, erreur }: { c: CarnetPublic; depart: Depart; retour: () => void; changerRole: (r: RoleMini) => void; garder: Garder; encore: () => void; erreur: string }) {
  const idee = ideeMini(depart.idee)!;
  const [place, setPlace] = useState<PlaceMini>(depart.place ?? "photo");
  const [textes, setTextes] = useState<string[]>(() => idee.textes.map((t, k) => depart.textes?.[k] ?? t));
  // (une photo du catalogue par sa clé, ou la sienne : elle ne quitte son téléphone que dans l'image finie)
  const [photo, setPhoto] = useState<string>(idee.cle === "dispute" ? "rooftop" : PHOTOS_MINI[0].cle);
  const [siennes, setSiennes] = useState<string[]>(["", ""]);
  const [pose, setPose] = useState<Pose>(PHOTOS_MINI[0].pose);
  const [change, setChange] = useState(false);
  const [prete, setPrete] = useState(false);
  const [envoi, setEnvoi] = useState<"" | "part" | "fait">("");
  const [mot, setMot] = useState("");
  const toile = useRef<HTMLCanvasElement | null>(null);
  const fichier = useRef<HTMLInputElement | null>(null);
  const pour = useRef(0);

  const avecPhoto = idee.cle === "photo" || idee.cle === "dispute";
  const libre = idee.cle === "photo" && place === "photo";
  const catalogue = PHOTOS_MINI.some((p) => p.cle === photo);
  const photos = avecPhoto ? [catalogue ? photoDuCatalogue(photo) : siennes[0]] : idee.cle === "choix" ? siennes : [];
  const images = (idee.roles.length ? [...idee.roles] : [c.role]).map((r) => imageDuRole(c, r));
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
  const envoyer = async () => {
    const image = toile.current!.toDataURL("image/jpeg", 0.88);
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

  return (
    <EcranMini retour={retour} titre={idee.nom} erreur={mot || erreur}>
      {idee.cle === "photo" ? (
        <div className="pm-deux" role="group" aria-label="Où il est">
          {(
            [
              ["photo", "Dans la photo"],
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
                if (deja.includes(textes[0])) setTextes([k === "bord" ? DIT_SUR_LE_BORD : idee.textes[0]]);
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
          textes={textes}
          pose={pose}
          badge={badge}
          images={images}
          photos={photos}
          onPrete={setPrete}
          onPose={
            libre
              ? (p) => {
                  setPose(p);
                  setEnvoi("");
                }
              : undefined
          }
        />
        {idee.roles.length ? null : (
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
        {libre ? (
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
          {ROLES_MINI.map((r) => {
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
      <input ref={fichier} type="file" accept="image/*" hidden onChange={(e) => void recevoir(e.target.files?.[0]).finally(() => (e.target.value = ""))} data-fichier-photo />
      <div className={idee.textes.length > 1 && idee.cle === "choix" ? "pm-cote" : ""}>
        {textes.map((t, k) => (
          <label key={k} className="pm-l">
            {idee.cle === "photo" ? "Ce qu’il dit" : idee.cle === "dispute" ? (k ? "Mon Ange dit" : "Mon Démon dit") : idee.cle === "choix" ? (k ? "Ou" : "Plutôt") : idee.cle === "question" ? "Ta question" : "Ta pensée"}
            <input className="pm-champ" value={t} maxLength={idee.max} onChange={(e) => ecrire(k, e.target.value)} onFocus={(e) => e.target.select()} data-dire={k} />
          </label>
        ))}
      </div>
      <div className="pm-pousse" />
      {envoi === "fait" ? (
        <p className="pm-sous" role="status" style={{ color: "#ffd23f", margin: "0 0 10px" }} data-garde>
          C’est dans tes souvenirs
        </p>
      ) : null}
      <button type="button" className="pm-btn" disabled={!prete || envoi === "part" || !textes.some((t) => t.trim())} onClick={() => void envoyer()} data-partager>
        {envoi === "part" ? "Un instant…" : envoi === "fait" ? "Partager encore" : "Partager"}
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
  const possible = !x.scene || (ideeMini(x.scene.idee)?.roles ?? []).every((r) => c.roles.some((y) => y.cle === r));
  return (
    <EcranMini retour={retour} titre={ilYA(x.le)} attente={attente} erreur={erreur}>
      <ImageDuSouvenir c={c} x={x} toile={toile} />
      <h1 style={{ marginTop: 18 }}>Lui, il s’en souvient</h1>
      <div className="pm-pousse" />
      {possible ? (
        <button type="button" className="pm-btn" onClick={refaire} data-refaire>
          {x.scene ? "Refaire la même" : "En faire une autre"}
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
