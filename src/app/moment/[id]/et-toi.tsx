"use client";

/**
 * 📸 « ET TOI, TU AURAIS RÉAGI COMMENT ? » (« Mon Moment », lot M2 ; `lib/direct/moment-reponses.ts`). Sous le moment
 * rejoué : cinq réactions à toucher, son prénom (s'il n'a pas de figurine), « Envoyer ma réaction » — sans compte. Puis
 * sa réaction à côté de celle de son ami (« Léa 😂 · Toi 😱 »), « Ta réaction est partie chez Léa ✓ », et « Crée ta
 * figurine : la prochaine fois, c'est ta tête qui réagit ». Dessous, ceux qui ont réagi aussi.
 *
 * Sur sa propre page, celui qui l'a envoyé voit seulement ce qu'on lui a répondu.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MOMENTS, type CleMoment } from "@/lib/direct/grands-moments";
import { CHOIX_REPONSE, PHRASES_REPONSE as P, REPONSES_MOMENT as R, compteDesReponses, type VueReponses } from "@/lib/direct/moment-reponses";
import { FIN_DU_MOMENT } from "./rejouer";

export function EtToi({ id, prenom, e, depart }: { id: string; prenom: string; e: CleMoment; depart: VueReponses }) {
  const [vue, setVue] = useState<VueReponses>(depart);
  const [choix, setChoix] = useState<CleMoment | null>(depart.mienne);
  // (il change d'avis : son prénom est déjà là)
  const [nom, setNom] = useState(() => depart.reponses.find((x) => x.moi)?.prenom ?? "");
  const [modifier, setModifier] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [partie, setPartie] = useState(false);
  const [erreur, setErreur] = useState("");
  const [allume, setAllume] = useState(false);
  const bloc = useRef<HTMLElement>(null);

  // (📸 M1 : le moment s'est rejoué — « Et toi ? » s'allume, et vient sous les yeux)
  useEffect(() => {
    const fin = () => {
      setAllume(true);
      if (!vue.mienne && !vue.auteur) bloc.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      window.setTimeout(() => setAllume(false), 2400);
    };
    window.addEventListener(FIN_DU_MOMENT, fin);
    return () => window.removeEventListener(FIN_DU_MOMENT, fin);
  }, [vue.mienne, vue.auteur]);

  const envoyer = async () => {
    if (!choix || envoi) return;
    if (!vue.habitant && !nom.trim()) {
      setErreur(P.sansPrenom);
      return;
    }
    setEnvoi(true);
    setErreur("");
    try {
      const r = await fetch(`/api/direct/moment/${encodeURIComponent(id)}/reponses`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ e: choix, ...(nom.trim() ? { prenom: nom.trim() } : {}) }),
      });
      const j = (await r.json().catch(() => ({}))) as Partial<VueReponses> & { error?: string };
      if (!r.ok || !Array.isArray(j.reponses)) {
        setErreur(j.error || P.panne);
        return;
      }
      setVue({ reponses: j.reponses, total: Number(j.total) || j.reponses.length, auteur: false, habitant: !!j.habitant, mienne: j.mienne ?? choix });
      setModifier(false);
      setPartie(true);
    } catch {
      setErreur(P.panne);
    } finally {
      setEnvoi(false);
    }
  };

  const autres = vue.reponses.filter((x) => !x.moi);
  const comptes = compteDesReponses(autres);
  const choisir = !vue.auteur && (!vue.mienne || modifier);
  const lien = vue.habitant ? P.revenir : P.creer;

  return (
    <section ref={bloc} className={`et${allume ? " allume" : ""}`} data-et-toi={vue.auteur ? "auteur" : choisir ? "choisir" : "envoye"}>
      {choisir ? (
        <>
          <h2>{P.etToi}</h2>
          <div className="et-choix" role="radiogroup" aria-label={P.etToi}>
            {CHOIX_REPONSE.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={choix === c}
                className={choix === c ? "choisi" : ""}
                style={{ ["--c" as string]: MOMENTS[c].couleur } as React.CSSProperties}
                data-choix={c}
                onClick={() => {
                  setChoix(c);
                  setErreur("");
                }}
              >
                <b aria-hidden>{MOMENTS[c].e}</b>
                <small>{MOMENTS[c].nom}</small>
              </button>
            ))}
          </div>
          {(!vue.habitant || erreur === P.sansPrenom) && (
            <input
              className="et-prenom"
              data-prenom
              type="text"
              inputMode="text"
              autoComplete="given-name"
              enterKeyHint="send"
              maxLength={R.prenomMax}
              placeholder={P.tonPrenom}
              aria-label={P.tonPrenom}
              value={nom}
              onChange={(x) => {
                setNom(x.target.value);
                setErreur("");
              }}
              onKeyDown={(x) => {
                if (x.key === "Enter") void envoyer();
              }}
            />
          )}
          <button type="button" className="et-envoyer" data-envoyer disabled={!choix || envoi} onClick={() => void envoyer()}>
            {choix ? `${MOMENTS[choix].e} ${P.envoyer}` : P.quoi}
          </button>
          {erreur && (
            <p className="et-erreur" role="alert" data-erreur-reponse>
              {erreur}
            </p>
          )}
        </>
      ) : vue.auteur ? null : (
        <>
          <p className="et-ok" data-partie={partie ? "" : undefined}>
            {partie ? P.partie(prenom) : vue.mienne ? P.tuAsReagi(vue.mienne) : ""}
          </p>
          <div className="et-duo" data-duo>
            <span style={{ ["--c" as string]: MOMENTS[e].couleur } as React.CSSProperties}>
              <b aria-hidden>{MOMENTS[e].e}</b> {prenom}
            </span>
            {vue.mienne && (
              <span className="moi" style={{ ["--c" as string]: MOMENTS[vue.mienne].couleur } as React.CSSProperties}>
                <b aria-hidden>{MOMENTS[vue.mienne].e}</b> {P.toi}
              </span>
            )}
          </div>
          <button type="button" className="et-changer" data-changer onClick={() => setModifier(true)}>
            {P.changer}
          </button>
        </>
      )}

      {(vue.auteur || autres.length > 0) && (
        <div className="et-autres" data-reponses={autres.length}>
          <h3>{vue.auteur ? P.ilsTOntRepondu : P.ilsOntReagi}</h3>
          {autres.length === 0 ? (
            <p className="et-personne">{P.personneEncore}</p>
          ) : (
            <>
              <p className="et-comptes" data-comptes>
                {comptes.map((x) => `${MOMENTS[x.e].e} ${x.n}`).join(" · ")}
              </p>
              <ul className="et-liste">
                {autres.slice(0, R.montrees).map((x, i) => (
                  <li key={`${x.le}-${i}`} style={{ ["--c" as string]: MOMENTS[x.e].couleur } as React.CSSProperties}>
                    <b aria-hidden>{MOMENTS[x.e].e}</b> {x.prenom}
                  </li>
                ))}
                {autres.length > R.montrees && <li className="plus">{P.plus(autres.length - R.montrees)}</li>}
              </ul>
            </>
          )}
        </div>
      )}

      {!vue.auteur && (
        <Link className={`et-creer${!choisir ? " plein" : ""}`} data-reagis href="/collection">
          {lien}
        </Link>
      )}
      <style>{STYLES}</style>
    </section>
  );
}

const STYLES = `
.et{width:100%;max-width:420px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:12px;padding:16px 14px;border-radius:20px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);transition:box-shadow .4s,border-color .4s}
.et.allume{border-color:#FF2E9A;box-shadow:0 0 0 3px rgba(255,46,154,.35),0 12px 30px -10px rgba(255,46,154,.6)}
.et h2{margin:0;font-size:18px;font-weight:800;line-height:1.25;text-wrap:balance}
.et h3{margin:0;font-size:14px;font-weight:800;opacity:.85}
.et-choix{display:flex;justify-content:center;gap:6px;width:100%}
.et-choix button{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;padding:9px 2px 7px;border-radius:16px;border:2px solid transparent;background:rgba(255,255,255,.09);color:inherit;font:inherit;cursor:pointer;transition:transform .15s,border-color .15s,background .15s}
.et-choix button b{font-size:30px;line-height:1}
.et-choix button small{font-size:10.5px;font-weight:700;line-height:1.15;opacity:.85;text-wrap:balance}
.et-choix button.choisi{border-color:var(--c);background:color-mix(in srgb,var(--c) 26%,transparent);transform:translateY(-3px) scale(1.04)}
.et-prenom{width:100%;box-sizing:border-box;padding:12px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.25);color:#FFF4E6;font:inherit;font-size:16px;text-align:center}
.et-prenom::placeholder{color:rgba(255,244,230,.55)}
.et-envoyer,.et-creer{display:block;width:100%;box-sizing:border-box;padding:13px 18px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-weight:800;font-size:16px;text-decoration:none;cursor:pointer}
.et-envoyer:disabled{background:rgba(255,255,255,.14);color:rgba(255,244,230,.7);cursor:default}
.et-creer{background:rgba(255,255,255,.12);color:#FFF4E6}
.et-creer.plein{background:#FF2E9A;color:#fff}
.et-erreur{margin:0;color:#FFB4B4;font-weight:700;font-size:14px}
.et-ok{margin:0;font-weight:800;font-size:16px;color:#9CF0B6;min-height:1.2em}
.et-duo{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.et-duo span{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:999px;background:color-mix(in srgb,var(--c) 24%,rgba(0,0,0,.2));border:2px solid var(--c);font-weight:800}
.et-duo span b{font-size:24px;line-height:1}
.et-changer{border:0;background:none;color:inherit;opacity:.75;font:inherit;font-size:14px;text-decoration:underline;cursor:pointer;padding:4px}
.et-autres{width:100%;display:flex;flex-direction:column;align-items:center;gap:8px}
.et-comptes{margin:0;font-weight:800;font-size:15px}
.et-personne{margin:0;font-size:14px;opacity:.75}
.et-liste{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;justify-content:center;gap:6px}
.et-liste li{display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:999px;background:color-mix(in srgb,var(--c,#888) 20%,rgba(255,255,255,.06));font-size:13px;font-weight:700;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.et-liste li.plus{background:rgba(255,255,255,.12)}
`;
