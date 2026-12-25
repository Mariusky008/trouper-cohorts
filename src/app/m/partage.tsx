"use client";

/**
 * 📤 PARTAGER (`docs/univers/album.md` § 14). Sur un téléphone, sa feuille de partage. Sur un ordinateur, elle ne propose pas
 * WhatsApp : on montre la nôtre, WhatsApp d'abord. Un lien s'y ouvre tout écrit ; une image se copie, on la colle ; un clip
 * s'enregistre, on le glisse. Une image peut aussi partir à un ami de « Messages », sans quitter l'appli.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

export type Partage = "partage" | "annule" | "enregistre";
type Demande = { fichier: File; url: string; /** jamais à un ami d'ici */ dehors?: boolean } | { texte: string; lien: string };
type EnCours = Demande & { fini: (x: Partage) => void };

/** 👯 Ses amis de « Messages », et comment leur envoyer une image (`petit.tsx`) ; `null` : personne encore. */
export const AVEC_MES_AMIS: { current: { liste: { id: string; prenom: string; image: string }[]; envoyer: (ami: string, image: string) => Promise<boolean> } | null } = { current: null };

let enCours: EnCours | null = null;
const abonnes = new Set<() => void>();
const poser = (x: EnCours | null) => {
  enCours = x;
  abonnes.forEach((f) => f());
};
const suivre = (f: () => void) => {
  abonnes.add(f);
  return () => void abonnes.delete(f);
};
const demander = (d: Demande) => new Promise<Partage>((fini) => poser({ ...d, fini }));

const surOrdinateur = () => window.matchMedia("(min-width:900px) and (hover:hover) and (pointer:fine)").matches;
const enregistrer = (fichier: File) => {
  const url = URL.createObjectURL(fichier);
  const a = document.createElement("a");
  a.href = url;
  a.download = fichier.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
};
const parLeSysteme = (o: ShareData): Promise<"partage" | "annule" | "refuse"> =>
  navigator.share(o).then(
    () => "partage" as const,
    // (il referme la feuille de partage : ce n'est pas une erreur ; refusée, elle ne suivait plus assez vite le geste)
    (x: unknown) => ((x as { name?: string })?.name === "NotAllowedError" ? "refuse" : "annule"),
  );

/** Une image. */
export async function partagerImage(adresse: string, nom = "mon-mini-moi.jpg"): Promise<void> {
  await partagerFichier(new File([await (await fetch(adresse)).blob()], nom, { type: "image/jpeg" }));
}
/** Une image ou un clip (enregistré, si le téléphone ne sait pas partager). `dehors` : une vraie photo ne passe pas par les scènes de ses amis. */
export async function partagerFichier(fichier: File, dehors = false): Promise<Partage> {
  if (surOrdinateur() || (!dehors && AVEC_MES_AMIS.current && fichier.type === "image/jpeg")) return demander({ fichier, url: URL.createObjectURL(fichier), dehors });
  if (navigator.canShare?.({ files: [fichier] })) {
    const x = await parLeSysteme({ files: [fichier] });
    return x === "refuse" ? "annule" : x;
  }
  enregistrer(fichier);
  return "enregistre";
}
/** Un lien, avec un mot. `refuse` : le téléphone veut un nouveau toucher. */
export async function partagerLien(texte: string, lien: string): Promise<Partage | "refuse"> {
  if (surOrdinateur() || !navigator.share) return demander({ texte, lien });
  return parLeSysteme({ text: `${texte} ${lien}` });
}

export const enDonnees = (f: File) =>
  new Promise<string>((ok, rate) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => rate(r.error);
    r.readAsDataURL(f);
  });
const enPng = async (url: string): Promise<Blob> => {
  const img = new Image();
  img.src = url;
  await img.decode();
  const toile = document.createElement("canvas");
  [toile.width, toile.height] = [img.naturalWidth, img.naturalHeight];
  toile.getContext("2d")!.drawImage(img, 0, 0);
  return new Promise((ok, rate) => toile.toBlob((b) => (b ? ok(b) : rate(new Error("image"))), "image/png"));
};

/** La nôtre, posée une fois dans chaque écran (`EcranMini`). */
export function ChoixPartage() {
  const x = useSyncExternalStore(suivre, () => enCours, () => null);
  return x ? <Choix key={"lien" in x ? x.lien : x.url} x={x} /> : null;
}
function Choix({ x }: { x: EnCours }) {
  const [fait, setFait] = useState<"" | "copie" | "enregistre" | "lien">("");
  const [ordinateur] = useState(surOrdinateur);
  const [amis] = useState(() => ("fichier" in x && !x.dehors && x.fichier.type === "image/jpeg" ? AVEC_MES_AMIS.current : null));
  /** ceux à qui il l'envoie : en route, reçue, ou ratée */
  const [chez, setChez] = useState<Record<string, "part" | "recue" | "rate">>({});
  const envoyerA = async (id: string) => {
    if (!amis || !("fichier" in x)) return;
    setChez((y) => ({ ...y, [id]: "part" }));
    const ok = await amis.envoyer(id, await enDonnees(x.fichier)).catch(() => false);
    setChez((y) => ({ ...y, [id]: ok ? "recue" : "rate" }));
    if (ok) x.fini("partage");
  };
  const boite = useRef<HTMLDivElement | null>(null);
  const fermer = () => {
    if ("url" in x) URL.revokeObjectURL(x.url);
    // (déjà envoyé : `fini` a répondu, ceci ne change rien)
    x.fini("annule");
    poser(null);
  };
  const fermerIci = useRef(fermer);
  useEffect(() => {
    fermerIci.current = fermer;
  });
  useEffect(() => {
    boite.current?.focus();
    const touche = (e: KeyboardEvent) => e.key === "Escape" && fermerIci.current();
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, []);
  const clip = "fichier" in x && x.fichier.type.startsWith("video/");
  const coller = /mac/i.test(navigator.platform) ? "⌘ V" : "Ctrl V";
  const donnees: ShareData = "lien" in x ? { text: `${x.texte} ${x.lien}` } : { files: [x.fichier] };
  const dit = {
    "": "lien" in x || !ordinateur ? "" : clip ? "On enregistre ton clip. Dans WhatsApp, glisse-le dans la conversation." : `On copie ton image. Dans WhatsApp, choisis ton ami et fais ${coller}.`,
    copie: `Image copiée. Dans la conversation, fais ${coller}.`,
    enregistre: "C’est enregistré. Glisse-le dans la conversation.",
    lien: "Lien copié. Colle-le où tu veux.",
  }[fait];
  const parUneAppli = () =>
    void parLeSysteme(donnees).then((r) => {
      if (r !== "partage") return;
      x.fini("partage");
      fermer();
    });
  const parWhatsApp = () => {
    if ("lien" in x) {
      window.open(`https://wa.me/?text=${encodeURIComponent(`${x.texte} ${x.lien}`)}`, "_blank", "noopener");
      x.fini("partage");
      return fermer();
    }
    // (déjà copiée ou enregistrée : seulement l'ouvrir ; certains navigateurs bloquent un onglet ouvert après la copie)
    if (fait) return void window.open("https://web.whatsapp.com/", "_blank", "noopener");
    // (copiée avant d'ouvrir l'autre onglet : le navigateur ne copie que depuis la page qu'on regarde)
    const copie = clip || typeof ClipboardItem === "undefined" ? Promise.reject(new Error("copie")) : navigator.clipboard.write([new ClipboardItem({ "image/png": enPng(x.url) })]);
    void copie
      .then(
        () => setFait("copie"),
        () => {
          enregistrer(x.fichier);
          setFait("enregistre");
        },
      )
      .then(() => {
        window.open("https://web.whatsapp.com/", "_blank", "noopener");
        x.fini("partage");
      });
  };
  return (
    <div className="pm-voile" onClick={(e) => e.target === e.currentTarget && fermer()}>
      <div className="pm-partage" role="dialog" aria-modal="true" aria-label="Envoyer" tabIndex={-1} ref={boite} data-choix-partage>
        {clip ? <video src={x.url} muted loop autoPlay playsInline /> : null}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {"lien" in x || clip ? null : <img src={x.url} alt="Ce que tu envoies" />}
        {amis ? <h2>Envoyer à…</h2> : null}
        {amis ? (
          <div className="pm-amis" role="group" aria-label="À un ami de Messages">
            {amis.liste.map((a) => (
              <button key={a.id} type="button" disabled={chez[a.id] === "part" || chez[a.id] === "recue"} onClick={() => void envoyerA(a.id)} data-envoyer-chez={a.id} data-etat={chez[a.id] ?? ""}>
                <span className="pm-rond" style={{ width: 60, height: 60 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {a.image ? <img src={a.image} alt="" /> : a.prenom.slice(0, 1).toUpperCase()}
                </span>
                <span>{{ part: "Ça part…", recue: "Envoyé", rate: "Réessayer" }[chez[a.id] as "part"] ?? a.prenom}</span>
              </button>
            ))}
          </div>
        ) : null}
        <p role="status" data-partage-dit={fait}>
          {dit}
        </p>
        {!ordinateur && navigator.canShare?.(donnees) ? (
          <button type="button" className="pm-btn" onClick={parUneAppli} data-autre-appli>
            WhatsApp et autres
          </button>
        ) : ordinateur || "lien" in x ? (
          <button type="button" className="pm-btn" onClick={parWhatsApp} data-par-whatsapp>
            {fait === "copie" || fait === "enregistre" ? "Ouvrir WhatsApp" : "Envoyer sur WhatsApp"}
          </button>
        ) : null}
        <div className="pm-cote">
          {"lien" in x ? (
            <button
              type="button"
              className="pm-btn b"
              onClick={() =>
                void navigator.clipboard.writeText(x.lien).then(
                  () => {
                    setFait("lien");
                    x.fini("partage");
                  },
                  () => window.prompt("Copie ce lien :", x.lien),
                )
              }
              data-copier-lien
            >
              Copier le lien
            </button>
          ) : (
            <button
              type="button"
              className="pm-btn b"
              onClick={() => {
                enregistrer(x.fichier);
                setFait("enregistre");
                x.fini("enregistre");
              }}
              data-enregistrer
            >
              Enregistrer
            </button>
          )}
          {ordinateur && navigator.canShare?.(donnees) ? (
            <button type="button" className="pm-btn b" onClick={parUneAppli} data-autre-appli>
              Autre appli
            </button>
          ) : null}
        </div>
        <button type="button" className="pm-lien" onClick={fermer} data-fermer-partage>
          {fait || Object.values(chez).includes("recue") ? "C’est fait" : "Annuler"}
        </button>
      </div>
    </div>
  );
}
