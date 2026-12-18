"use client";
/**
 * 💬 La page sans compte de « Vous feriez quoi ? » (lot DV2b, `page.tsx`) : la photo, ce qu'en disent son ange et son
 * démon (bulles BD, jamais une voix), sa question, puis les trois camps. Un prénom (facultatif) et un toucher suffisent ;
 * juste après, « 📸 Crée ton Mini-moi ». Jamais de score : son camp, et ce que l'auteur a tranché quand il l'a fait.
 */
import Link from "next/link";
import { useState } from "react";
import { CAMPS, NOMS_CAMPS, PHRASES_WA as P, PRENOM_WA_MAX, type Camp, type QuestionWaVue } from "@/lib/direct/double-verdict";

export function Repondre({ depart }: { depart: QuestionWaVue | null }) {
  const [q, setQ] = useState(depart);
  const [prenom, setPrenom] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");

  async function repondre(camp: Camp) {
    if (!q || envoi) return;
    setEnvoi(true);
    setErreur("");
    try {
      const r = await fetch("/api/direct/vous-feriez-quoi", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "repondre", id: q.id, camp, prenom }) });
      const j = (await r.json().catch(() => ({}))) as { question?: QuestionWaVue; error?: string };
      if (!j.question) return setErreur(j.error || "Ta réponse n'est pas partie. Réessaie.");
      setQ(j.question);
    } catch {
      setErreur("Pas de réseau. Réessaie.");
    } finally {
      setEnvoi(false);
    }
  }

  if (!q)
    return (
      <main className="vfq vfq-fin">
        <p>{P.introuvable}</p>
        <Link className="vfq-cta" href="/collection">
          ClikMe
        </Link>
        <style>{STYLES}</style>
      </main>
    );

  const fini = Boolean(q.monCamp) || !q.ouverte;
  return (
    <main className="vfq" data-vous-feriez-quoi={q.id}>
      <Link href="/" className="vfq-logo">
        Clik<b>Me</b>
      </Link>
      <h1>{P.titre(q.prenom)}</h1>
      <div className="vfq-photo">
        {q.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={q.photo} alt={P.titre(q.prenom)} />
        ) : null}
        {q.ange && (
          <p className="vfq-bulle ange" data-ange>
            <i aria-hidden="true">😇</i> {q.ange}
          </p>
        )}
        {q.demon && (
          <p className="vfq-bulle demon" data-demon>
            {q.demon} <i aria-hidden="true">😈</i>
          </p>
        )}
      </div>
      <p className="vfq-question" data-question>
        « {q.question} »
      </p>
      {q.verdict && (
        <p className="vfq-verdict" data-verdict={q.verdict}>
          {P.aTranche(q.prenom, q.verdict)}
        </p>
      )}
      {fini ? (
        <>
          {q.monCamp ? (
            <p className="vfq-merci" data-mon-camp={q.monCamp}>
              {P.merci(q.monCamp)}
            </p>
          ) : (
            !q.verdict && <p className="vfq-merci">{P.ferme}</p>
          )}
          <section className="vfq-envie">
            <b>{P.envie}</b>
            <Link className="vfq-cta" href="/collection" data-creer>
              {P.creer}
            </Link>
            <small>{P.creerAide}</small>
          </section>
        </>
      ) : (
        <>
          <input value={prenom} onChange={(e) => setPrenom(e.target.value)} maxLength={PRENOM_WA_MAX} placeholder={P.tonPrenom} aria-label={P.tonPrenom} className="vfq-prenom" />
          <div className="vfq-camps">
            {CAMPS.map((c) => (
              <button key={c} type="button" className={c} disabled={envoi} onClick={() => void repondre(c)} data-camp={c}>
                {NOMS_CAMPS[c].choix}
              </button>
            ))}
          </div>
          <p className="vfq-aide">{P.prenomAide(q.prenom)}</p>
        </>
      )}
      {erreur && (
        <p className="vfq-erreur" role="alert">
          {erreur}
        </p>
      )}
      <style>{STYLES}</style>
    </main>
  );
}

const STYLES = `
body{margin:0;background:#140a11}
.vfq{min-height:100dvh;max-width:460px;margin:0 auto;box-sizing:border-box;padding:12px 14px calc(30px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:12px;color:#fff;font:15px/1.4 var(--font-poppins,Poppins),system-ui,sans-serif}
.vfq-fin{align-items:center;justify-content:center;text-align:center}
.vfq-logo{color:#ff2e8f;font-weight:800;font-size:18px;text-decoration:none}
.vfq-logo b{color:#fff}
.vfq h1{margin:0;font-size:21px;font-weight:800;text-align:center;text-wrap:balance}
.vfq-photo{position:relative;border-radius:22px;overflow:hidden;background:#000;min-height:200px}
.vfq-photo>img{display:block;width:100%;aspect-ratio:4/5;object-fit:cover}
.vfq-bulle{position:absolute;left:10px;right:10px;margin:0;padding:9px 13px;border:3px solid #1a0f0a;border-radius:18px;font-family:Bangers,Poppins,system-ui,sans-serif;font-size:18px;line-height:1.15;letter-spacing:.3px;color:#1a0f0a;animation:vfq-entre .45s ease-out both}
.vfq-bulle i{font-style:normal}
.vfq-bulle.ange{top:10px;right:22%;background:#fff6d8;border-radius:18px 18px 18px 4px;animation-delay:.4s}
.vfq-bulle.demon{bottom:12px;left:22%;background:#ffd9de;border-radius:18px 18px 4px 18px;text-align:right;animation-delay:1.6s}
@keyframes vfq-entre{from{opacity:0;transform:scale(.9)}to{opacity:1;transform:none}}
.vfq-question{margin:0;font-size:18px;font-weight:800;text-align:center;text-wrap:balance}
.vfq-verdict,.vfq-merci{margin:0;font-size:17px;font-weight:800;text-align:center}
.vfq-prenom{width:100%;box-sizing:border-box;border-radius:99px;border:1.5px solid #3a2832;background:#1f141b;color:#fff;padding:12px 16px;font-size:16px}
.vfq-camps{display:flex;flex-direction:column;gap:8px}
.vfq-camps button{min-height:52px;border:0;border-radius:99px;font:inherit;font-size:17px;font-weight:800;cursor:pointer}
.vfq-camps .ange{background:#ffe9a8;color:#3a2a00}
.vfq-camps .demon{background:#e0384c;color:#fff}
.vfq-camps .deux{background:#7a4dff;color:#fff}
.vfq-camps button:disabled{opacity:.6}
.vfq-camps button:focus-visible,.vfq-cta:focus-visible{outline:3px solid #fff;outline-offset:2px}
.vfq-aide{margin:0;text-align:center;font-size:12.5px;color:#a993a0}
.vfq-envie{display:flex;flex-direction:column;gap:10px;align-items:center;padding:14px;border-radius:18px;background:#24162c;text-align:center}
.vfq-envie small{color:#a993a0}
.vfq-cta{display:flex;align-items:center;justify-content:center;width:100%;min-height:52px;border-radius:99px;background:#ff2e8f;color:#fff;font-weight:800;text-decoration:none}
.vfq-erreur{margin:0;color:#ffb0c8;text-align:center}
@media (prefers-reduced-motion:reduce){.vfq *{animation:none!important}}
`;
