"use client";

/**
 * 😇😈 LE DOUBLE VERDICT (lot DV1 ; `src/lib/direct/double-verdict.ts`, `docs/univers/bons-plans.md` § 5, maquette écran 9).
 *
 * Une photo (un lieu, un plat, une vitrine), le lieu si on veut (« 📍 Où es-tu ? »), puis la scène : son ange et son démon
 * assis sur le bord, deux bulles à la fois, « La suite › » fait avancer. Chaque bulle porte son étiquette (👀 je vois,
 * ✓ je sais, 💭 j'en pense, — je ne sais pas). Si un proche est passé au même lieu, sa figurine entre dans la scène avec sa
 * vraie phrase. Puis on tranche, et on peut publier (l'ange, le démon, leurs deux dernières répliques et le camp choisi).
 *
 * 🤔 (lot DV2, maquette écran 13) ou bien « Vous feriez quoi ? » : on publie sans trancher, la question part à quelques
 * proches cochés ; ils viennent s'asseoir sur la photo avec leur camp, puis on tranche depuis le fil (`ReponsesQuestion`).
 */
import { useRef, useState } from "react";
import { Feuille } from "../ma-figurine";
import { FigurineAuBord, appeler, photoReduite, type FigurinePhoto } from "./fil-photos";
import { OuEsTu } from "./ou-es-tu";
import type { Avis, Lieu } from "@/lib/direct/bons-plans";
import { CAMPS, DEMANDES_MAX, ETIQUETTES, NOMS_CAMPS, PHRASES_VERDICT as V, PHRASES_WA, QUESTION_DEFAUT, comme, type Camp, type Replique } from "@/lib/direct/double-verdict";
import { lienWhatsApp } from "@/lib/direct/carnet-proches";
import type { CommentaireVue, PhotoVue, ProcheVu, Rush } from "@/lib/direct/photo-commentee";

type Ami = { prenom: string; texte: string; avis: Avis | null; figurine: string; assis: Rush | null };

export function DoubleVerdict({ ouverte, moi, proches = [], onFermer, onPubliee }: { ouverte: boolean; moi: FigurinePhoto; proches?: ProcheVu[]; onFermer: () => void; onPubliee: () => void }) {
  const [photo, setPhoto] = useState("");
  const [lieu, setLieu] = useState<Lieu | null>(null);
  const [avis, setAvis] = useState<Avis | null>(null);
  const [scene, setScene] = useState<Replique[] | null>(null);
  const [ami, setAmi] = useState<Ami | null>(null);
  const [n, setN] = useState(2);
  const [camp, setCamp] = useState<Camp | null>(null);
  // (🤔 lot DV2) « Vous feriez quoi ? » : la question et les proches cochés
  const [demande, setDemande] = useState(false);
  const [question, setQuestion] = useState(QUESTION_DEFAUT);
  const [coches, setCoches] = useState<string[]>([]);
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
    setDemande(false);
    setQuestion(QUESTION_DEFAUT);
    setCoches([]);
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
  const publier = async (aQui: string[] = []) => {
    if (!scene || occupe) return;
    if (demande && !aQui.length) return setErreur(V.envoyer(0, ""));
    const ange = [...scene].reverse().find((r) => r.qui === "ange")?.texte ?? "";
    const demon = [...scene].reverse().find((r) => r.qui === "demon")?.texte ?? "";
    setOccupe(true);
    setErreur("");
    const r = await appeler<{ id?: string }>({ action: "publier", qui: "ange-demon", texte: ange, texte2: demon, ia: true, ton: null, ...(lieu ? { lieu, avis } : {}), ...(aQui.length ? { demander: aQui, question } : camp ? { verdict: camp } : {}) });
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
          ) : demande ? (
            <>
              <p className="pcm-aide">{V.demanderAide}</p>
              <label className="pcm-etiquette" htmlFor="dv-question">{V.taQuestion}</label>
              <textarea id="dv-question" className="pcm-texte" rows={2} maxLength={140} value={question} onChange={(e) => setQuestion(e.target.value)} />
              <p className="pcm-etiquette">{V.aQui}</p>
              <div className="dv-proches" role="group" aria-label={V.aQui}>
                {proches.map((q) => {
                  const on = coches.includes(q.cle);
                  return (
                    <button key={q.cle} type="button" aria-pressed={on} className={on ? "on" : ""} disabled={!on && coches.length >= DEMANDES_MAX} onClick={() => setCoches(on ? coches.filter((c) => c !== q.cle) : [...coches, q.cle])}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {q.figurine ? <img src={q.figurine} alt="" /> : <span className="dv-ini">{q.prenom.slice(0, 1)}</span>}
                      {q.prenom}
                      <small>{on ? "✓" : "\u00a0"}</small>
                    </button>
                  );
                })}
              </div>
              <button type="button" className="pcm-publier" onClick={() => void publier(coches)} disabled={occupe || !coches.length || !question.trim()}>
                {occupe ? "…" : V.envoyer(coches.length, proches.find((q) => q.cle === coches[0])?.prenom ?? "")}
              </button>
              <p className="pcm-aide">{V.envoyerAide}</p>
              <button type="button" className="pcm-lien pcm-autre-photo" onClick={() => setDemande(false)} disabled={occupe}>
                ‹ {V.trancher}
              </button>
            </>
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
              {/* (🤔 lot DV2) pas encore décidé : on demande à ses proches */}
              {proches.length > 0 ? (
                <button type="button" className="pcm-publier dv-demander" onClick={() => (setCamp(null), setDemande(true))} disabled={occupe}>
                  {V.demander}
                </button>
              ) : (
                <p className="pcm-aide">{V.personne}</p>
              )}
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

/** La pastille du camp choisi, sous une photo publiée par le Double Verdict ; (lot DV2) « comme Sami et Inès ». */
export function PastilleVerdict({ camp, prenom, avec = [] }: { camp: Camp; prenom: string; avec?: string[] }) {
  return <p className="dv-pastille">{NOMS_CAMPS[camp].pastille(prenom)}{comme(avec)}</p>;
}

/** Les phrases toutes faites d'un camp (« Vous feriez quoi ? ») : le camp d'abord, puis la phrase en un toucher. */
export function ChoixDuCamp({ choix, onChoix }: { choix: Camp | null; onChoix: (c: Camp) => void }) {
  return (
    <div className="dv-camps" role="radiogroup" aria-label={V.tonChoix}>
      {CAMPS.map((c) => (
        <button key={c} type="button" role="radio" aria-checked={choix === c} className={choix === c ? "on" : ""} onClick={() => onChoix(c)}>
          {NOMS_CAMPS[c].choix}
        </button>
      ))}
    </div>
  );
}

/**
 * 🤔 (lot DV2, maquette écran 14) Sous une photo qui pose « Vous feriez quoi ? » :
 * vu de l'auteur, les têtes de ceux qui ont répondu rangées dans les trois camps (jamais de score), ceux qu'on attend, et
 * les trois boutons pour trancher ; vu d'un proche à qui elle est posée, la question et « 🤔 Je tranche ».
 */
export function ReponsesQuestion({ p, onTrancher, onRepondre, occupe }: { p: PhotoVue; onTrancher: (c: Camp) => void; onRepondre: () => void; occupe: boolean }) {
  const q = p.question;
  if (!q) return null;
  const reponses = p.commentaires.filter((c): c is CommentaireVue & { choix: Camp } => Boolean(c.choix && !c.reponseA));
  if (!p.moi) {
    if (!q.pourMoi) return null;
    return (
      <div className="dv-question">
        <p className="dv-question-texte">« {q.texte} »</p>
        {q.aRepondu ? null : q.ouverte ? (
          <button type="button" className="pcm-publier" onClick={onRepondre}>
            {V.jeTranche}
          </button>
        ) : (
          <p className="pcm-aide">{V.ferme}</p>
        )}
      </div>
    );
  }
  return (
    <div className="dv-question">
      <p className="dv-question-texte">
        <b>{V.ceQuIlsFeraient}</b> · « {q.texte} »
      </p>
      <div className="dv-colonnes">
        {CAMPS.map((c) => (
          <div key={c} className={p.verdict === c ? "on" : ""}>
            <small>{NOMS_CAMPS[c].choix}</small>
            <span className="dv-tetes">
              {reponses
                .filter((r) => r.choix === c)
                .map((r) =>
                  r.figurine ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={r.id} src={r.figurine} alt={r.prenom} title={r.prenom} />
                  ) : (
                    <span key={r.id} className="dv-ini" title={r.prenom}>{r.prenom.slice(0, 1)}</span>
                  ),
                )}
              {/* 💬 (lot DV2b) ceux qui ont répondu par WhatsApp, sans compte : leur initiale, avec la bulle verte */}
              {(q.whatsapp ?? [])
                .filter((r) => r.camp === c)
                .map((r, i) => (
                  <span key={`wa-${i}`} className="dv-ini dv-wa" title={`${r.prenom} · ${PHRASES_WA.surWhatsApp}`} data-wa-reponse={c}>
                    {r.prenom.slice(0, 1)}
                  </span>
                ))}
            </span>
          </div>
        ))}
      </div>
      {q.attendus.length > 0 && q.ouverte && <p className="pcm-aide">{V.pasEncore(q.attendus)}</p>}
      {q.ouverte && q.partageable && <DemanderSurWhatsApp photo={p.id} question={q.texte} />}
      {!p.verdict && (
        <>
          <p className="pcm-etiquette">{V.aToi}</p>
          <div className="dv-camps">
            {CAMPS.map((c) => (
              <button key={c} type="button" onClick={() => onTrancher(c)} disabled={occupe}>
                {NOMS_CAMPS[c].choix}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** 💬 (lot DV2b) « Demander aussi sur WhatsApp » : le lien sans compte de la question (le même à chaque fois). */
function DemanderSurWhatsApp({ photo, question }: { photo: string; question: string }) {
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  async function envoyer() {
    if (occupe) return;
    setOccupe(true);
    setErreur("");
    // (la fenêtre s'ouvre tout de suite, dans le toucher : sinon le téléphone la bloque)
    const fenetre = window.open("", "_blank");
    const r = await fetch("/api/direct/vous-feriez-quoi", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "lien", photo }) }).catch(() => null);
    const j = ((await r?.json().catch(() => null)) ?? {}) as { id?: string; error?: string };
    setOccupe(false);
    if (!r?.ok || !j.id) {
      fenetre?.close();
      return setErreur(j.error || "Pas de réseau. Réessaie.");
    }
    const lien = lienWhatsApp(PHRASES_WA.message(question), `${window.location.origin}/vous-feriez-quoi/${j.id}`);
    if (fenetre) fenetre.location.href = lien;
    else window.location.assign(lien);
  }
  return (
    <div className="dv-wa-demander">
      <button type="button" className="dv-wa-bouton" onClick={() => void envoyer()} disabled={occupe} data-demander-whatsapp>
        {occupe ? "…" : PHRASES_WA.bouton}
      </button>
      <small className="pcm-aide">{PHRASES_WA.boutonAide}</small>
      {erreur && (
        <p className="pcm-erreur" role="alert">
          {erreur}
        </p>
      )}
    </div>
  );
}

export const CSS_DOUBLE_VERDICT = `
.dv-wa-demander{display:flex;flex-direction:column;gap:4px;margin:8px 0 4px}
.dv-wa-bouton{min-height:44px;border:0;border-radius:14px;background:#25D366;color:#06210f;font:inherit;font-weight:800;cursor:pointer}
.dv-wa-bouton:disabled{opacity:.6}
.dv-wa-bouton:focus-visible{outline:3px solid #fff;outline-offset:2px}
.dv-tetes .dv-wa{background:#25D366;color:#06210f}
.dv-legende{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 8px;font-size:11px;font-weight:700}
.dv-legende span{padding:3px 8px;border-radius:999px;background:rgba(255,255,255,.07)}
.dv-bulle small.dv-etiquette{display:block;margin-top:4px;font-size:10.5px;font-weight:800;opacity:.75}
.dv-sais{color:#1f6b2a}.dv-vois{color:#7a4a12}.dv-pense{color:#5b2f86}.dv-sais-pas{color:#555}.dv-ami{color:#8a2a55}
.dv-camps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:10px}
.dv-camps button{min-height:52px;padding:2px 4px;border-radius:14px;border:2px solid rgba(255,196,140,.14);background:rgba(255,255,255,.04);color:inherit;font:inherit;font-size:12.5px;font-weight:800;line-height:1.2;cursor:pointer}
.dv-camps button.on{border-color:#ff5fa8;background:rgba(255,95,168,.14)}
.dv-suite{margin-top:6px}
.dv-pastille{margin:6px 0 0;font-size:13px;font-weight:800;color:#f5a23a}
.dv-demander{margin-top:8px;background:rgba(255,255,255,.06);color:inherit;border:1px solid rgba(255,196,140,.25)}
.dv-proches{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px;margin-bottom:10px}
.dv-proches button{display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 2px;border-radius:14px;border:2px solid rgba(255,196,140,.14);background:rgba(255,255,255,.04);color:inherit;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer}
.dv-proches button.on{border-color:#ff5fa8;background:rgba(255,95,168,.14)}
.dv-proches button:disabled{opacity:.45}
.dv-proches img,.dv-ini{width:40px;height:40px;border-radius:50%;object-fit:cover;background:#ffc48c;color:#1a0f0a;display:inline-flex;align-items:center;justify-content:center;font-weight:900}
.dv-question{margin:8px 0 0;padding:10px 12px;border-radius:16px;background:rgba(255,95,168,.08);border:1px solid rgba(255,95,168,.3)}
.dv-question-texte{margin:0 0 8px;font-size:13.5px;line-height:1.35}
.dv-colonnes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:6px}
.dv-colonnes>div{display:flex;flex-direction:column;align-items:center;gap:5px;padding:7px 3px;border-radius:12px;background:rgba(255,255,255,.04);border:2px solid transparent}
.dv-colonnes>div.on{border-color:#ff5fa8}
.dv-colonnes small{font-size:11.5px;font-weight:800;text-align:center;line-height:1.2}
.dv-tetes{display:flex;justify-content:center;min-height:30px;padding-left:6px}
.dv-tetes img,.dv-tetes .dv-ini{width:30px;height:30px;margin-left:-6px;border:2px solid #1c1411;font-size:12px}
.pcm-choix-camp{display:inline-block;margin-right:5px;font-weight:800}
`;
