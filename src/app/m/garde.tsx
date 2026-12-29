"use client";

/**
 * 🔖 « MON ANGE GARDIEN » (`docs/univers/album.md` § 26, maquette https://claude.ai/artifact/WR7a6YzjojQw5TRbeGjPoC) : la première ligne de
 * « Messages », et son coin à lui. Il écrit ou ajoute une photo, ça se range tout seul ; chercher, appeler, ouvrir, copier, envoyer à un ami,
 * effacer. Et « Garder », en touchant un message dans une conversation.
 */
import { useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { ilYA, type RoleMini } from "@/lib/direct/mini-clikme";
import { GARDE_MAX, NOM_GARDE_MAX, adresseDuLien, correspond, nomDuGardien, numeroAComposer, type ChosePublique, type GenreGarde } from "@/lib/direct/mini-garde";
import type { Pouvoir } from "@/lib/direct/mini-super";
import type { ViePublique } from "@/lib/direct/mini-vivant";
import { SceneMoi } from "./[jeton]/moi-vivant";
import { EcranMini, Trace, type NomDeTrace } from "./ecrans";
import type { Acte, SurUnMessage } from "./super";
import { Barre, Tete } from "./messagerie";
import { partagerFichier } from "./partage";
import type { Depot } from "./pieces";
import { ADire, preparerPhoto, preparerVideo } from "./preparer";

/** « Garde-moi ça » : `de`, l'ami qui l'a écrit. */
export type Garder = (texte: string, de?: string) => Promise<boolean>;
type Gardien = { role: RoleMini; image: string; vie?: ViePublique };
type Ami = { id: string; prenom: string; image?: string; quoi: "fil" | "reponse" };

const ICONES: Record<GenreGarde, NomDeTrace> = { tel: "tel", lien: "lien", note: "mots", photo: "image", video: "image" };
const FILTRES = [
  { cle: "tout", nom: "Tout", dedans: null },
  { cle: "tel", nom: "Numéros", dedans: ["tel"] },
  { cle: "lien", nom: "Liens", dedans: ["lien"] },
  { cle: "photo", nom: "Photos", dedans: ["photo", "video"] },
  { cle: "note", nom: "Notes", dedans: ["note"] },
] as const satisfies readonly { cle: string; nom: string; dedans: readonly GenreGarde[] | null }[];
const VIDE = "Un numéro, un lien, une photo, une idée : envoie-le-lui, il te le garde.";

/** Un des trois petits boutons, en haut de ses conversations. */
export function BoutonDuGardien({ role, image, ici, ouvrir }: Gardien & { ici: boolean; ouvrir: () => void }) {
  return (
    <button type="button" aria-label={nomDuGardien(role)} aria-current={ici ? "true" : undefined} onClick={ouvrir} data-mon-gardien>
      <Tete image={image} taille={26} />
      {role === "ange" ? "Ange" : "Gardien"}
      <StylesDuCoin />
    </button>
  );
}

/** 💬 Un message d'une conversation : le toucher propose de le garder. */
export function Gardable({ moi, texte, de, garder, id, pouvoirs, faire }: { faire?: (p: Acte) => void; /** le message */ id?: string; /** 🌟 ce que son Super Mini-moi sait en faire */ pouvoirs?: SurUnMessage; moi?: boolean; texte: string; /** qui l'a écrit */ de?: string; garder: Garder }) {
  const [etat, setEtat] = useState<"" | "propose" | "part" | "fait">("");
  const cote = moi ? " moi" : "";
  // (il sélectionne des mots pour les copier : on ne propose rien)
  const toucher = (e: SyntheticEvent<HTMLElement>) => {
    if (pouvoirs?.recoller(e.currentTarget)) return setEtat("");
    if (window.getSelection()?.isCollapsed !== false && etat !== "part") setEtat(etat ? "" : "propose");
  };
  const bouton = etat ? (
    <button
      type="button"
      className={`pm-le-garder pm-verre${cote}`}
      disabled={etat !== "propose"}
      onClick={() => {
        setEtat("part");
        void garder(texte, moi ? undefined : de).then((ok) => setEtat(ok ? "fait" : ""));
      }}
      data-garder={etat}
    >
      <Trace t={etat === "fait" ? "fait" : "garde"} taille={19} />
      {etat === "fait" ? "C’est gardé" : "Garder"}
    </button>
  ) : null;
  return (
    <>
      <p
        className={`pm-mot${cote}${pouvoirs?.or ? " or" : ""}`}
        data-message-garde={id}
        role="button"
        tabIndex={0}
        aria-expanded={Boolean(etat)}
        onClick={toucher}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          toucher(e);
        }}
      >
        {texte}
      </p>
      {etat && (pouvoirs?.actes.length || pouvoirs?.mot) ? (
        <div className={`pm-pouvoirs${cote}`} role="group" aria-label="Sur ce message" data-pouvoirs>
          {pouvoirs.actes.map((x) => (
            <button
              key={x.cle}
              type="button"
              className="pm-le-garder or"
              onClick={() => {
                setEtat("");
                faire?.(x.cle);
              }}
              data-pouvoir={x.cle}
            >
              <Trace t={x.cle.startsWith("attrape:") ? "soulever" : (x.cle as Pouvoir)} taille={19} />
              {x.nom}
            </button>
          ))}
          {bouton}
          {pouvoirs.mot ? <small role="status">{pouvoirs.mot}</small> : null}
        </div>
      ) : (
        bouton
      )}
      <StylesDuCoin />
    </>
  );
}

type Appel = (action: string, plus?: Record<string, unknown>, mot?: string) => Promise<{ depot?: Depot; garde?: ChosePublique[] } | null>;
/** Son coin. */
export function MonGardien({ gardien, choses, amis, appel, envoyerA, retour, nav, cote, erreur, attente }: { gardien: Gardien; /** `null` : ça arrive */ choses: ChosePublique[] | null; amis: Ami[]; appel: Appel; envoyerA: (a: Ami, texte: string) => void; retour: () => void; nav: ReactNode; cote: ReactNode; erreur: string; attente: string }) {
  const [cherche, setCherche] = useState("");
  const [filtre, setFiltre] = useState<(typeof FILTRES)[number]["cle"]>("tout");
  const [ouverte, setOuverte] = useState("");
  const [dit, setDit] = useState("Je te garde quoi ?");
  const [part, setPart] = useState("");
  const [rate, setRate] = useState("");
  const liste = useRef<HTMLDivElement | null>(null);
  const tout = choses ?? [];
  const la = FILTRES.filter((f) => !f.dedans || tout.some((x) => (f.dedans as readonly GenreGarde[]).includes(x.quoi)));
  // (la dernière de son genre effacée : retour à tout)
  const actif = la.find((f) => f.cle === filtre) ?? FILTRES[0];
  const vues = tout.filter((x) => (!actif.dedans || (actif.dedans as readonly GenreGarde[]).includes(x.quoi)) && (!cherche.trim() || correspond(x, cherche)));
  const x = tout.find((y) => y.id === ouverte);

  const gardee = (ok: boolean) => {
    if (!ok) return false;
    setDit("C’est gardé.");
    setCherche("");
    setFiltre("tout");
    liste.current?.scrollTo(0, 0);
    return true;
  };
  const ajouter = async (f: File) => {
    setRate("");
    setPart("Un instant…");
    try {
      if (f.type.startsWith("video/")) {
        const film = await preparerVideo(f);
        setPart("Je range ta vidéo…");
        const d = (await appel("garde-depot", { type: film.type }))?.depot;
        if (d) {
          const { error } = await createClient().storage.from(d.seau).uploadToSignedUrl(d.chemin, d.jeton, film, { contentType: film.type });
          if (error) throw new ADire("Ta vidéo n’est pas arrivée. Réessaie.");
          gardee(Boolean(await appel("garder", { piece: { quoi: "video", fichier: d.fichier } })));
        }
      } else {
        const donnees = await preparerPhoto(f);
        setPart("Je range ta photo…");
        gardee(Boolean(await appel("garder", { piece: { quoi: "photo", donnees } })));
      }
    } catch (e) {
      setRate(e instanceof ADire ? e.message : "Ça n’a pas marché. Réessaie.");
    }
    setPart("");
  };

  return (
    <EcranMini
      plein
      decor={gardien.role}
      tchat="fil coin"
      cote={cote}
      nav={nav}
      retour={retour}
      attente={attente || part}
      titre={
        <div className="pm-qui-parle">
          <span style={{ minWidth: 0 }}>
            <b>{nomDuGardien(gardien.role)}</b>
            <small>Rien que pour toi</small>
          </span>
        </div>
      }
      dessus={
        x ? (
          <Feuille
            key={x.id}
            x={x}
            amis={amis}
            erreur={erreur}
            envoyerA={envoyerA}
            nommer={(nom) => void appel("nommer-garde", { chose: x.id, nom })}
            effacer={async () => {
              if (!(await appel("effacer-garde", { chose: x.id }))) return;
              setOuverte("");
              setDit("C’est oublié.");
            }}
            fermer={() => setOuverte("")}
          />
        ) : null
      }
    >
      <StylesDuCoin />
      <SceneMoi role={gardien.role} image={gardien.image} vie={gardien.vie} dit={dit} hauteur={124} />
      <div className="pm-defile" ref={liste} data-mon-coin={choses ? tout.length : "attend"}>
        {tout.length ? (
          <>
            <label className="pm-trouve pm-verre">
              <Trace t="louche" taille={20} />
              <input type="search" value={cherche} onChange={(e) => setCherche(e.target.value)} placeholder="Retrouver…" aria-label="Retrouver" autoComplete="off" enterKeyHint="search" data-retrouver />
            </label>
            {la.length > 2 ? (
              <div className="pm-filtres pm-verre" role="group" aria-label="Voir">
                {la.map((f) => (
                  <button key={f.cle} type="button" aria-pressed={actif.cle === f.cle} onClick={() => setFiltre(f.cle)} data-filtre={f.cle}>
                    {f.nom}
                  </button>
                ))}
              </div>
            ) : null}
          </>
        ) : null}
        {vues.length ? (
          <div className="pm-lignes pm-verre">
            {vues.map((y) => (
              <button key={y.id} type="button" onClick={() => setOuverte(y.id)} data-chose-gardee={y.quoi}>
                <Vignette x={y} />
                <span className="mots">
                  <b>{y.titre}</b>
                  <small>{[y.valeur !== y.titre && y.valeur, y.de && `De ${y.de}`, ilYA(y.le)].filter(Boolean).join(" · ")}</small>
                </span>
              </button>
            ))}
          </div>
        ) : choses ? (
          <p className="pm-sous" data-rien>
            {tout.length ? "Rien de tel ici." : VIDE}
          </p>
        ) : null}
      </div>
      {rate || erreur ? (
        <p className="pm-erreur" role="alert" style={{ position: "relative", zIndex: 6, margin: 0 }}>
          {rate || erreur}
        </p>
      ) : null}
      <div className="pm-bas">
        <Barre label="Garde-moi ça…" max={GARDE_MAX} envoyer={async (texte) => gardee(Boolean(await appel("garder", { texte })))} tiroir={[{ cle: "photo", nom: "Photo, vidéo", trace: "image", fichier: (f) => void ajouter(f) }]} />
      </div>
    </EcranMini>
  );
}

function Vignette({ x }: { x: ChosePublique }) {
  return (
    <span className="pm-chose">
      {x.adresse && x.quoi === "photo" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={x.adresse} alt="" loading="lazy" />
      ) : x.adresse ? (
        <>
          <video src={`${x.adresse}#t=0.1`} preload="metadata" muted playsInline />
          <Trace t="lire" taille={22} />
        </>
      ) : (
        <Trace t={ICONES[x.quoi]} taille={24} />
      )}
    </span>
  );
}

/** Ce qu'on fait d'une chose gardée. */
function Feuille({ x, amis, erreur, envoyerA, nommer, effacer, fermer }: { x: ChosePublique; amis: Ami[]; erreur: string; envoyerA: (a: Ami, texte: string) => void; nommer: (nom: string) => void; effacer: () => Promise<void>; fermer: () => void }) {
  const image = x.quoi === "photo" || x.quoi === "video";
  const depart = image && /^Une (photo|vidéo)$/.test(x.titre) ? "" : x.titre;
  const [nom, setNom] = useState(depart);
  const [mot, setMot] = useState("");
  const [aQui, setAQui] = useState(false);
  const [vraiment, setVraiment] = useState(false);
  // (l'adresse signée change d'un appel à l'autre : la vidéo ne repart pas du début)
  const [adresse] = useState(x.adresse);
  const garderLeNom = () => {
    if (nom.trim() !== depart) nommer(nom.trim());
  };
  const partir = () => {
    garderLeNom();
    fermer();
  };
  const boite = useRef<HTMLDivElement | null>(null);
  const partirIci = useRef(partir);
  useEffect(() => {
    partirIci.current = partir;
  });
  useEffect(() => {
    boite.current?.focus();
    const touche = (e: KeyboardEvent) => e.key === "Escape" && partirIci.current();
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, []);
  const copier = () =>
    void navigator.clipboard
      .writeText(x.valeur || x.texte)
      .then(() => setMot("C’est copié."))
      .catch(() => setMot("Ça ne se copie pas ici."));
  /** Sa photo part par son téléphone (WhatsApp, un e-mail…). */
  const partager = async () => {
    setMot("Un instant…");
    try {
      const b = await (await fetch(adresse!)).blob();
      const ext = x.quoi === "photo" ? "jpg" : (b.type.split("/")[1] ?? "mp4").replace("quicktime", "mov");
      await partagerFichier(new File([b], `${x.quoi === "photo" ? "ma-photo" : "ma-video"}.${ext}`, { type: b.type }), true);
      setMot("");
    } catch {
      setMot("Ça n’a pas marché. Réessaie.");
    }
  };
  return (
    <div className="pm-dessus voile" role="dialog" aria-modal="true" aria-label={x.titre} tabIndex={-1} ref={boite} onClick={(e) => e.target === e.currentTarget && partir()} data-feuille-gardee={x.quoi}>
      <div className="pm-feuille pm-verre pm-gardee">
        {aQui ? (
          <>
            <h2>Envoyer à qui ?</h2>
            <div className="pm-lignes">
              {amis.map((a) => (
                <button key={a.id} type="button" onClick={() => envoyerA(a, x.texte)} data-envoyer-garde={a.id}>
                  <Tete image={a.image} />
                  <span className="mots">
                    <b>{a.prenom}</b>
                  </span>
                </button>
              ))}
            </div>
            <button type="button" className="pm-lien" onClick={() => setAQui(false)}>
              Retour
            </button>
          </>
        ) : (
          <>
            {adresse && x.quoi === "photo" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="pm-gardee-image" src={adresse} alt={x.titre} />
            ) : adresse ? (
              <video className="pm-gardee-image" src={adresse} controls playsInline />
            ) : null}
            {x.quoi === "note" ? (
              <p className="pm-gardee-note">{x.texte}</p>
            ) : (
              <label className="pm-nom">
                <input value={nom} maxLength={NOM_GARDE_MAX} onChange={(e) => setNom(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} placeholder="Un nom, pour la retrouver" aria-label="Son nom" enterKeyHint="done" autoComplete="off" data-nommer />
                <Trace t="crayon" taille={18} />
              </label>
            )}
            <p className="pm-sous" style={{ margin: 0 }}>
              {[x.de && `De ${x.de}`, ilYA(x.le)].filter(Boolean).join(" · ")}
            </p>
            {x.quoi === "tel" ? (
              <a className="pm-btn" href={`tel:${numeroAComposer(x.valeur)}`} data-appeler>
                Appeler le {x.valeur.replace(/\s/g, "\u00a0")}
              </a>
            ) : x.quoi === "lien" ? (
              <a className="pm-btn" href={adresseDuLien(x.valeur)} target="_blank" rel="noopener noreferrer" data-ouvrir-lien>
                Ouvrir le lien
              </a>
            ) : null}
            <div className="pm-actes">
              {image ? (
                <button type="button" onClick={() => void partager()} data-partager-garde>
                  <Trace t="partager" taille={22} />
                  Partager
                </button>
              ) : (
                <>
                  <button type="button" onClick={copier} data-copier>
                    <Trace t="copier" taille={22} />
                    Copier
                  </button>
                  {amis.length ? (
                    <button
                      type="button"
                      onClick={() => {
                        garderLeNom();
                        setAQui(true);
                      }}
                      data-envoyer-garde-a
                    >
                      <Trace t="envoi" taille={22} />
                      Envoyer
                    </button>
                  ) : null}
                </>
              )}
              <button type="button" className={vraiment ? "oui" : ""} onClick={() => (vraiment ? void effacer() : setVraiment(true))} data-effacer-garde={vraiment ? "oui" : ""}>
                <Trace t="poubelle" taille={22} />
                {vraiment ? "Vraiment ?" : "Effacer"}
              </button>
            </div>
            <p className="pm-sous" role="status" style={{ margin: 0 }} hidden={!mot && !erreur}>
              {mot || erreur}
            </p>
            <button type="button" className="pm-lien" onClick={partir} data-fermer>
              Fermer
            </button>
          </>
        )}
      </div>
    </div>
  );
}

const STYLES = `
.pm-le-garder{align-self:flex-start;min-height:44px;margin-top:-4px;padding:0 16px 0 12px;border-radius:999px;color:#fff;cursor:pointer;display:flex;align-items:center;gap:7px;font:800 15px var(--pm-texte),sans-serif;animation:pm-verre .18s}
.pm-le-garder.moi{align-self:flex-end}
.pm-avec>.pm-le-garder{margin-top:6px}
p.pm-mot[role=button]{cursor:pointer}
.pm-c.fil.coin .pm-bord{min-height:min(224px,31dvh);padding-top:46px}
.pm-c.fil.coin .pm-defile{margin-top:36px;gap:12px;padding-top:4px}
.pm-trouve{display:flex;align-items:center;gap:10px;height:50px;border-radius:999px;padding:0 18px;color:#fff}
.pm-trouve svg{flex:none}
.pm-trouve input{flex:1;min-width:0;height:46px;border:0;background:none;color:#fff;font:700 17px var(--pm-texte),sans-serif;-webkit-appearance:none;appearance:none}
.pm .pm-trouve input:focus-visible{outline:0}
.pm-trouve:focus-within{border-color:#ffe27a}
.pm-trouve input::placeholder{color:#ffffffc8;opacity:1}
.pm-filtres{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;border-radius:999px;padding:2px}
.pm-filtres button{flex:1 0 auto;min-height:44px;padding:0 10px;border:0;border-radius:999px;background:none;color:#ffffffd8;cursor:pointer;font:800 15px var(--pm-texte),sans-serif}
.pm-filtres button[aria-pressed=true]{background:#ffffff2e;color:#fff}
.pm-c.coin [data-rien]{color:#fff;text-shadow:0 1px 6px #1d1229,0 0 3px #1d1229}
.coin .pm-defile .pm-lignes b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.pm-chose{position:relative;width:54px;height:54px;border-radius:14px;overflow:hidden;background:#ffffff1c;display:flex;align-items:center;justify-content:center;flex:none}
.pm-chose img,.pm-chose video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.pm-chose video~svg{position:relative;fill:#fff;filter:drop-shadow(0 1px 4px #000)}
.pm-dessus.voile .pm-gardee{margin-top:0;max-height:92dvh;overflow-y:auto;color:#fff;background:#2a1d38}
.pm-gardee .pm-lignes{background:#ffffff0f}
.pm-gardee-image{align-self:center;max-width:100%;max-height:46dvh;border-radius:18px;background:#0003}
.pm-gardee-note{margin:0;font-weight:700;font-size:18px;line-height:1.4;overflow-wrap:anywhere;user-select:text}
.pm-nom{position:relative;display:block;color:#ffffffb8}
.pm-nom input{width:100%;height:48px;border:0;border-bottom:1px solid #ffffff2e;background:none;color:#fff;text-align:center;padding:0 30px;font:800 20px var(--pm-texte),sans-serif;text-overflow:ellipsis}
.pm-nom input::placeholder{color:#ffffffb8;font-size:17px;opacity:1}
.pm .pm-nom input:focus-visible{outline:0;border-color:#ffe27a}
.pm-nom svg{position:absolute;right:4px;top:15px;pointer-events:none}
.pm-actes{display:flex;justify-content:center;gap:6px}
.pm-actes button{flex:1;max-width:130px;min-height:64px;border:0;border-radius:16px;background:none;color:#fff;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;font:800 14px var(--pm-texte),sans-serif}
.pm-actes .oui{background:#ff4f6d33;color:#ffc2d0}
.pm-gardee .pm-lien{margin:0}
@media (hover:hover){.pm-actes button:hover{background:#ffffff14}}
@media (min-width:900px){.pm-c.tchat.coin .pm-bord{height:min(290px,34dvh)}.pm-c.tchat.coin .pm-defile{margin-top:40px}}
`;
export const StylesDuCoin = () => (
  <style href="pm-coin" precedence="default">
    {STYLES}
  </style>
);
