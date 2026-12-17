"use client";

/**
 * 😇😈 LE DOUBLE VERDICT (lot DV1 ; `src/lib/direct/double-verdict.ts`, `docs/univers/bons-plans.md` § 5, maquette écran 9).
 *
 * Une photo (un lieu, un plat, une vitrine), le lieu si on veut (« 📍 Où es-tu ? »), puis la scène : son ange et son démon
 * assis sur le bord, deux bulles à la fois, « La suite › » fait avancer. Chaque bulle porte son étiquette (👀 je vois,
 * ✓ je sais, 💭 j'en pense, — je ne sais pas). Si un proche est passé au même lieu, sa figurine entre dans la scène avec sa
 * vraie phrase. Puis on tranche, et on peut publier (l'ange, le démon, leurs deux dernières répliques et le camp choisi).
 */
import { useRef, useState } from "react";
import { Feuille } from "../ma-figurine";
import { FigurineAuBord, appeler, photoReduite, type FigurinePhoto } from "./fil-photos";
import { OuEsTu } from "./ou-es-tu";
import type { Avis, Lieu } from "@/lib/direct/bons-plans";
import { CAMPS, ETIQUETTES, NOMS_CAMPS, PHRASES_VERDICT as V, type Camp, type Replique } from "@/lib/direct/double-verdict";
import type { Rush } from "@/lib/direct/photo-commentee";

type Ami = { prenom: string; texte: string; avis: Avis | null; figurine: string; assis: Rush | null };

export function DoubleVerdict({ ouverte, moi, onFermer, onPubliee }: { ouverte: boolean; moi: FigurinePhoto; onFermer: () => void; onPubliee: () => void }) {
  const [photo, setPhoto] = useState("");
  const [lieu, setLieu] = useState<Lieu | null>(null);
  const [avis, setAvis] = useState<Avis | null>(null);
  const [scene, setScene] = useState<Replique[] | null>(null);
  const [ami, setAmi] = useState<Ami | null>(null);
  const [n, setN] = useState(2);
  const [camp, setCamp] = useState<Camp | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  const choisirRef = useRef<HTMLInputElement>(null);
  const prendreRef = useRef<HTMLInputElement>(null);
  const ad = moi.angeDemon ?? null;

  const remettre = () => {
    setPhoto("");
    setLieu(null);
    setAvis(null);
    setScene(null);
    setAmi(null);
    setN(2);
    setCamp(null);
    setErreur("");
  };
  const fermer = () => {
    if (occupe) return;
    remettre();
    onFermer();
  };
  const recue = async (f: File | undefined) => {
    if (!f) return;
    setErreur("");
    const url = await photoReduite(f);
    if (!url) return setErreur("Cette photo ne passe pas. Choisis-en une autre.");
    setScene(null);
    setAmi(null);
    setN(2);
    setCamp(null);
    setPhoto(url);
  };
  const lancer = async () => {
    if (!photo || occupe) return;
    setOccupe(true);
    setErreur("");
    const r = await appeler<{ scene?: Replique[]; ami?: Ami | null }>({ action: "double-verdict", photo, ...(lieu ? { lieu } : {}) });
    setOccupe(false);
    if (r.error || !r.scene?.length) return setErreur(r.error || V.rate);
    setScene(r.scene);
    setAmi(r.ami ?? null);
    setN(2);
    setCamp(null);
  };
  const publier = async () => {
    if (!scene || occupe) return;
    const ange = [...scene].reverse().find((r) => r.qui === "ange")?.texte ?? "";
    const demon = [...scene].reverse().find((r) => r.qui === "demon")?.texte ?? "";
    setOccupe(true);
    setErreur("");
    const r = await appeler<{ id?: string }>({ action: "publier", qui: "ange-demon", texte: ange, texte2: demon, ia: true, ton: null, ...(lieu ? { lieu, avis } : {}), ...(camp ? { verdict: camp } : {}) });
    setOccupe(false);
    if (r.error || !r.id) return setErreur(r.error || "La photo n’est pas partie. Réessaie.");
    remettre();
    onPubliee();
  };

  const fin = scene ? scene.length : 0;
  const amiLa = Boolean(scene && ami && n > fin);
  const finie = Boolean(scene && n >= fin && (!ami || amiLa));
  // (deux bulles à la fois : la dernière de l'ange et la dernière du démon déjà dites)
  const dites = scene ? scene.slice(0, Math.min(n, fin)) : [];
  const derniere = (q: "ange" | "demon") => [...dites].reverse().find((r) => r.qui === q);
  const bulle = (r: Replique | undefined, cote: "ange" | "demon") =>
    r && !amiLa ? (
      <p key={`${cote}${dites.lastIndexOf(r)}`} className={`pcm-bulle pcm-bulle-${cote} dv-bulle`}>
        {r.texte}
        <small className={`dv-etiquette dv-${r.etiquette}`}>
          {ETIQUETTES[r.etiquette].e} {ETIQUETTES[r.etiquette].nom}
        </small>
      </p>
    ) : null;

  return (
    <Feuille ouverte={ouverte} onFermer={fermer} titre={V.titre} className="pcm-feuille">
      <h3 className="tf-feuille-titre">{V.titre}</h3>
      <input ref={choisirRef} type="file" accept="image/*" hidden onChange={(e) => (void recue(e.target.files?.[0]), (e.target.value = ""))} />
      <input ref={prendreRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => (void recue(e.target.files?.[0]), (e.target.value = ""))} />
      {!ad ? (
        <p className="pcm-aide">{V.pasFaits}</p>
      ) : !photo ? (
        <div className="pcm-choix">
          <button type="button" className="pcm-gros" onClick={() => prendreRef.current?.click()}>
            {V.prendre}
          </button>
          <button type="button" className="pcm-gros" onClick={() => choisirRef.current?.click()}>
            {V.choisir}
          </button>
          <p className="pcm-aide">{V.aide}</p>
        </div>
      ) : (
        <>
          {scene && (
            <p className="dv-legende" aria-hidden>
              {Object.values(ETIQUETTES).map((e) => (
                <span key={e.nom}>
                  {e.e} {e.nom}
                </span>
              ))}
            </p>
          )}
          <div className={`pcm-photo pcm-apercu${amiLa ? " avec-invite" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="pcm-img" src={photo} alt="Ta photo" />
            {lieu && <span className="bp-pastille"><span>📍 {lieu.nom}</span></span>}
            {bulle(derniere("ange"), "ange")}
            {bulle(derniere("demon"), "demon")}
            <FigurineAuBord f={{ figurine: "" }} rush={ad.ange} pose="assis" largeur={amiLa ? "26%" : "30%"} ailes {...(amiLa ? { decale: "1%" } : {})} />
            <FigurineAuBord f={{ figurine: "" }} rush={ad.demon} pose="assis" largeur={amiLa ? "26%" : "30%"} cote="droite" ailes {...(amiLa ? { decale: "24%" } : {})} />
            {amiLa && ami && (
              <span className="pcm-invite entre">
                <p className="pcm-bulle pcm-bulle-invite dv-bulle">
                  {ami.avis === "oui" ? "👍 " : ami.avis === "non" ? "👎 " : ami.avis === "bof" ? "🤷 " : ""}
                  {ami.texte}
                  <small className="dv-etiquette dv-ami">{V.amiPasse(ami.prenom)}</small>
                </p>
                <FigurineAuBord f={{ assis: ami.assis, figurine: ami.figurine }} cote="droite" largeur="30%" />
              </span>
            )}
          </div>
          {!scene ? (
            <>
              <button type="button" className="pcm-lien pcm-autre-photo" onClick={() => choisirRef.current?.click()} disabled={occupe}>
                {V.refaire}
              </button>
              <OuEsTu lieu={lieu} avis={avis} onLieu={setLieu} onAvis={setAvis} occupe={occupe} />
              <button type="button" className="pcm-publier" onClick={() => void lancer()} disabled={occupe}>
                {occupe ? V.regardent : V.lancer}
              </button>
            </>
          ) : !finie ? (
            <button type="button" className="pcm-publier dv-suite" onClick={() => setN(n + 1)}>
              {n >= fin && ami ? V.ami(ami.prenom) : V.suite}
            </button>
          ) : (
            <>
              <p className="pcm-etiquette">{V.trancher}</p>
              <div className="dv-camps" role="radiogroup" aria-label={V.trancher}>
                {CAMPS.map((c) => (
                  <button key={c} type="button" role="radio" aria-checked={camp === c} className={camp === c ? "on" : ""} onClick={() => setCamp(camp === c ? null : c)}>
                    {NOMS_CAMPS[c].choix}
                  </button>
                ))}
              </div>
              <button type="button" className="pcm-publier" onClick={() => void publier()} disabled={occupe}>
                {occupe ? "…" : V.publier}
              </button>
              <button type="button" className="pcm-lien pcm-autre-photo" onClick={() => remettre()} disabled={occupe}>
                {V.refaire}
              </button>
            </>
          )}
        </>
      )}
      {erreur && (
        <p className="pcm-erreur" role="alert">
          {erreur}
        </p>
      )}
    </Feuille>
  );
}

/** La pastille du camp choisi, sous une photo publiée par le Double Verdict. */
export function PastilleVerdict({ camp, prenom }: { camp: Camp; prenom: string }) {
  return <p className="dv-pastille">{NOMS_CAMPS[camp].pastille(prenom)}</p>;
}

export const CSS_DOUBLE_VERDICT = `
.dv-legende{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 8px;font-size:11px;font-weight:700}
.dv-legende span{padding:3px 8px;border-radius:999px;background:rgba(255,255,255,.07)}
.dv-bulle small.dv-etiquette{display:block;margin-top:4px;font-size:10.5px;font-weight:800;opacity:.75}
.dv-sais{color:#1f6b2a}.dv-vois{color:#7a4a12}.dv-pense{color:#5b2f86}.dv-sais-pas{color:#555}.dv-ami{color:#8a2a55}
.dv-camps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:10px}
.dv-camps button{min-height:52px;padding:2px 4px;border-radius:14px;border:2px solid rgba(255,196,140,.14);background:rgba(255,255,255,.04);color:inherit;font:inherit;font-size:12.5px;font-weight:800;line-height:1.2;cursor:pointer}
.dv-camps button.on{border-color:#ff5fa8;background:rgba(255,95,168,.14)}
.dv-suite{margin-top:6px}
.dv-pastille{margin:6px 0 0;font-size:13px;font-weight:800;color:#f5a23a}
`;
