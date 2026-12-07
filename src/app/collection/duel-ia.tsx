"use client";

/**
 * ⚔️ LE DUEL D'ENTRAÎNEMENT CONTRE UN POTE IA (lot P4 ; `docs/univers/potes-ia.md`, section 6.3 ; maquette validée le
 * 6 décembre 2026, https://claude.ai/artifact/Fxkce3XE7K3QzPjDPt2MhX, le temps 3).
 *
 * Le bandeau bleu « 🎓 Contre un pote IA : pour apprendre » tout le long. Contre qui, mon camp ; le pote IA joue son seul
 * tour (sa pancarte, sa preuve de 3 s prise dans la fiche) ; à moi, l'une des trois armes (🎙 ma voix, qui reste sur le
 * téléphone ; 🪧 une pancarte ; ⏪ une preuve) ; les trois autres potes IA traversent (le verdict en têtes, sans
 * chiffre) ; le pote perd avec le sourire ; « ⚔️ Défier quelqu'un pour de vrai ». Rien n'est publié.
 */
import { useEffect, useRef, useState } from "react";
import {
  ARMES_ENTRAINEMENT,
  PHRASES_DUEL_IA as PDU,
  PHRASES_POTES_IA,
  DUEL_ENTRAINEMENT,
  campsDuDuel as campsDuDuelClient,
  conseilArmes,
  instant,
  nomPoteIA,
  potePourCle,
  type ArmeEntrainement,
  type ClePoteIA,
  type VueBandeIA,
} from "@/lib/direct/potes-ia";

const tete = (k: ClePoteIA) => `/collection/potes-ia/${k}.webp`;
const maintenant = () => Date.now();
const youtube = (id: string, t: number) => `https://www.youtube.com/watch?v=${id}&t=${Math.max(0, Math.floor(t))}s`;

type Reponse = { bande?: VueBandeIA; error?: string };
async function envoyer(corps: Record<string, unknown>): Promise<Reponse> {
  const r = await fetch("/api/direct/potes-ia", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) }).catch(() => null);
  if (!r) return { error: "Pas de réseau." };
  return (await r.json().catch(() => ({ error: "Pas de réponse." }))) as Reponse;
}

function Tete({ k, src, taille = 34, delai }: { k: string; src: string | null; taille?: number; delai?: number }) {
  return (
    <span key={k} className="dia-av dia-arrive" style={{ width: taille, height: taille, animationDelay: delai ? `${delai}s` : undefined }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" />
      ) : null}
    </span>
  );
}

export function DuelIA({ b, poteDepart, onBande, onFermer }: { b: VueBandeIA; poteDepart: ClePoteIA | null; onBande: (b: VueBandeIA) => void; onFermer: () => void }) {
  // (le duel de cette visite : celui lancé ici ; sinon on prépare)
  const [duelId, setDuelId] = useState<string | null>(null);
  const [pote, setPote] = useState<ClePoteIA | null>(poteDepart && b.potes.includes(poteDepart) ? poteDepart : null);
  const [occupe, setOccupe] = useState(false);
  const [dit, setDit] = useState("");
  const [arme, setArme] = useState<ArmeEntrainement | null>(null);
  const [pancarte, setPancarte] = useState("");
  const [preuve, setPreuve] = useState<number | null>(null);
  const [voix, setVoix] = useState<{ url: string; duree: number } | null>(null);
  const [enregistre, setEnregistre] = useState(false);
  const rec = useRef<{ r: MediaRecorder; debut: number; morceaux: Blob[]; flux: MediaStream } | null>(null);

  useEffect(
    () => () => {
      rec.current?.flux.getTracks().forEach((t) => t.stop());
    },
    [],
  );
  useEffect(
    () => () => {
      if (voix) URL.revokeObjectURL(voix.url);
    },
    [voix],
  );

  const duel = b.duel && b.duel.id === duelId ? b.duel : null;
  const lui = duel ? potePourCle(duel.pote) : pote ? potePourCle(pote) : null;

  async function lancer(camp: 1 | 2) {
    if (!pote || occupe) return;
    setOccupe(true);
    setDit("");
    const j = await envoyer({ action: "duel", pote, camp, ...(b.video ? { video: b.video.id } : {}) });
    setOccupe(false);
    if (j.bande) onBande(j.bande);
    if (j.bande?.duel) setDuelId(j.bande.duel.id);
    if (j.error) setDit(j.error);
  }
  async function jouer() {
    if (!duel || !arme || occupe) return;
    setOccupe(true);
    setDit("");
    const j = await envoyer({
      action: "jouer",
      id: duel.id,
      arme,
      ...(arme === "pancarte" ? { texte: pancarte } : arme === "preuve" ? { t: preuve } : { duree: voix?.duree ?? 0 }),
    });
    setOccupe(false);
    if (j.bande) onBande(j.bande);
    if (j.error) setDit(j.error);
  }
  async function parler() {
    if (enregistre && rec.current) {
      rec.current.r.stop();
      return;
    }
    const flux = await navigator.mediaDevices?.getUserMedia({ audio: true }).catch(() => null);
    if (!flux) return setDit("Le micro n’est pas accessible : autorise-le dans ton téléphone, ou choisis une autre arme.");
    const r = new MediaRecorder(flux);
    const ici = { r, debut: maintenant(), morceaux: [] as Blob[], flux };
    rec.current = ici;
    r.ondataavailable = (e) => ici.morceaux.push(e.data);
    r.onstop = () => {
      flux.getTracks().forEach((t) => t.stop());
      const duree = Math.min(DUEL_ENTRAINEMENT.voixMax, (maintenant() - ici.debut) / 1000);
      setVoix({ url: URL.createObjectURL(new Blob(ici.morceaux, { type: r.mimeType })), duree });
      setEnregistre(false);
      rec.current = null;
    };
    r.start();
    setEnregistre(true);
    setVoix(null);
    window.setTimeout(() => {
      if (rec.current === ici && r.state === "recording") r.stop();
    }, DUEL_ENTRAINEMENT.voixMax * 1000);
  }
  function rejouer() {
    setDuelId(null);
    setArme(null);
    setPancarte("");
    setPreuve(null);
    setVoix(null);
    setDit("");
  }

  const pret = arme === "pancarte" ? pancarte.trim().length > 0 : arme === "preuve" ? preuve != null : arme === "voix" ? (voix?.duree ?? 0) >= DUEL_ENTRAINEMENT.voixMin : false;
  const conseil = conseilArmes(b.armes);
  const moiImg = b.figurine;

  return (
    <div className="dia" role="dialog" aria-label={PDU.titre} data-duel-ia>
      <header className="bia-tete">
        <button type="button" className="bia-retour" aria-label="Fermer" onClick={onFermer}>
          ‹
        </button>
        <span className="bia-tete-txt">
          <b>{PDU.titre}</b>
        </span>
      </header>
      <div className="dia-bandeau">{PDU.bandeau}</div>

      <div className="dia-corps">
        {/* ─── 1. contre qui, et mon camp ─── */}
        {!duel ? (
          <div className="dia-prep">
            {!b.video?.fiche ? <div className="dia-sys">{PDU.sansFiche}</div> : null}
            <div className="dia-sous">{PDU.contreQui}</div>
            <div className="dia-qui">
              {b.potes.map((k) => {
                const p = potePourCle(k)!;
                return (
                  <button key={k} type="button" className={`dia-choix-pote${pote === k ? " dia-choisi" : ""}`} style={{ ["--c" as string]: p.couleur }} onClick={() => setPote(k)} aria-label={nomPoteIA(p)}>
                    <span className="dia-av" style={{ width: 52, height: 52 }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={tete(k)} alt="" />
                    </span>
                    <b>{p.prenom}</b>
                    <span className="dia-role">{p.role}</span>
                  </button>
                );
              })}
            </div>
            {pote && b.video?.fiche ? (
              <>
                <div className="dia-sous">
                  {PDU.tonCamp} <span className="dia-q">{b.video ? `📺 ${b.video.titre}` : ""}</span>
                </div>
                <CampsPrep theme={b.video.theme} occupe={occupe} onChoix={(c) => void lancer(c)} />
              </>
            ) : null}
            {b.duelsRestants <= 0 ? <div className="dia-sys">{PDU.limite}</div> : null}
          </div>
        ) : null}

        {/* ─── 2. le duel ─── */}
        {duel && lui ? (
          <>
            <div className="dia-vs">
              <div className="dia-joueur">
                <span className="dia-av" style={{ width: 62, height: 62, boxShadow: "0 0 0 3px #ff2e9a" }}>
                  {moiImg ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={moiImg} alt="Toi" style={{ objectPosition: "50% 18%" }} />
                  ) : null}
                </span>
                <b>Toi</b>
                <span className="dia-camp dia-camp-moi">
                  {duel.camps[duel.moi - 1].e} {duel.camps[duel.moi - 1].texte}
                </span>
              </div>
              <span className="dia-x">VS</span>
              <div className="dia-joueur">
                <span className="dia-av" style={{ width: 62, height: 62, boxShadow: `0 0 0 3px ${lui.couleur}` }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={tete(lui.k)} alt={`${lui.prenom}, pote IA`} />
                </span>
                <b>
                  {lui.prenom} <span className="bia-ia">{PHRASES_POTES_IA.badge}</span>
                </b>
                <span className="dia-camp">
                  {duel.camps[duel.moi === 1 ? 1 : 0].e} {duel.camps[duel.moi === 1 ? 1 : 0].texte}
                </span>
              </div>
            </div>
            <div className="dia-question">
              {duel.question}
              <span>📺 {duel.titre}</span>
            </div>

            <div className="dia-tour">
              <div className="dia-tour-qui">
                <span className="dia-av" style={{ width: 24, height: 24 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={tete(lui.k)} alt="" />
                </span>
                {PDU.sonTour(lui.prenom)}
              </div>
              <span className="dia-pancarte">{duel.tourPote.pancarte}</span>
              {duel.tourPote.preuve != null ? (
                <div className="dia-preuve">
                  {PDU.saPreuve}{" "}
                  <a href={youtube(duel.video, duel.tourPote.preuve)} target="_blank" rel="noreferrer" className="dia-instant">
                    ▶ {instant(duel.tourPote.preuve)}
                  </a>{" "}
                  {duel.tourPote.phrase}
                </div>
              ) : duel.tourPote.phrase ? (
                <div className="dia-preuve">{duel.tourPote.phrase}</div>
              ) : null}
            </div>

            {!duel.monTour ? (
              <div className="dia-tour">
                <div className="dia-tour-qui">{PDU.aToi}</div>
                <div className="dia-armes">
                  {ARMES_ENTRAINEMENT.map((a) => (
                    <button key={a.cle} type="button" className={arme === a.cle ? "dia-choisi" : ""} onClick={() => setArme(a.cle)}>
                      <em>{a.e}</em>
                      {a.nom}
                    </button>
                  ))}
                </div>
                {arme ? <div className="dia-aide">{ARMES_ENTRAINEMENT.find((a) => a.cle === arme)?.aide}</div> : null}
                {arme === "pancarte" ? (
                  <input className="dia-saisie" value={pancarte} maxLength={DUEL_ENTRAINEMENT.pancarte} placeholder={PDU.pancarte} onChange={(e) => setPancarte(e.target.value.toUpperCase())} aria-label={PDU.pancarte} />
                ) : null}
                {arme === "preuve" ? (
                  <div className="dia-moments" role="radiogroup" aria-label={PDU.preuve}>
                    {duel.moments.map((m) => (
                      <button key={m.t} type="button" role="radio" aria-checked={preuve === m.t} className={preuve === m.t ? "dia-choisi" : ""} onClick={() => setPreuve(m.t)}>
                        <b>{instant(m.t)}</b> {m.quoi}
                      </button>
                    ))}
                  </div>
                ) : null}
                {arme === "voix" ? (
                  <div className="dia-voix">
                    <button type="button" className={`dia-micro${enregistre ? " dia-rec" : ""}`} onClick={() => void parler()}>
                      {enregistre ? PDU.voixStop : PDU.voix}
                    </button>
                    {voix ? <audio src={voix.url} controls className="dia-audio" /> : null}
                    <span className="dia-aide">{PDU.voixReste}</span>
                  </div>
                ) : null}
                {arme ? (
                  <button type="button" className="bia-bouton" disabled={!pret || occupe} onClick={() => void jouer()}>
                    {occupe ? PDU.traversent : PDU.jouer}
                  </button>
                ) : null}
              </div>
            ) : (
              <>
                <div className="dia-tour">
                  <div className="dia-tour-qui">{PDU.tonTour}</div>
                  {duel.monTour.arme === "pancarte" ? <span className="dia-pancarte dia-pancarte-moi">{duel.monTour.texte}</span> : null}
                  {duel.monTour.arme === "preuve" && duel.monTour.t != null ? (
                    <div className="dia-preuve">
                      ⏪{" "}
                      <a href={youtube(duel.video, duel.monTour.t)} target="_blank" rel="noreferrer" className="dia-instant">
                        ▶ {instant(duel.monTour.t)}
                      </a>{" "}
                      {duel.moments.find((m) => m.t === duel.monTour?.t)?.quoi ?? ""}
                    </div>
                  ) : null}
                  {duel.monTour.arme === "voix" ? (
                    voix ? <audio src={voix.url} controls className="dia-audio" /> : <div className="dia-preuve">🎙 {Math.round(duel.monTour.duree ?? 0)} s</div>
                  ) : null}
                </div>
                {/* ─── 3. les trois autres traversent, le verdict ─── */}
                <div className="dia-tribunes">
                  {([duel.moi, duel.moi === 1 ? 2 : 1] as const).map((c, i) => (
                    <div key={c} className={`dia-tribune${i === 0 ? " dia-tribune-moi" : ""}`}>
                      <span className="dia-t">
                        {duel.camps[c - 1].e} {duel.camps[c - 1].texte}
                      </span>
                      <span className="dia-tetes">
                        {i === 0 ? <Tete k="moi" src={moiImg} /> : <Tete k={lui.k} src={tete(lui.k)} />}
                        {(duel.salle ?? [])
                          .map((x, n) => ({ ...x, n }))
                          .filter((x) => x.camp === c)
                          .map((x) => (
                            <Tete key={x.k} k={x.k} src={tete(x.k)} delai={0.5 + x.n * 0.7} />
                          ))}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="dia-verdict">
                  <div className="dia-mot">
                    <span className="dia-av" style={{ width: 40, height: 40 }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={tete(lui.k)} alt="" />
                    </span>
                    <span>
                      <b>{lui.prenom}</b> <span className="bia-ia">{PHRASES_POTES_IA.badge}</span>
                      <br />« {duel.mot} »
                    </span>
                  </div>
                  <div className="dia-bilan">
                    {conseil.toutes ? PDU.toutes : conseil.suivante ? PDU.essaie(`${conseil.suivante.e} ${conseil.suivante.nom.toLowerCase()}`) : ""}{" "}
                    {duel.gagne ? PDU.gagne : PDU.perd(lui.prenom)}
                  </div>
                  <a className="bia-bouton dia-vrai" href="/collection#decouvrir" onClick={onFermer}>
                    {PDU.vrai}
                  </a>
                  <div className="dia-fin">
                    {b.duelsRestants > 0 ? (
                      <button type="button" className="bia-lien" onClick={rejouer}>
                        {PDU.encore}
                      </button>
                    ) : null}
                    <button type="button" className="bia-lien" onClick={onFermer}>
                      {PDU.fermer}
                    </button>
                  </div>
                </div>
              </>
            )}
          </>
        ) : null}
        {dit ? <div className="dia-sys">{dit}</div> : null}
      </div>
      <style>{STYLES_DUEL_IA}</style>
    </div>
  );
}

/** Les deux camps du thème de la vidéo, à toucher. */
function CampsPrep({ theme, occupe, onChoix }: { theme?: string; occupe: boolean; onChoix: (c: 1 | 2) => void }) {
  const { question, camps } = campsDuDuelClient(theme);
  return (
    <div className="dia-camps-prep">
      <div className="dia-question dia-question-prep">{question}</div>
      <div className="dia-deux">
        {camps.map((c, i) => (
          <button key={c.texte} type="button" disabled={occupe} onClick={() => onChoix((i + 1) as 1 | 2)}>
            <em>{c.e}</em>
            {c.texte}
          </button>
        ))}
      </div>
      {occupe ? <div className="dia-aide">…</div> : null}
    </div>
  );
}

const STYLES_DUEL_IA = `
.dia{position:fixed;inset:0;z-index:80;display:flex;flex-direction:column;background:#140b12;color:#fff;font-family:inherit}
.dia-bandeau{flex:none;margin:8px 12px 0;padding:9px 12px;border-radius:14px;background:rgba(122,162,255,.12);border:1px solid rgba(122,162,255,.4);font-size:12px;font-weight:700;color:#cfdcff}
.dia-corps{flex:1;overflow-y:auto;padding:10px 12px 24px}
.dia-av{position:relative;display:inline-block;border-radius:50%;overflow:hidden;background:#2a1d22;flex:none}
.dia-av img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.dia-sous{margin:12px 0 8px;font-size:13px;font-weight:800;color:#cbb3bb}
.dia-q{font-weight:600;color:#9f8a92;margin-left:4px}
.dia-qui{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.dia-choix-pote{display:flex;flex-direction:column;align-items:center;gap:3px;padding:10px 4px;border-radius:14px;background:rgba(255,255,255,.05);border:1.5px solid rgba(255,255,255,.12);color:#fff;font:inherit}
.dia-choix-pote .dia-av{box-shadow:0 0 0 2.5px var(--c)}
.dia-choix-pote b{font-size:13px}
.dia-role{font-size:10px;color:#a8939b}
.dia-choisi{border-color:#ff2e9a !important;background:rgba(255,46,154,.16) !important}
.dia-deux{display:flex;gap:8px}
.dia-deux button,.dia-armes button{flex:1;min-height:58px;border-radius:14px;background:rgba(255,255,255,.07);border:1.5px solid rgba(255,255,255,.14);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:#fff;font:inherit;font-size:12px;font-weight:800}
.dia-deux em,.dia-armes em{font-style:normal;font-size:20px}
.dia-vs{display:flex;align-items:flex-start;justify-content:space-around;margin-top:6px}
.dia-joueur{display:flex;flex-direction:column;align-items:center;gap:4px;width:42%}
.dia-joueur b{font-size:14px}
.dia-camp{padding:3px 9px;border-radius:10px;background:rgba(160,160,200,.18);color:#c9cbe8;font-size:11.5px;font-weight:800;text-align:center}
.dia-camp-moi{background:rgba(255,120,40,.2);color:#ffb37a}
.dia-x{align-self:center;font-size:20px;font-weight:900;color:#ff8a3d}
.dia-question{margin:10px 0;text-align:center;font-size:17px;font-weight:900}
.dia-question span{display:block;margin-top:2px;font-size:12px;font-weight:600;color:#a8939b}
.dia-question-prep{margin:0 0 8px;font-size:15px}
.dia-tour{margin-top:10px;padding:12px;border-radius:16px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);animation:dia-monte .4s ease-out both}
.dia-tour-qui{display:flex;gap:8px;align-items:center;font-size:12px;font-weight:800;color:#cbb3bb;margin-bottom:8px}
.dia-pancarte{display:inline-block;padding:8px 12px;border-radius:8px;background:#fff6e0;color:#2a1a10;font-weight:900;font-size:16px;letter-spacing:.3px;transform:rotate(-2deg);box-shadow:0 4px 0 #c9a96a}
.dia-pancarte-moi{transform:rotate(2deg);background:#ffe3f1}
.dia-preuve{margin-top:10px;font-size:13px;line-height:1.4;color:#e9d8de}
.dia-instant{display:inline-block;padding:1px 7px;border-radius:9px;background:rgba(255,46,154,.2);color:#ff9fd0;font-weight:800;text-decoration:none}
.dia-armes{display:flex;gap:8px}
.dia-aide{margin-top:8px;font-size:11.5px;color:#a8939b}
.dia-saisie{margin-top:8px;width:100%;box-sizing:border-box;height:46px;padding:0 12px;border-radius:12px;border:1.5px solid rgba(255,255,255,.2);background:#fff6e0;color:#2a1a10;font:inherit;font-weight:900;font-size:16px}
.dia-moments{margin-top:8px;display:flex;flex-direction:column;gap:6px}
.dia-moments button{text-align:left;padding:8px 10px;border-radius:12px;background:rgba(255,255,255,.06);border:1.5px solid rgba(255,255,255,.12);color:#fff;font:inherit;font-size:12.5px}
.dia-moments b{color:#ff9fd0;margin-right:4px}
.dia-voix{margin-top:8px;display:flex;flex-direction:column;align-items:center;gap:8px}
.dia-micro{height:46px;padding:0 20px;border-radius:23px;border:0;background:#ff2e9a;color:#fff;font:inherit;font-weight:900}
.dia-rec{animation:dia-pulse 1s ease-in-out infinite}
.dia-audio{width:100%;height:36px}
.dia-tribunes{margin-top:12px;display:flex;gap:8px}
.dia-tribune{flex:1;padding:10px;border-radius:14px;background:rgba(160,160,200,.1);border:1px solid rgba(160,160,200,.35);display:flex;flex-direction:column;gap:8px;min-height:84px}
.dia-tribune-moi{background:rgba(255,120,40,.13);border-color:rgba(255,120,40,.4)}
.dia-t{font-size:12px;font-weight:800}
.dia-tetes{display:flex;flex-wrap:wrap;gap:6px}
.dia-arrive{animation:dia-arrive .55s cubic-bezier(.3,.8,.3,1) both}
.dia-verdict{margin-top:12px;padding:12px;border-radius:16px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);animation:dia-monte .5s 2.4s ease-out both}
.dia-mot{display:flex;gap:10px;align-items:center;font-size:13.5px;line-height:1.35}
.dia-bilan{margin:10px 0;padding:8px 10px;border-radius:12px;background:rgba(111,242,180,.1);font-size:12.5px;color:#bff5dc}
.dia-vrai{display:flex;align-items:center;justify-content:center;text-decoration:none}
.dia-fin{display:flex;justify-content:space-between;margin-top:8px}
.dia-sys{margin:10px 0;padding:8px 10px;border-radius:12px;background:rgba(255,255,255,.06);font-size:12.5px;color:#d9c6cd;text-align:center}
@keyframes dia-monte{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@keyframes dia-arrive{from{opacity:0;transform:translateY(-18px) scale(.5)}to{opacity:1;transform:none}}
@keyframes dia-pulse{0%,100%{box-shadow:0 0 0 0 rgba(255,46,154,.6)}50%{box-shadow:0 0 0 10px rgba(255,46,154,0)}}
`;
