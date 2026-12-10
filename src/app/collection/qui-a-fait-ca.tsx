"use client";

/**
 * 🕵️ « QUI A FAIT ÇA ? » dans l'onglet 🎭 Figurines (lot FJ4, `src/lib/direct/qui-a-fait-ca.ts`) : l'affaire du jour de sa
 * bande de potes, son rôle en un toucher, puis à 21 h l'interrogatoire (les rushes de chacun, Pablito en sous-titre), le
 * vote et le verdict en têtes, sans chiffres. Rien ne s'affiche sans bande de potes à deux au moins.
 */
import { useEffect, useRef, useState } from "react";
import { RushEnBoucle } from "@/app/univers/visage/figurine-vivante";
import { PHRASES_AFFAIRE as P, ROLES_AFFAIRE, roleDe, type AffaireVue, type CleRoleAffaire, type SuspectVu } from "@/lib/direct/qui-a-fait-ca";

const ROUTE = "/api/direct/affaire";
const PLAN_MS = 3500;

async function poster(corps: Record<string, unknown>): Promise<{ affaire?: AffaireVue; error?: string }> {
  const r = await fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) }).catch(() => null);
  return ((await r?.json().catch(() => null)) as { affaire?: AffaireVue; error?: string } | null) ?? { error: "Pas de réseau. Réessaie." };
}

function Tete({ x, className }: { x: Pick<SuspectVu, "image" | "prenom">; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return x.image ? <img className={className} src={x.image} alt="" /> : <span className={`${className} qaf-vide`}>{x.prenom.slice(0, 1)}</span>;
}

/** ▶ L'interrogatoire : le titre, chacun son tour (son rush, sinon sa tête) avec la phrase de Pablito, puis « À vous de voter ». */
function Interrogatoire({ a, joueurs, onFin }: { a: AffaireVue; joueurs: SuspectVu[]; onFin: () => void }) {
  const [i, setI] = useState(0);
  const n = joueurs.length + 2;
  const fin = useRef(onFin);
  useEffect(() => {
    fin.current = onFin;
  }, [onFin]);
  useEffect(() => {
    if (i >= n) return void fin.current();
    const t = window.setTimeout(() => setI((x) => x + 1), i === 0 ? 2500 : PLAN_MS);
    return () => window.clearTimeout(t);
  }, [i, n]);
  const j = i >= 1 && i <= joueurs.length ? joueurs[i - 1] : null;
  const r = j?.role ? roleDe(j.role) : null;
  return (
    <div className="qaf-film" data-interrogatoire onClick={() => setI((x) => x + 1)} role="button" tabIndex={0}>
      {i === 0 && (
        <div className="qaf-carton">
          <i>{a.affaire.e}</i>
          <b>{a.affaire.titre}</b>
        </div>
      )}
      {j && (
        <div className="qaf-plan" key={j.q} data-plan={j.moi ? "moi" : j.prenom}>
          {j.rush ? <RushEnBoucle r={j.rush} /> : <Tete x={j} className="qaf-plan-tete" />}
          <span className="qaf-role">
            {r?.e} {j.prenom}
          </span>
        </div>
      )}
      {i > joueurs.length && (
        <div className="qaf-carton">
          <i>🕵️</i>
          <b>{P.fin}</b>
        </div>
      )}
      <p className="qaf-pablito">
        <small>🎙 Pablito</small>
        {i === 0 ? P.ouvre(a.affaire.titre) : j && r ? r.voix(j.prenom) : P.fin}
      </p>
    </div>
  );
}

export function QuiAFaitCa({ visible }: { visible: boolean }) {
  const [a, setA] = useState<AffaireVue | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const [changer, setChanger] = useState(false);
  const [film, setFilm] = useState(false);
  const [vu, setVu] = useState(false);
  useEffect(() => {
    if (!visible) return;
    let vivant = true;
    fetch(ROUTE, { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { affaire?: AffaireVue | null }) => vivant && setA(j.affaire ?? null))
      .catch(() => undefined);
    return () => {
      vivant = false;
    };
  }, [visible]);
  if (!a) return null;
  async function envoyer(corps: Record<string, unknown>) {
    if (envoi) return;
    setEnvoi(true);
    setErreur("");
    const j = await poster(corps);
    setEnvoi(false);
    if (!j.affaire) return setErreur(j.error || "Ce n’est pas parti. Réessaie.");
    setA(j.affaire);
    setChanger(false);
  }
  const moi = a.suspects.find((x) => x.moi);
  const joueurs = a.suspects.filter((x) => x.role);
  const tetes = new Map(a.suspects.map((x) => [x.q, x]));
  return (
    <section className="qaf" data-qui-a-fait-ca>
      <header>
        <b>{P.titre}</b>
        <small>{P.sous}</small>
      </header>
      <p className="qaf-affaire">
        <i>{a.affaire.e}</i> {a.affaire.titre}
      </p>
      {!a.soir && (
        <>
          {a.monRole && !changer ? (
            <p className="qaf-ok" data-mon-role={a.monRole}>
              {moi?.rush && <RushEnBoucle r={moi.rush} className="qaf-mini" />}
              {P.monRole(`${roleDe(a.monRole)?.e} ${roleDe(a.monRole)?.nom}`)}
              <button type="button" className="qaf-lien" onClick={() => setChanger(true)}>
                {P.changer}
              </button>
            </p>
          ) : (
            <div className="qaf-roles">
              <p>{P.choisis}</p>
              <div>
                {ROLES_AFFAIRE.map((r) => (
                  <button key={r.cle} type="button" disabled={envoi} onClick={() => void envoyer({ action: "role", role: r.cle satisfies CleRoleAffaire })} data-role={r.cle}>
                    <i>{r.e}</i>
                    {r.nom}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="qaf-table">
            {a.suspects.map((x) => (
              <span key={x.q} className={x.pret ? "pret" : ""} title={x.pret ? x.prenom : `${x.prenom} · ${P.pasEncore}`} data-suspect={x.moi ? "moi" : x.prenom}>
                <Tete x={x} className="qaf-tete" />
                {x.pret && <i>✓</i>}
              </span>
            ))}
          </div>
          <p className="qaf-attente">{P.attente}</p>
        </>
      )}
      {a.soir && joueurs.length < 2 && <p className="qaf-attente">{joueurs.length ? P.seul : P.personne}</p>}
      {a.soir && joueurs.length >= 2 && (
        <>
          {film ? (
            <Interrogatoire
              a={a}
              joueurs={joueurs}
              onFin={() => {
                setFilm(false);
                setVu(true);
              }}
            />
          ) : (
            <button type="button" className="qaf-voir" onClick={() => setFilm(true)} data-voir-interrogatoire>
              {vu || a.monVote ? P.revoir : P.voir}
            </button>
          )}
          {(vu || a.monVote || a.coupables) && (
            <div className="qaf-vote" data-vote>
              {a.coupables && (
                <p className="qaf-verdict" data-verdict>
                  🕵️ {P.verdict(a.coupables.map((q) => tetes.get(q)?.prenom ?? ""))}
                </p>
              )}
              <p>{P.voter}</p>
              <div>
                {joueurs.map((x) => (
                  <button key={x.q} type="button" disabled={envoi || Boolean(x.moi)} className={`${a.monVote === x.q ? "choisi" : ""}${a.coupables?.includes(x.q) ? " coupable" : ""}`} onClick={() => void envoyer({ action: "voter", pour: x.q })} data-voter={x.moi ? "moi" : x.prenom}>
                    <Tete x={x} className="qaf-tete" />
                    <small>
                      {roleDe(x.role ?? "")?.e} {x.prenom}
                    </small>
                    {/* (le verdict en têtes : ceux qui l'accusent, sans aucun chiffre) */}
                    <span className="qaf-accuse">
                      {(x.accuse ?? []).map((q) => {
                        const t = tetes.get(q);
                        return t ? <Tete key={q} x={t} className="qaf-micro" /> : null;
                      })}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
      {erreur && <p className="qaf-erreur">{erreur}</p>}
    </section>
  );
}

export const STYLES_QUI_A_FAIT_CA = `
.qaf{margin:14px 0;padding:14px;border-radius:20px;background:linear-gradient(160deg,#2a1530,#170a19);color:#FFF4E6}
.qaf header{display:flex;flex-direction:column;gap:2px;margin-bottom:8px}
.qaf header b{font-size:17px}
.qaf header small{font-size:12px;opacity:.7;font-weight:600}
.qaf-affaire{margin:0 0 10px;padding:12px;border-radius:14px;background:rgba(255,181,71,.12);color:#FFB547;font-weight:800;font-size:15px}
.qaf-affaire i{font-style:normal;font-size:22px;margin-right:4px}
.qaf-roles p,.qaf-vote p{margin:0 0 7px;color:#FFB547;font-weight:800;font-size:14px}
.qaf-roles div{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}
.qaf-roles button,.qaf-vote button{display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 2px;border:0;border-radius:14px;background:rgba(255,255,255,.08);color:#FFF4E6;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer}
.qaf-roles button i{font-style:normal;font-size:26px;line-height:1.1}
.qaf-ok{display:flex;align-items:center;gap:8px;margin:0;font-weight:800}
.qaf-mini{width:44px;height:44px;border-radius:50%;object-fit:cover;object-position:50% 30%;background:#000}
.qaf-lien{border:0;background:none;color:#FF2E9A;font:inherit;font-weight:800;cursor:pointer;padding:0}
.qaf-table{display:flex;gap:8px;margin:12px 0 6px}
.qaf-table span{position:relative;opacity:.45}
.qaf-table span.pret{opacity:1}
.qaf-table span i{position:absolute;right:-3px;bottom:-3px;font-style:normal;font-size:11px;background:#2ecc71;color:#fff;border-radius:50%;width:17px;height:17px;display:grid;place-items:center}
.qaf-tete{width:46px;height:46px;border-radius:50%;object-fit:cover;object-position:50% 20%;background:#3a2240;display:grid;place-items:center;font-weight:800}
.qaf-micro{width:20px;height:20px;border-radius:50%;object-fit:cover;object-position:50% 20%;background:#3a2240;margin-left:-5px;border:1.5px solid #170a19;font-size:9px;display:inline-grid;place-items:center}
.qaf-vide{color:#FFF4E6}
.qaf-attente{margin:4px 0 0;font-size:13px;opacity:.75;font-weight:600}
.qaf-voir{width:100%;padding:12px;border:0;border-radius:14px;background:#FF2E9A;color:#fff;font:inherit;font-weight:800;font-size:15px;cursor:pointer}
.qaf-film{position:relative;height:420px;border-radius:16px;overflow:hidden;background:#000;cursor:pointer}
.qaf-carton{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:20px;text-align:center;animation:qaf-in .5s ease both}
.qaf-carton i{font-style:normal;font-size:64px}
.qaf-carton b{font-size:22px;line-height:1.25}
.qaf-plan{position:absolute;inset:0;animation:qaf-in .4s ease both}
.qaf-plan video,.qaf-plan-tete{width:100%;height:100%;object-fit:cover;object-position:50% 30%}
.qaf-role{position:absolute;left:12px;top:12px;padding:5px 10px;border-radius:999px;background:rgba(0,0,0,.55);font-weight:800;font-size:14px}
.qaf-pablito{position:absolute;left:10px;right:10px;bottom:12px;margin:0;padding:8px 12px;border-radius:12px;background:rgba(0,0,0,.66);font-weight:800;font-size:15px;text-align:center}
.qaf-pablito small{display:block;font-size:11px;color:#FFB547;opacity:.9}
.qaf-vote{margin-top:12px}
.qaf-vote div{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:7px}
.qaf-vote button.choisi{outline:2px solid #FF2E9A}
.qaf-vote button.coupable{background:rgba(255,46,154,.22)}
.qaf-vote button:disabled{cursor:default}
.qaf-accuse{display:flex;padding-left:5px;min-height:20px}
.qaf-verdict{color:#fff!important;font-size:16px!important}
.qaf-erreur{color:#ff8a8a;font-weight:700;margin:8px 0 0}
@keyframes qaf-in{from{opacity:0;transform:scale(1.04)}to{opacity:1;transform:none}}
`;
