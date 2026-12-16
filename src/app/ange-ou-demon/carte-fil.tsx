"use client";
/**
 * 🎭 TEAM ANGE OU TEAM DÉMON DANS LE FIL FIGURINES (lot V2 ; maquette https://claude.ai/artifact/1W8AeNEcy4QWFdbxHJrU2y,
 * écrans 1 à 3). Les questions de ses amis : la photo où l'ange et le démon répondent, le score, deux boutons ; on choisit
 * son camp, puis la réaction de sa figurine (ses rushes de réaction déjà tournés) ; sa figurine rejoint l'équipe.
 */
import { useEffect, useRef, useState } from "react";
import { RushEnBoucle } from "@/app/univers/visage/figurine-vivante";
import { PHRASES_VERDICT, PHRASES_VOTE, type Camp, type Equipier, type QuestionDuFil } from "@/lib/direct/ange-demon-question";
import { REACTIONS_RUSH, type CleReactionRush } from "@/lib/direct/scene-du-jour";
import { ScenePhoto } from "./scene-photo";
import { Verdict } from "./verdict";

const EQUIPIERS_MONTRES = 6;

export function QuestionsDuFil({ visible, mesRushes }: { visible: boolean; mesRushes: CleReactionRush[] }) {
  const [questions, setQuestions] = useState<QuestionDuFil[] | null>(null);
  const lu = useRef(0);
  useEffect(() => {
    if (!visible || Date.now() - lu.current < 60_000) return;
    lu.current = Date.now();
    let fini = false;
    void fetch("/api/direct/ange-demon-question?fil=1", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { questions?: QuestionDuFil[] }) => !fini && setQuestions(j.questions ?? []))
      .catch(() => undefined);
    return () => {
      fini = true;
    };
  }, [visible]);
  if (!questions?.length) return null;
  return (
    <>
      {questions.map((q) => (
        <CarteQuestion key={q.id} depart={q} mesRushes={mesRushes} onChange={(x) => setQuestions((l) => (l ?? []).map((y) => (y.id === x.id ? x : y)))} />
      ))}
    </>
  );
}

function CarteQuestion({ depart, mesRushes, onChange }: { depart: QuestionDuFil; mesRushes: CleReactionRush[]; onChange: (q: QuestionDuFil) => void }) {
  const q = depart;
  const carte = useRef<HTMLDivElement | null>(null);
  const toile = useRef<HTMLCanvasElement | null>(null);
  const [actif, setActif] = useState(false);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [debut, setDebut] = useState<number | null>(null);
  const [camp, setCamp] = useState<Camp | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");

  // (elle ne joue qu'à l'écran ; la première fois qu'on la voit, ils parlent)
  useEffect(() => {
    const el = carte.current;
    if (!el) return;
    const o = new IntersectionObserver(([e]) => setActif(e.isIntersecting), { threshold: 0.35 });
    o.observe(el);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    if (!actif || image) return;
    const i = new Image();
    i.onload = () => {
      setImage(i);
      setDebut(performance.now() + 500);
    };
    i.src = q.photo;
  }, [actif, image, q.photo]);

  async function voter(c: Camp, rush: CleReactionRush | "") {
    if (envoi) return;
    setEnvoi(true);
    setErreur("");
    try {
      const r = await fetch("/api/direct/ange-demon-question", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "voter-figurine", id: q.id, camp: c, rush }) });
      const j = (await r.json().catch(() => ({}))) as { question?: QuestionDuFil; error?: string };
      if (!j.question) return setErreur(j.error || "Le vote n'est pas passé. Réessaie.");
      setCamp(null);
      onChange({ ...j.question, photo: q.photo, repliques: q.repliques });
    } catch {
      setErreur("Pas de réseau. Réessaie.");
    } finally {
      setEnvoi(false);
    }
  }

  const choisir = (c: Camp) => (mesRushes.length ? setCamp(c) : void voter(c, ""));
  const total = q.score.ange + q.score.demon;
  const partAnge = total ? Math.round((q.score.ange / total) * 100) : 50;
  const peutVoter = !q.mienne && !q.monVote && !q.ferme;

  return (
    <div ref={carte} className="add-carte" data-question-ange-demon={q.id}>
      <div className="add-auteur">
        <b>{q.mienne ? "Toi" : q.prenom}</b> <span>· {q.gagnant ? PHRASES_VERDICT.titre(q.gagnant) : PHRASES_VOTE.titreFil}</span>
      </div>
      <ScenePhoto toile={toile} image={image} qui={q.qui} question={q.question} repliques={q.repliques} debut={debut} actif={actif} style={{ borderRadius: 16 }} />
      <div className="add-score">
        <span className="add-a" style={{ width: `${Math.max(18, Math.min(82, partAnge))}%` }}>😇 {q.score.ange}</span>
        <span className="add-d">{q.score.demon} 😈</span>
      </div>
      {peutVoter ? (
        <div className="add-votes">
          <button type="button" className="add-ba" disabled={envoi} onClick={() => choisir("ange")}>
            😇 Team ange
          </button>
          <button type="button" className="add-bd" disabled={envoi} onClick={() => choisir("demon")}>
            😈 Team démon
          </button>
        </div>
      ) : q.gagnant ? (
        <Verdict q={q} petit />
      ) : (
        <p className="add-etat">{q.ferme ? PHRASES_VOTE.ferme : q.mienne ? PHRASES_VOTE.taQuestion : q.monVote === "ange" ? "✓ Tu es avec l'ange" : "✓ Tu es avec le démon"}</p>
      )}
      {camp ? (
        <div className="add-tiroir" role="group" aria-label={PHRASES_VOTE.reactionQuestion(camp)}>
          <b>{PHRASES_VOTE.reactionQuestion(camp)}</b>
          <div className="add-reacs">
            {REACTIONS_RUSH.filter((x) => mesRushes.includes(x.cle)).map((x) => (
              <button key={x.cle} type="button" disabled={envoi} onClick={() => void voter(camp, x.cle)} data-vote-rush={x.cle}>
                <i aria-hidden="true">{x.e}</i>
                {x.nom}
              </button>
            ))}
          </div>
          <div className="add-votes">
            <button type="button" className="add-sans" disabled={envoi} onClick={() => void voter(camp, "")}>
              {PHRASES_VOTE.jeVote}
            </button>
            <button type="button" className="add-sans" onClick={() => setCamp(null)}>
              Annuler
            </button>
          </div>
        </div>
      ) : null}
      {erreur ? <p className="add-erreur">{erreur}</p> : null}
      {total > 0 && (
        <div className="add-equipes">
          <Equipe titre={PHRASES_VOTE.avecAnge} l={q.equipes.ange} actif={actif} />
          <Equipe titre={PHRASES_VOTE.avecDemon} l={q.equipes.demon} actif={actif} />
        </div>
      )}
      <style>{STYLES}</style>
    </div>
  );
}

function Equipe({ titre, l, actif }: { titre: string; l: Equipier[]; actif: boolean }) {
  const montres = l.slice(-EQUIPIERS_MONTRES).reverse();
  return (
    <div className="add-equipe">
      <h4>{titre}</h4>
      <div className="add-tetes">
        {montres.map((e, i) =>
          e.rush && actif ? (
            <span key={i} className={e.moi ? "add-tete moi" : "add-tete"} title={e.prenom}>
              <RushEnBoucle r={e.rush} fond="transparent" style={{ width: "100%", height: "100%" }} />
            </span>
          ) : e.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} className={e.moi ? "add-tete moi" : "add-tete"} src={e.image} alt={e.prenom} title={e.prenom} />
          ) : (
            <span key={i} className="add-initiale" title={e.prenom}>
              {e.prenom.slice(0, 1).toUpperCase()}
            </span>
          ),
        )}
        {l.length > EQUIPIERS_MONTRES && <span className="add-plus">+{l.length - EQUIPIERS_MONTRES}</span>}
      </div>
    </div>
  );
}

const STYLES = `
.add-carte{background:#1d1222;border-radius:20px;padding:10px;margin:12px 0;color:#fff}
.add-auteur{font-size:14px;margin:0 2px 8px}.add-auteur span{color:#bba9c4}
.add-score{display:flex;height:32px;border-radius:99px;overflow:hidden;font-weight:800;font-size:14px;margin-top:10px}
.add-a{background:linear-gradient(90deg,#f6d77d,#e8b84a);color:#3a2a00;display:flex;align-items:center;padding-left:10px}
.add-d{flex:1;background:linear-gradient(90deg,#a3182a,#e0384c);display:flex;align-items:center;justify-content:flex-end;padding-right:10px}
.add-votes{display:flex;gap:8px;margin-top:10px}
.add-votes button{flex:1;border-radius:99px;padding:11px 8px;font:700 14.5px system-ui;color:#fff;min-height:46px;cursor:pointer}
.add-ba{background:#3a3010;border:2px solid #e8b84a}.add-bd{background:#3a1018;border:2px solid #c0283a}
.add-sans{background:#2a1d30;border:0}
.add-etat{text-align:center;color:#d8c2cd;margin:10px 0 0;font-size:14px}
.add-tiroir{margin-top:10px;background:#24162c;border-radius:16px;padding:10px}
.add-tiroir b{display:block;font-size:14px;margin-bottom:8px}
.add-reacs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.add-reacs button{background:#140b17;border:1.5px solid #3a2832;border-radius:12px;color:#fff;padding:8px 4px;font:600 12.5px system-ui;cursor:pointer}
.add-reacs i{display:block;font-style:normal;font-size:22px}
.add-erreur{color:#ffb0c8;text-align:center;font-size:13.5px}
.add-equipes{display:flex;gap:6px;margin-top:10px}
.add-equipe{flex:1;background:#140b17;border-radius:14px;padding:6px;min-height:80px}
.add-equipe h4{margin:0 0 4px;font-size:11.5px;color:#bba9c4;font-weight:600}
.add-tetes{display:flex;flex-wrap:wrap;gap:3px;align-items:flex-end}
.add-tete{height:58px;width:33px;object-fit:contain;display:inline-block}
span.add-tete{height:84px;width:47px}
.add-tete.moi{filter:drop-shadow(0 0 6px #ff2f92)}
.add-initiale{width:30px;height:30px;border-radius:50%;background:#3a2640;display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:13px}
.add-plus{font-size:12px;color:#bba9c4;align-self:center}
`;
