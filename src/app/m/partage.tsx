"use client";

/**
 * 📤 PARTAGER (`docs/univers/album.md` § 14). Sur un téléphone, sa feuille de partage. Sur un ordinateur, elle ne propose pas
 * WhatsApp : on montre la nôtre. Un lien s'y ouvre tout écrit ; une image se copie, on la colle ; un clip s'enregistre, on le
 * glisse. Dans son petit ClikMe (§ 33), tout ce qu'il crée part d'abord dans ses conversations de « Messages » : ses amis, ceux
 * qui lui ont répondu par un lien, son Ange gardien ; WhatsApp et le reste viennent ensuite.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Trace } from "./ecrans";
import { FeuilleEnBas } from "./pleine";

export type Partage = "partage" | "annule" | "enregistre";
type Demande = { fichier: File; url: string; /** jamais à un ami d'ici */ dehors?: boolean; /** 📤 une scène, hors de ses conversations : WhatsApp, ses réseaux, son téléphone */ ailleurs?: boolean; /** 🌍 pour ses réseaux : ce qui part avec l'image */ avec?: { texte: string; lien: string } } | { texte: string; lien: string };
type EnCours = Demande & { fini: (x: Partage) => void };

/** 👯 Une conversation de « Messages » : un ami, quelqu'un qui a répondu à son lien, ou son Ange gardien. */
export type Conversation = { quoi: "fil" | "reponse" | "garde"; id: string; prenom: string; image: string };
/** Ses conversations, et comment y envoyer une image ou un clip (`petit.tsx`) ; `null` : pas ici. `envoyer` rend ce qu'il faut lui dire (vide : c'est parti). */
export const AVEC_MES_AMIS: { current: { liste: Conversation[]; envoyer: (a: Conversation, fichier: File) => Promise<string>; /** la conversation s'ouvre */ aller: (a: Conversation) => void } | null } = { current: null };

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

/** Une image (son adresse, ou ses données), en fichier. */
export const enFichier = async (adresse: string, nom = "mon-mini-moi.jpg") => new File([await (await fetch(adresse)).blob()], nom, { type: "image/jpeg" });
/** Une image. */
export async function partagerImage(adresse: string, nom?: string): Promise<void> {
  await partagerFichier(await enFichier(adresse, nom));
}
/** 📤 « Partager ailleurs » (§ 39) : pas ses amis d'ici, WhatsApp, ses réseaux ou son téléphone. */
export const partagerAilleurs = (fichier: File) => demander({ fichier, url: URL.createObjectURL(fichier), dehors: true, ailleurs: true });
/** Une image ou un clip (enregistré, si le téléphone ne sait pas partager). `dehors` : une vraie photo ne passe pas par les scènes de ses amis. */
export async function partagerFichier(fichier: File, dehors = false): Promise<Partage> {
  if (surOrdinateur() || (!dehors && AVEC_MES_AMIS.current)) return demander({ fichier, url: URL.createObjectURL(fichier), dehors });
  if (navigator.canShare?.({ files: [fichier] })) {
    const x = await parLeSysteme({ files: [fichier] });
    return x === "refuse" ? "annule" : x;
  }
  enregistrer(fichier);
  return "enregistre";
}
/** 🌍 Pour ses réseaux : une image, et le lien qui va avec. Un ordinateur n'a pas de feuille de partage : la nôtre. */
export async function partagerSurMesReseaux(fichier: File, texte: string, lien: string): Promise<Partage> {
  const donnees = { files: [fichier], text: `${texte} ${lien}` };
  if (surOrdinateur() || !navigator.canShare?.(donnees)) return demander({ fichier, url: URL.createObjectURL(fichier), dehors: true, avec: { texte, lien } });
  const x = await parLeSysteme(donnees);
  return x === "refuse" ? "annule" : x;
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

/** Là où l'on ajoute une image ou une vidéo depuis un ordinateur. */
const RESEAUX = [["Instagram", "https://www.instagram.com/"], ["TikTok", "https://www.tiktok.com/upload"], ["Facebook", "https://www.facebook.com/"], ["X", "https://x.com/compose/post"]] as const;

/** La nôtre, posée une fois dans chaque écran (`EcranMini`). */
export function ChoixPartage() {
  const x = useSyncExternalStore(suivre, () => enCours, () => null);
  return x ? <Choix key={"lien" in x ? x.lien : x.url} x={x} /> : null;
}
function Choix({ x }: { x: EnCours }) {
  const [fait, setFait] = useState<"" | "copie" | "enregistre" | "lien" | "reseau">("");
  const [ordinateur] = useState(surOrdinateur);
  const [amis] = useState(() => ("fichier" in x && !x.dehors ? AVEC_MES_AMIS.current : null));
  /** à qui il l'envoie : choisis, puis en route, reçue, ou ratée */
  const [choisis, setChoisis] = useState<string[]>([]);
  const [chez, setChez] = useState<Record<string, "part" | "recue" | "rate">>({});
  const [rate, setRate] = useState("");
  const enRoute = Object.values(chez).includes("part");
  const aFaire = (amis?.liste ?? []).filter((a) => choisis.includes(a.id) && chez[a.id] !== "recue");
  const envoyerAux = async () => {
    if (!amis || !("fichier" in x)) return;
    setRate("");
    const partis: Conversation[] = [];
    let mot = "";
    for (const a of aFaire) {
      setChez((y) => ({ ...y, [a.id]: "part" }));
      const refus = await amis.envoyer(a, x.fichier).catch(() => "Ça n’a pas marché. Réessaie.");
      setChez((y) => ({ ...y, [a.id]: refus ? "rate" : "recue" }));
      if (refus) mot ||= aFaire.length > 1 ? `${a.prenom} : ${refus}` : refus;
      else partis.push(a);
    }
    if (partis.length) x.fini("partage");
    if (mot) return setRate(mot);
    fermer();
    amis.aller(partis[0]);
  };
  const [reseaux, setReseaux] = useState(false);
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
    reseau: `${clip ? "Ton clip est enregistré : ajoute-le" : "Ton image est enregistrée : ajoute-la"} à ta publication.`,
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
  if ("fichier" in x && x.avec) return <SurMesReseaux x={x} avec={x.avec} fermer={fermer} />;
  /** Un site ne publie pas à sa place : l'image s'enregistre, son réseau s'ouvre, il l'y ajoute. */
  const surCeReseau = (adresse: string) => {
    if (!("fichier" in x)) return;
    enregistrer(x.fichier);
    setFait("reseau");
    x.fini("partage");
    window.open(adresse, "_blank", "noopener");
  };
  if ("fichier" in x && (amis || x.ailleurs))
    return (
      <FeuilleEnBas nom="Envoyer" fermer={fermer} data-choix-partage="">
        <div className="pm-cr-envoi">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {clip ? <video src={x.url} muted loop autoPlay playsInline /> : <img src={x.url} alt="Ce que tu envoies" />}
          <h2>{amis ? "Tu l’envoies à qui ?" : "Tu la partages où ?"}</h2>
        </div>
        {amis ? <div className="pm-cr-gens" role="group" aria-label="Tes conversations">
          {amis.liste.map((a) => {
            const la = chez[a.id] ?? "";
            const oui = choisis.includes(a.id);
            return (
              <button key={a.id} type="button" aria-pressed={oui} disabled={enRoute || la === "recue"} onClick={() => setChoisis(oui ? choisis.filter((y) => y !== a.id) : [...choisis, a.id])} data-envoyer-chez={a.id} data-etat={la}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <span className="t">{a.image ? <img src={a.image} alt="" /> : a.prenom.slice(0, 1).toUpperCase()}</span>
                {oui ? (
                  <i>
                    <Trace t="fait" taille={15} />
                  </i>
                ) : null}
                <span className="nom">{{ part: "Ça part…", recue: "Envoyé", rate: "Pas parti" }[la as "part"] ?? a.prenom}</span>
              </button>
            );
          })}
        </div> : null}
        {rate ? (
          <p className="pm-cr-erreur" role="alert" data-envoi-rate>
            {rate}
          </p>
        ) : null}
        {aFaire.length ? (
          <button type="button" className="pm-cr-btn" disabled={enRoute} onClick={() => void envoyerAux()} data-envoyer-aux={aFaire.length}>
            <Trace t="envoi" taille={22} />
            {enRoute ? "Ça part…" : aFaire.length > 1 ? `Envoyer aux ${aFaire.length}` : aFaire[0].quoi === "garde" ? "Le garder ici" : `Envoyer à ${aFaire[0].prenom}`}
          </button>
        ) : null}
        <div className="pm-cr-dehors">
          {ordinateur ? (
            <button type="button" onClick={parWhatsApp} data-par-whatsapp>
              <Trace t="whatsapp" taille={21} />
              {fait === "copie" || fait === "enregistre" ? "Ouvrir WhatsApp" : "WhatsApp"}
            </button>
          ) : null}
          {ordinateur ? (
            <button type="button" aria-expanded={reseaux} onClick={() => setReseaux(!reseaux)} data-mes-reseaux>
              <Trace t="partager" taille={21} />
              Réseaux
            </button>
          ) : null}
          {navigator.canShare?.(donnees) ? (
            <button type="button" onClick={parUneAppli} data-autre-appli>
              <Trace t={ordinateur ? "partager" : "whatsapp"} taille={21} />
              {ordinateur ? "Autre appli" : "WhatsApp, réseaux…"}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              enregistrer(x.fichier);
              setFait("enregistre");
              x.fini("enregistre");
            }}
            data-enregistrer
          >
            <Trace t="range" taille={21} />
            {ordinateur ? "Enregistrer" : "Garder"}
          </button>
        </div>
        {reseaux ? (
          <div className="pm-cr-dehors" style={{ borderTop: 0, paddingTop: 0 }} role="group" aria-label="Tes réseaux">
            {RESEAUX.map(([nom, adresse]) => (
              <button key={nom} type="button" onClick={() => surCeReseau(adresse)} data-reseau={nom.toLowerCase()}>
                {nom}
              </button>
            ))}
          </div>
        ) : null}
        {fait ? (
          <p className="pm-cr-dit" role="status" data-partage-dit={fait}>
            {fait === "enregistre" && !ordinateur ? "C’est enregistré." : dit}
          </p>
        ) : null}
        <button type="button" className="pm-cr-lien" onClick={fermer} data-fermer-partage>
          {fait || Object.values(chez).includes("recue") ? "C’est fait" : "Annuler"}
        </button>
      </FeuilleEnBas>
    );
  return (
    <div className="pm-voile" onClick={(e) => e.target === e.currentTarget && fermer()}>
      <div className="pm-partage" role="dialog" aria-modal="true" aria-label="Envoyer" tabIndex={-1} ref={boite} data-choix-partage>
        {clip ? <video src={x.url} muted loop autoPlay playsInline /> : null}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {"lien" in x || clip ? null : <img src={x.url} alt="Ce que tu envoies" />}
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
          {fait ? "C’est fait" : "Annuler"}
        </button>
      </div>
    </div>
  );
}

/** 🌍 Ses réseaux, sans feuille de partage du téléphone : le lien s'ouvre tout écrit chez eux, ou l'image s'enregistre (une story). */
function SurMesReseaux({ x, avec, fermer }: { x: { fichier: File; url: string; fini: (x: Partage) => void }; avec: { texte: string; lien: string }; fermer: () => void }) {
  const [fait, setFait] = useState("");
  const chez = (adresse: string) => {
    window.open(adresse, "_blank", "noopener");
    x.fini("partage");
    fermer();
  };
  return (
    <FeuilleEnBas nom="Tes réseaux" fermer={fermer} data-choix-partage="reseaux">
      <div className="pm-cr-envoi">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={x.url} alt="Ce que tu partages" />
        <h2>Tu le partages où ?</h2>
      </div>
      <div className="pm-cr-dehors">
        <button type="button" onClick={() => chez(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(avec.lien)}`)} data-reseau="facebook">
          Facebook
        </button>
        <button type="button" onClick={() => chez(`https://x.com/intent/post?text=${encodeURIComponent(avec.texte)}&url=${encodeURIComponent(avec.lien)}`)} data-reseau="x">
          X
        </button>
      </div>
      <div className="pm-cr-dehors">
        <button
          type="button"
          onClick={() => {
            enregistrer(x.fichier);
            x.fini("enregistre");
            setFait("Image enregistrée : mets-la dans ta story.");
          }}
          data-enregistrer
        >
          <Trace t="range" taille={21} />
          L’image
        </button>
        <button
          type="button"
          onClick={() =>
            void navigator.clipboard.writeText(avec.lien).then(
              () => {
                x.fini("partage");
                setFait("Lien copié. Colle-le où tu veux.");
              },
              () => window.prompt("Copie ce lien :", avec.lien),
            )
          }
          data-copier-lien
        >
          Copier le lien
        </button>
      </div>
      {fait ? (
        <p className="pm-cr-dit" role="status" data-partage-dit="reseaux">
          {fait}
        </p>
      ) : null}
      <button type="button" className="pm-cr-lien" onClick={fermer} data-fermer-partage>
        {fait ? "C’est fait" : "Annuler"}
      </button>
    </FeuilleEnBas>
  );
}
