"use client";

/**
 * 🌷 UNE ATTENTION EN PLEIN ÉCRAN (`docs/univers/album.md` § 36) : il la prépare, l'autre la vit, et chacun peut la revoir. La scène
 * elle-même (`scene.ts`) ne connaît pas React ; ici, ce qu'on lui dit de faire, le mot, « quand », et les boutons.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { attentionDe, quandEnMots, quandsDe, type AttentionAEnvoyer, type CleAttention, type Quand, type Trait } from "@/lib/direct/mini-attentions";
import { Trace } from "../ecrans";
import { Tete } from "../messagerie";
import { aurore, buee, lucioles, paume } from "./la";
import { microPermis } from "./micro";
import { bougies, fleurs, souffle } from "./plaisir";
import { creerScene, type Reglages } from "./scene";
import { balade, cafe, soiree } from "./voir";

const MOMENTS = { fleurs, bougies, souffle, cafe, balade, soiree, buee, lucioles, paume, aurore };
/** Ce qu'on lui dit de faire : en la préparant, en la recevant. */
const AIDES: Record<CleAttention, [string, string]> = {
  fleurs: ["Trace un chemin, les fleurs poussent dessus", "Passe la main pour les faire éclore"],
  bougies: ["Allume les bougies du bout du doigt", "Fais un vœu, puis garde le doigt appuyé pour souffler"],
  souffle: ["Garde le doigt appuyé pour voir tes mots s’envoler", "Garde le doigt appuyé pour souffler"],
  cafe: ["Écris l’heure dans la mousse", "Remue pour dire oui"],
  balade: ["Garde le doigt appuyé pour voir la promenade", "Garde le doigt appuyé pour dire oui, et marcher"],
  soiree: ["Ton idée s’éclaire sur le rideau", "Tire le rideau pour dire oui"],
  buee: ["Écris dans la buée avec ton doigt", "Essuie la buée avec ta main"],
  lucioles: ["Dessine dans la nuit", "Garde le doigt posé, elles viennent à toi"],
  paume: ["Garde ton doigt posé, pour laisser ton empreinte", "Pose ton doigt sur le sien, et reste"],
  aurore: ["Garde le doigt appuyé, et parle", "Touche le ciel pour écouter"],
};
/** Là où l'on souffle pour de vrai. */
const SOUFFLE: readonly CleAttention[] = ["bougies", "souffle"];
const EFFACE: readonly CleAttention[] = ["fleurs", "buee", "lucioles", "aurore"];

export type AJouer = {
  cle: CleAttention;
  prenom: string;
  /** en haut, comme dans la conversation (vide : son initiale) */
  tete: string;
  ici: Reglages["ici"];
  images: Reglages["images"];
  ombre?: Reglages["ombre"];
  mot?: string;
  trait?: Trait;
  voix?: string;
  marche?: [string, string];
  fermer: () => void;
  /** il la prépare */
  envoyer?: (a: AttentionAEnvoyer) => Promise<boolean>;
  /** on connaît la ville de l'autre */
  pluie?: boolean;
  /** elle est pour lui, et il ne l'a pas encore vécue */
  vivre?: (oui: boolean) => Promise<boolean>;
};
type Etat = { aide: string; trace: boolean; finie: boolean };

export default function Jouer(x: AJouer) {
  const { cle, prenom, envoyer, vivre, fermer } = x;
  const a = attentionDe(cle)!;
  const prepare = Boolean(envoyer);
  const boite = useRef<HTMLDivElement | null>(null);
  const jeu = useRef<ReturnType<typeof creerScene> | null>(null);
  const trait = useRef<Trait>([]);
  // (la conversation se relit toutes les vingt secondes : la scène, elle, garde ce qu'elle a reçu en s'ouvrant)
  const [recue] = useState(x);
  const dire = useRef(vivre);
  useEffect(() => void (dire.current = vivre), [vivre]);
  /** sa réponse est partie : la revivre n'y change rien */
  const [dite, setDite] = useState(false);
  const partie = useRef(false);
  const [tour, setTour] = useState(0);
  const depart: Etat = { aide: AIDES[cle][prepare ? 0 : 1], trace: false, finie: false };
  const [etat, setEtat] = useState<Etat>(depart);
  const [mot, setMot] = useState(prepare ? (a.mot?.depart ?? "") : "");
  const lemot = useRef(mot);
  const [quand, setQuand] = useState<Quand | "">("");
  const [liste, setListe] = useState(false);
  const [part, setPart] = useState(false);
  /** 🌬️ */
  const [micro, setMicro] = useState<"" | "ouvert" | "non">("");
  const vraiSouffle = !prepare && SOUFFLE.includes(cle);

  const souffler = useCallback(async () => {
    const la = jeu.current;
    if (!la) return;
    const ok = await la.souffler();
    if (la !== jeu.current) return;
    setMicro(ok ? "ouvert" : "non");
    setEtat((e) => (e.finie ? e : { ...e, aide: ok ? "Souffle sur ton téléphone" : "Garde le doigt appuyé pour souffler" }));
  }, []);

  useEffect(() => {
    if (!boite.current) return;
    const la = creerScene(
      boite.current,
      {
        cle,
        prepare,
        prenom: recue.prenom,
        ici: recue.ici,
        mot: prepare ? lemot.current : (recue.mot ?? ""),
        // (le téléphone a tourné : ce qu'il avait tracé est encore là)
        trait: prepare ? trait.current : (recue.trait ?? []),
        voix: recue.voix ?? "",
        marche: recue.marche ?? ["", ""],
        images: recue.images,
        ombre: recue.ombre,
        aide: (aide) => setEtat((e) => (e.finie ? e : { ...e, aide })),
        trace: (t) => {
          trait.current = t;
          setEtat((e) => ({ ...e, trace: t.length > 0 }));
        },
        vecue: (oui) => {
          setEtat((e) => ({ ...e, finie: true, aide: "" }));
          if (!dire.current || partie.current) return;
          const invite = attentionDe(cle)?.invite;
          void dire.current(oui).then((ok) => {
            partie.current = ok;
            setDite(ok);
            setEtat((e) => ({ ...e, aide: !invite ? "" : ok ? `${recue.prenom} verra ta réponse` : "Ta réponse n’est pas partie. Touche « Revivre » pour réessayer." }));
          });
        },
      },
      MOMENTS,
    );
    jeu.current = la;
    // (il vient de toucher la carte : le son a le droit de partir)
    la.s.son.reveiller();
    // (le clavier change la hauteur, pas la largeur : on ne recommence que si le téléphone tourne)
    const large = la.s.W;
    const tourne = () => {
      if (!boite.current || boite.current.clientWidth === large) return;
      // (la voix, elle, est à redire)
      if (prepare && attentionDe(cle)?.voix) setEtat({ aide: AIDES[cle][0], trace: false, finie: false });
      setTour((n) => n + 1);
    };
    window.addEventListener("resize", tourne);
    return () => {
      window.removeEventListener("resize", tourne);
      la.quitter();
      if (jeu.current === la) jeu.current = null;
    };
  }, [tour, cle, prepare, recue]);
  // (déjà permis un jour : on ne redemande pas)
  useEffect(() => {
    if (!vraiSouffle) return;
    let la = true;
    void microPermis().then((ok) => {
      if (la && ok) void souffler();
    });
    return () => void (la = false);
  }, [vraiSouffle, tour, souffler]);
  useEffect(() => {
    const touche = (e: KeyboardEvent) => e.key === "Escape" && fermer();
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [fermer]);

  const revivre = () => {
    setEtat(depart);
    setMicro("");
    setTour((n) => n + 1);
  };
  const pret = (!(a.dessine || a.voix) || etat.trace) && (!a.mot || Boolean(mot.trim()));
  const partir = async () => {
    if (!envoyer || !pret || part) return;
    setPart(true);
    const ok = await envoyer({ attention: cle, ...(a.mot ? { mot: mot.trim() } : {}), ...(a.voix ? { donnees: jeu.current?.s.voix } : { trait: trait.current }), ...(quand ? { quand } : {}) });
    if (ok) return fermer();
    setPart(false);
    setEtat((e) => ({ ...e, aide: "Elle n’est pas partie. Réessaie." }));
  };
  return (
    <div className="pm-dessus pm-att" role="dialog" aria-modal="true" aria-label={a.nom} data-attention-ouverte={cle} data-etat={etat.finie ? "finie" : prepare ? "prepare" : "attend"}>
      <div className="scene" ref={boite} key={tour}>
        {/* eslint-disable @next/next/no-img-element */}
        <img data-a="ciel" alt="" hidden />
        <i data-a="voile" />
        <canvas data-a="gl" />
        <img data-a="siege" alt="" hidden />
        <img className="mini" data-a="d" alt="" hidden />
        <img className="mini" data-a="g" alt="" hidden />
        <div data-a="chaud" aria-hidden="true">
          <img data-a="ciel2" alt="" hidden />
          <i data-a="voile2" />
          <img data-a="siege2" alt="" hidden />
          <img data-a="d2" alt="" hidden />
          <img data-a="g2" alt="" hidden />
        </div>
        {/* eslint-enable @next/next/no-img-element */}
        <canvas data-a="fx" />
        <div data-a="touche" role="application" tabIndex={0} aria-label={`${etat.aide || a.nom}. Au clavier : espace pour poser le doigt, les flèches pour le bouger.`} onPointerDown={() => setListe(false)} />
        <p data-a="bg" className="dit" />
        <p data-a="bd" className="dit" />
      </div>
      <div className="qui">
        <Tete image={x.tete} nom={prenom} taille={42} />
        <b>{prenom}</b>
      </div>
      <button type="button" className="pm-fermer" onClick={fermer} aria-label="Fermer" data-fermer>
        <Trace t="croix" />
      </button>
      <div className="commandes">
        <p className="aide" aria-live="polite">
          {etat.aide}
        </p>
        {prepare ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void partir();
            }}
          >
            {a.mot ? (
              <input
                className="pm-champ"
                value={mot}
                maxLength={a.mot.max}
                aria-label={a.mot.nom}
                placeholder={a.mot.nom}
                autoComplete="off"
                onChange={(e) => {
                  setMot(e.target.value);
                  lemot.current = e.target.value;
                  if (!jeu.current) return;
                  jeu.current.s.mot = e.target.value;
                  jeu.current.moment.change?.();
                }}
                data-attention-mot
              />
            ) : null}
            {liste ? (
              <div className="quand pm-verre" role="group" aria-label="Quand elle arrive">
                {(["", ...quandsDe(cle, Boolean(x.pluie))] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    aria-pressed={quand === q}
                    onClick={() => {
                      setQuand(q);
                      setListe(false);
                    }}
                    data-quand={q || "maintenant"}
                  >
                    {quandEnMots(q, prenom)}
                  </button>
                ))}
              </div>
            ) : null}
            <div className="actes">
              {EFFACE.includes(cle) && etat.trace ? (
                <button type="button" className="pm-pilule b pm-verre" onClick={() => jeu.current?.moment.efface?.()} data-effacer>
                  {a.voix ? "Recommencer" : "Effacer"}
                </button>
              ) : null}
              <button type="button" className="pm-pilule b pm-verre" aria-expanded={liste} onClick={() => setListe(!liste)} data-choisir-quand>
                {quandEnMots(quand, prenom)}
              </button>
              <button type="submit" className="pm-pilule" disabled={!pret || part} data-envoyer-attention>
                Envoyer
              </button>
            </div>
          </form>
        ) : etat.finie ? (
          <div className="actes">
            <button type="button" className="pm-pilule b pm-verre" onClick={revivre} data-revivre>
              Revivre
            </button>
            <button type="button" className="pm-pilule" onClick={fermer} data-fini>
              Fermer
            </button>
          </div>
        ) : (
          <div className="actes">
            {vraiSouffle && !micro ? (
              <button type="button" className="pm-pilule b pm-verre" onClick={() => void souffler()} data-souffler>
                Souffler pour de vrai
              </button>
            ) : null}
            {a.invite && vivre && !dite ? (
              <button type="button" className="pm-pilule b pm-verre" onClick={() => jeu.current?.moment.refuse?.()} data-pas-cette-fois>
                Pas cette fois
              </button>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
