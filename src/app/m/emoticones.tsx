"use client";

/**
 * 😄 LES ÉMOTICÔNES (`docs/univers/onglet-mini-moi.md`) : dans une conversation, un Mini-moi inventé par quelqu'un surgit entre eux deux,
 * joue le geste que son créateur lui a donné, puis reste en petit dans le fil. Le toucher le rejoue.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { FilPublic, MessagePublic } from "@/lib/direct/mini-clikme";
import { PRIX_EMOTICONE, type CreePublic, type EmoticonePublique } from "@/lib/direct/mini-crees";
import { enCreditsEtEuros } from "@/lib/direct/mini-film";
import { AvecGeste } from "./[jeton]/moi-vivant";
import { appelMini } from "./appel";
import { CarteEnMain } from "./attraper";
import { Trace } from "./ecrans";

type UneEmoticone = Extract<MessagePublic, { quoi: "emoticone" }>;

/** Ceux qu'il peut envoyer (`null` : pas encore lus, ou l'onglet n'est pas ouvert pour lui). */
export function useMesEmoticones(jeton: string, ouvert: boolean) {
  const [miens, setMiens] = useState<CreePublic[] | null>(null);
  const lire = useCallback(() => void appelMini<{ miens: CreePublic[] }>({ jeton, action: "miens" }, "/api/mini/crees").then((r) => r.erreur === undefined && r.miens && setMiens(r.miens.filter((x) => x.etat === "pret"))), [jeton]);
  useEffect(() => {
    if (ouvert) lire();
  }, [ouvert, lire]);
  return miens;
}

/** Au-dessus du petit visage : ses émoticônes, et ce que sait faire son Mini-moi. */
export function TiroirEmoticones({ miens, envoyer, catalogue, gestes }: { miens: CreePublic[]; envoyer: (id: string) => void; catalogue: () => void; gestes?: ReactNode }) {
  const [emo, setEmo] = useState(miens.length > 0 || !gestes);
  return (
    <div className="pm-tiroir pm-gestes pm-emos" role="group" aria-label="Réagir" data-tiroir-emoticones>
      <style>{STYLES}</style>
      {gestes ? (
        <div className="pm-deux">
          <button type="button" aria-pressed={emo} onClick={() => setEmo(true)} data-mes-emoticones>
            Émoticônes
          </button>
          <button type="button" aria-pressed={!emo} onClick={() => setEmo(false)} data-mes-gestes>
            Mon Mini-moi
          </button>
        </div>
      ) : null}
      {emo ? (
        <div className="liste">
          {miens.map((x) => (
            <button key={x.id} type="button" onClick={() => envoyer(x.id)} aria-label={`Envoyer ${x.nom}`} data-emoticone={x.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={x.image} alt="" />
              <span>{x.nom}</span>
            </button>
          ))}
          <button type="button" className="plus" onClick={catalogue} data-vers-catalogue>
            <Trace t="plus" />
            <span>Catalogue</span>
          </button>
        </div>
      ) : (
        gestes
      )}
    </div>
  );
}

/** Celles qu'il n'a pas encore vues surgissent l'une après l'autre ; toucher la petite la rejoue. */
export function useEmoticones(fil: Pick<FilPublic, "messages"> | null, o: { prendre?: (mini: string) => void; demanderAge: () => void }) {
  const toutes = (fil?.messages ?? []).filter((m): m is UneEmoticone => m.quoi === "emoticone");
  const [vues, setVues] = useState<ReadonlySet<string> | null>(null);
  const [revoir, setRevoir] = useState({ id: "", tour: 0 });
  if (fil && !vues) setVues(new Set(toutes.filter((m) => !m.neuf).map((m) => m.id)));
  const joue = toutes.find((m) => m.id === revoir.id && m.emoticone) ?? toutes.find((m) => vues && !vues.has(m.id) && m.emoticone) ?? null;
  const fini = () => {
    if (joue) setVues((x) => new Set([...(x ?? []), joue.id]));
    setRevoir((x) => ({ id: "", tour: x.tour + 1 }));
  };
  return {
    joue: Boolean(joue),
    /** dans la scène, entre leurs deux Mini-moi */
    surgit: joue?.emoticone ? <Surgit key={`${joue.id}-${revoir.tour}`} e={joue.emoticone} sur={joue.sur} fini={fini} /> : null,
    ligne: (m: UneEmoticone) => {
      const e = m.emoticone;
      if (!e)
        return m.ferme === "age" ? (
          <button type="button" className="pm-pilule b pm-verre" style={{ alignSelf: "flex-start" }} onClick={o.demanderAge} data-emoticone-fermee="age">
            Un Mini-moi t’attend. Dis-nous ton âge
          </button>
        ) : (
          <p className="pm-sous" data-emoticone-fermee={m.ferme ?? "partie"}>
            {m.ferme ? "Un Mini-moi, à voir plus tard" : "Un Mini-moi qui n’est plus là"}
          </p>
        );
      return (
        <div className={`pm-emo${m.moi ? " moi" : ""}`} data-une-emoticone={e.mini}>
          <button type="button" onClick={() => setRevoir((x) => ({ id: m.id, tour: x.tour + 1 }))} aria-label={`${e.nom}, revoir`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={e.image} alt="" />
          </button>
          {e.prenable && !m.moi && o.prendre ? (
            <button type="button" className="pm-pilule b pm-verre" onClick={() => o.prendre?.(e.mini)} data-moi-aussi>
              L’envoyer moi aussi, {enCreditsEtEuros(PRIX_EMOTICONE)}
            </button>
          ) : null}
        </div>
      );
    },
  };
}
/** 💥 Il surgit, joue son geste, et s'en va. */
function Surgit({ e, sur, fini }: { e: EmoticonePublique; /** ✋ le message qu'il attrape */ sur?: string; fini: () => void }) {
  const [part, setPart] = useState(false);
  const [carte] = useState(() => (e.attrape ? new CarteEnMain() : undefined));
  useEffect(() => {
    carte?.sur(sur ? document.querySelector<HTMLElement>(`[data-conversation] [data-message-garde="${CSS.escape(sur)}"]`) : null);
    return () => carte?.lacher();
  }, [carte, sur]);
  const suite = useRef(fini);
  useEffect(() => {
    suite.current = fini;
  });
  useEffect(() => {
    if (!part) return;
    const t = window.setTimeout(() => suite.current(), 280);
    return () => window.clearTimeout(t);
  }, [part]);
  return (
    <div className={`pm-surgit${part ? " part" : ""}`} data-surgit={e.mini}>
      <style>{STYLES}</style>
      <p>{e.par ? `${e.nom}, créé par ${e.par}` : e.nom}</p>
      <AvecGeste hauteur={210} geste={{ cle: e.mini, clip: e.clip, image: e.image, miroir: false, place: 240, carte, tient: e.attrape ? 1700 : 1100, fini: () => (carte?.lacher(), setPart(true)) }}>
        {null}
      </AvecGeste>
    </div>
  );
}

const STYLES = `
.pm-surgit{position:absolute;left:0;right:0;bottom:-14px;z-index:7;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none;animation:pm-surgit .45s cubic-bezier(.3,1.5,.5,1)}
.pm-surgit p{margin:0;max-width:90%;padding:5px 14px;border-radius:999px;background:#160d1fd9;color:#fff;font:800 15px/1.3 var(--pm-texte),sans-serif;text-align:center}
.pm-surgit .pm-joue{filter:drop-shadow(0 10px 14px #0009)}
.pm-surgit.part{opacity:0;transform:translateY(90px) scale(.4);transition:transform .28s ease-in,opacity .28s ease-in}
@keyframes pm-surgit{from{opacity:0;transform:translateY(120px) scale(.3)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.pm-surgit{animation:none}.pm-surgit.part{transform:none}}
.pm-emo{align-self:flex-start;display:flex;flex-direction:column;align-items:flex-start;gap:6px}
.pm-emo.moi{align-self:flex-end;align-items:flex-end}
.pm-emo>button:first-child{border:0;padding:0;background:none;cursor:pointer}
.pm-emo img{display:block;height:104px;max-width:150px;object-fit:contain;filter:drop-shadow(0 4px 4px #0007)}
.pm-tiroir.pm-emos{width:min(358px,calc(100vw - 32px))}
.pm-emos .pm-gestes{position:static;width:auto;padding:0;background:none;border:0;box-shadow:none;animation:none;-webkit-backdrop-filter:none;backdrop-filter:none}
.pm-emos .pm-deux{margin-bottom:8px}
.pm-tiroir.pm-emos .pm-deux button{justify-content:center;padding:0 8px;min-height:44px;border-radius:999px}
.pm-tiroir.pm-emos .pm-deux button[aria-pressed=true]{background:#d0156f}
.pm-emos .liste{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;max-height:230px;overflow-y:auto}
.pm-tiroir.pm-emos .liste button{min-width:0;min-height:98px;padding:4px 2px;border:2px solid #0000;border-radius:16px;background:none;color:#fff;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;font:700 13px/1.15 var(--pm-texte),sans-serif;text-align:center}
.pm-emos .liste img{height:64px;max-width:100%;object-fit:contain}
.pm-emos .liste span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pm-tiroir.pm-emos .liste .plus{border:2px dashed #ffffff66;justify-content:center}
`;
