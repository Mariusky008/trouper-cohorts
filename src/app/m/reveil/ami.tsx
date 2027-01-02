"use client";

/**
 * ⏰ RÉVEILLER UN AMI DEMAIN (`docs/univers/reveil.md` § 6) : depuis le « + » d'une conversation, un mot ou sa vraie voix, dit par un de ses
 * Mini-moi. Scellé jusqu'à son réveil. Et sa carte, dans la conversation.
 */
import { useCallback, useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { roleMini, type CarnetPublic, type FilPublic, type MessagePublic, type RoleMini } from "@/lib/direct/mini-clikme";
import { FERMEE } from "@/lib/direct/live-bouche";
import type { VisageMini } from "@/lib/direct/mini-bouche";
import { AU_REVEIL, MOT_REVEIL_MAX } from "@/lib/direct/mini-reveil";
import { Trace } from "../ecrans";
import { MiniQuiParle, StylesDuLive, memeImage, sesTraits } from "../live";
import { Barre } from "../messagerie";
import { Styles } from "./reveil";

type MessageReveil = Extract<MessagePublic, { quoi: "reveil" }>;
type LaBarre = Pick<ComponentProps<typeof Barre>, "vocal" | "demanderAge">;
const fermee = () => FERMEE;

export function useReveillerUnAmi({ c, fil, prenom, depart, avec, age, envoyer, retirer, regler }: {
  c: CarnetPublic;
  fil: FilPublic | null;
  prenom: string;
  /** celui qu'il montre ici */
  depart: RoleMini;
  /** de l'onglet Mini-moi : « Réveiller un ami avec lui » */
  avec?: RoleMini;
  /** sa date de naissance manque */
  age: () => void;
  envoyer: (envoi: Record<string, unknown>) => Promise<boolean>;
  retirer: (message: string) => void;
  /** « Régler mon réveil » */
  regler: () => void;
}) {
  const [ouvert, setOuvert] = useState(Boolean(avec));
  const fermer = useCallback(() => setOuvert(false), []);
  const scelle = fil?.messages.findLast((m) => m.quoi === "reveil" && m.moi && m.etat === "scelle");
  const possible = Boolean(fil) && c.roles.length > 0;
  return {
    tiroir: possible ? [{ cle: "reveil", nom: scelle ? "Changer son réveil" : `Réveiller ${prenom} demain`, trace: "reveil" as const, faire: () => setOuvert(true) }] : [],
    dessus:
      ouvert && fil ? (
        <Ecrire
          c={c}
          prenom={prenom}
          depart={avec ?? (c.roles.some((r) => r.cle === "demon") ? "demon" : depart)}
          vocal={fil.fichiers === "oui" ? true : fil.fichiers === "age" ? "age" : false}
          demanderAge={() => (setOuvert(false), age())}
          fermer={fermer}
          envoyer={async (envoi) => {
            const ok = await envoyer(envoi);
            if (ok) setOuvert(false);
            return ok;
          }}
        />
      ) : undefined,
    /** `voix` : la sienne, comme les autres de la conversation */
    carte: (m: MessageReveil, voix: ReactNode): ReactNode => {
      const dort = m.etat === "scelle";
      return (
        <div className="lv-carte rv-carte" data-carte-reveil={m.etat} data-de={m.moi ? "moi" : "lui"}>
          <StylesDuLive />
          <Styles />
          <Trace t="reveil" taille={34} />
          <p>
            {m.moi ? (dort ? `Tu réveilles ${prenom} demain` : m.debout ? `${prenom} a ouvert les yeux` : `Ton mot est arrivé`) : dort ? `${prenom} te réveille demain` : `Le mot du réveil ${/^[aeiouyhéèêîôû]/i.test(prenom) ? "d’" : "de "}${prenom}`}
            <small>
              {m.moi
                ? dort
                  ? "Ton mot s’ouvrira quand son réveil sonnera."
                  : m.encore
                    ? `Après « Encore 5 minutes ». ${roleMini(m.role).nom.replace(/^Mon /, "Ton ")} s’en est occupé.`
                    : m.debout
                      ? "Du premier coup."
                      : ""
                : dort
                  ? "Son mot s’ouvrira quand ton réveil sonnera."
                  : ""}
            </small>
          </p>
          {m.mot ? <q>{m.mot}</q> : null}
          {voix}
          {m.ferme ? <p className="rv-petite">{m.ferme === "age" ? "Dis ta date de naissance pour l’écouter." : "Cette voix ne peut pas s’écouter ici."}</p> : null}
          {dort ? (
            <div>
              {m.moi ? (
                <>
                  <button type="button" onClick={() => retirer(m.id)} data-retirer-le-reveil>
                    Retirer
                  </button>
                  <button type="button" className="oui" onClick={() => setOuvert(true)} data-changer-le-reveil>
                    Changer
                  </button>
                </>
              ) : (
                <button type="button" className="oui" onClick={regler} data-regler-mon-reveil>
                  Régler mon réveil
                </button>
              )}
            </div>
          ) : m.ferme === "age" ? (
            <div>
              <button type="button" className="oui" onClick={age}>
                Dire ma date de naissance
              </button>
            </div>
          ) : null}
        </div>
      );
    },
  };
}

function Ecrire({ c, prenom, depart, vocal, demanderAge, envoyer, fermer }: { c: CarnetPublic; prenom: string; depart: RoleMini; vocal: boolean | "age"; demanderAge: () => void; envoyer: (envoi: Record<string, unknown>) => Promise<boolean>; fermer: () => void }) {
  const [role, setRole] = useState(depart);
  const image = memeImage(c.roles.find((r) => r.cle === role)?.image ?? "");
  const [traits, setTraits] = useState<Record<string, VisageMini>>({});
  const [souci, setSouci] = useState("");
  const la = image in traits;
  useEffect(() => {
    if (la) return;
    let parti = false;
    const poser = (t: VisageMini) => parti || setTraits((x) => ({ ...x, [image]: t }));
    void sesTraits(image).then(poser, () => poser(null));
    return () => void (parti = true);
  }, [la, image]);
  const boite = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    boite.current?.focus({ preventScroll: true });
    const t = (e: KeyboardEvent) => e.key === "Escape" && fermer();
    window.addEventListener("keydown", t);
    return () => window.removeEventListener("keydown", t);
  }, [fermer]);
  const barre: LaBarre = { vocal: vocal === true ? (donnees: string) => envoyer({ role, donnees }) : vocal || undefined, demanderAge };
  return (
    <div className="pm-dessus rv rv-ecrire" role="dialog" aria-modal="true" aria-label={`Réveiller ${prenom} demain`} tabIndex={-1} ref={boite} data-reveiller-un-ami={role}>
      <StylesDuLive />
      <Styles />
      <div className="rv-lui" key={role}>
        <MiniQuiParle j={{ role, image, traits: traits[image] }} bouche={fermee} nom={roleMini(role).nom} />
      </div>
      <i className="rv-ombre" />
      <button type="button" className="rv-x" onClick={fermer} aria-label="Retour" data-fermer-son-reveil>
        <Trace t="retour" />
      </button>
      <div className="rv-titre ami">
        <h2>Réveiller {prenom} demain</h2>
      </div>
      <div className="rv-bas">
        <h2>{roleMini(role).nom}</h2>
        <p>
          {AU_REVEIL[role].c} Si {prenom} repousse, {AU_REVEIL[role].ami}.
        </p>
        <div className="rv-choix" role="radiogroup" aria-label="Qui dit ton mot ?">
          {c.roles.map((r) => (
            <button key={r.cle} type="button" role="radio" aria-checked={r.cle === role} aria-label={roleMini(r.cle).nom} onClick={() => setRole(r.cle)} data-son-reveil-en={r.cle}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.image} alt="" loading="lazy" />
            </button>
          ))}
        </div>
        <div className="rv-barre">
          <Barre label={barre.vocal ? "Ton mot, ou ta voix" : "Ton mot du matin"} max={MOT_REVEIL_MAX} envoyer={(t) => envoyer({ role, mot: t })} {...barre} dire={setSouci} />
        </div>
        {souci ? (
          <p role="alert" className="rv-souci">
            {souci}
          </p>
        ) : null}
        <small>Rien ne s’ouvre avant son réveil. L’heure, c’est {prenom} qui la choisit.</small>
      </div>
    </div>
  );
}
