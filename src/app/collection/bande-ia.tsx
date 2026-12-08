"use client";

/**
 * 🤖 LA BANDE DES POTES IA, dans Mes groupes (lot P2 ; `docs/univers/potes-ia.md` ; maquette validée le 6 décembre 2026 :
 * https://claude.ai/artifact/Fxkce3XE7K3QzPjDPt2MhX, les temps 1, 2 et 5).
 *
 * Tant que sa vraie bande n'est pas formée :
 *   · la première fois, la carte « 4 potes IA pour démarrer » : les quatre figurines-jouets, ce qu'elles sont (des IA de
 *     ClikMe), « 💬 Dire bonjour à ma bande » ou « Sans potes IA, merci » ;
 *   · ensuite, la carte de la bande (« Toi et 4 potes IA ») qui ouvre le salon : la télé (la vidéo du jour dont ils
 *     parlent), les figurines assises, les messages (le badge 🤖 IA sur chacun, ▶ l'instant), les réponses rapides ;
 *   · toucher un pote : sa fiche (ce qu'il sait, ce qu'il ne fait jamais, qu'il laisse sa place), les réglages (Bavards,
 *     Discrets, En pause), le retirer ; « ⋯ » sur une réponse : 🚩 Signaler.
 * 👀 Lot P3 : derrière chaque pote IA, le vrai lien qui chauffe (les niveaux du baromètre) grandit et s'éclaircit jour
 * après jour ; brûlant, il passe devant et le pote IA lui laisse sa place. La vraie bande formée, les potes IA restent
 * dans « 🤖 Mes potes IA » pour s'entraîner.
 * Jamais un visage humain pour un pote IA, jamais de voix.
 */
import { useContext, useEffect, useRef, useState } from "react";
import { OngletVisible } from "./guide";
import { DuelIA } from "./duel-ia";
import { STYLES_CARTES } from "./table-bande";
import { PHRASES_MES_BANDES as PMB, TROIS_BANDES } from "@/lib/direct/mes-bandes";
import {
  PHRASES_BANDE_IA as PH,
  PHRASES_DERRIERE as PD,
  PHRASES_DUEL_IA as PDU,
  PHRASES_POTES_IA,
  POTES_IA,
  REGLAGES_POTES,
  instant,
  nomPoteIA,
  potePourCle,
  type ClePoteIA,
  type DerriereVue,
  type MessagePoteIA,
  type ReglagePotes,
  type VueBandeIA,
} from "@/lib/direct/potes-ia";

const ROUTE = "/api/direct/potes-ia";
const maintenant = () => Date.now();
const tete = (k: ClePoteIA) => `/collection/potes-ia/${k}.webp`;
/** une silhouette qui grandit derrière : grise et floue au loin, on devine le visage à « Qui est-ce ? » */
const FILTRE_OMBRE: Record<number, string> = { 1: "blur(3.5px) grayscale(1) brightness(.6)", 2: "blur(1.4px) grayscale(.35) brightness(.9)" };
function Ombre({ d }: { d: DerriereVue }) {
  return (
    <span className={`bia-ombre bia-ombre-${d.niveau}${d.approche ? " bia-ombre-pousse" : ""}`} style={{ ["--t" as string]: String(d.taille) }} aria-hidden="true">
      <span className="bia-ombre-tete">
        {d.figurine ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={d.figurine} alt="" style={{ filter: FILTRE_OMBRE[d.niveau] ?? FILTRE_OMBRE[1], objectPosition: "50% 18%" }} />
        ) : null}
      </span>
      {d.niveau === 2 ? <span className="bia-ombre-qui">{PD.quiEst}</span> : null}
    </span>
  );
}
/**
 * 🪑 (Mes bandes, 8 décembre 2026) la grande carte : les quatre potes IA en grand, qui se balancent ; une bulle avec ce
 * qu'ils ont dit en dernier, à tour de rôle ; « 💬 Parler avec eux » ouvre leur salon.
 */
function GrandeCarte({ potes, dits, vide, onOuvrir }: { potes: { k: ClePoteIA; prenom: string; couleur: string }[]; dits: MessagePoteIA[]; vide: string; onOuvrir: () => void }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (dits.length < 2 || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setN((x) => x + 1), 3800);
    return () => window.clearInterval(t);
  }, [dits.length]);
  const m = dits.length ? dits[(dits.length - 1 + n) % dits.length] : null;
  const qui = m && m.de !== "moi" ? potePourCle(m.de) : null;
  return (
    <article className="mb-carte bia-grande" aria-label={PMB.ia} data-bande-ia="carte">
      <div className="mb-carte-tete">
        <h2>{PMB.ia}</h2>
        <span className="mb-puce">{PHRASES_POTES_IA.badge}</span>
      </div>
      <p className="mb-carte-sous">{PMB.iaSous}</p>
      <button type="button" className="bia-g-scene" onClick={onOuvrir} aria-label={PMB.iaParler}>
        <span key={m?.id ?? "vide"} className="bia-g-bulle">
          {qui ? <b>{qui.prenom}</b> : null}
          {qui ? " · " : ""}
          {m ? m.texte : vide}
        </span>
        {potes.slice(0, 4).map((p, i) => (
          <span key={p.k} className={`bia-g-pote bia-g-${i}`} style={{ animationDelay: `${-i * 0.8}s` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={tete(p.k)} alt="" style={{ boxShadow: `0 10px 24px rgba(0,0,0,.45), 0 0 0 3px ${p.couleur}` }} />
            <b>{p.prenom}</b>
          </span>
        ))}
      </button>
      <div className="mb-pied">
        <button type="button" className="mb-bouton ia" onClick={onOuvrir}>
          {PMB.iaParler}
        </button>
      </div>
      {/* (le salon des potes IA, qui s'ouvre par-dessus, prend ses styles ici : la grande carte reste dessous) */}
      <style>{STYLES_CARTES + STYLES_GRANDE_CARTE + STYLES_BANDE_IA}</style>
    </article>
  );
}
const STYLES_GRANDE_CARTE = `
.bia-grande{background:linear-gradient(160deg,#232a6b,#1b1734 60%)}
.bia-g-scene{position:relative;display:block;width:100%;height:190px;padding:0;border:0;background:radial-gradient(260px 150px at 50% 100%,rgba(60,75,184,.33),transparent 70%);color:inherit;font:inherit;cursor:pointer}
.bia-g-bulle{position:absolute;top:12px;left:16px;right:16px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;padding:8px 12px;border-radius:16px 16px 16px 4px;background:#fff;color:#16132b;text-align:left;font-size:14px;font-weight:500;line-height:1.35;box-shadow:0 8px 20px rgba(0,0,0,.4);animation:bia-g-in .45s ease-out}
.bia-g-bulle b{color:#3c4bb8}
.bia-g-pote{position:absolute;bottom:16px;width:22%;text-align:center;animation:bia-g-balance 3.2s ease-in-out infinite}
.bia-g-pote img{display:block;width:72px;height:72px;margin:0 auto;border-radius:50%}
.bia-g-pote b{display:block;margin-top:4px;font-size:13px;font-weight:700}
.bia-g-0{left:3%}.bia-g-1{left:27%;bottom:32px}.bia-g-2{left:51%;bottom:32px}.bia-g-3{left:75%}
@keyframes bia-g-balance{50%{transform:translateY(-6px) rotate(-2deg)}}
@keyframes bia-g-in{from{opacity:0;transform:translateY(6px)}}
@media (prefers-reduced-motion:reduce){.bia-g-pote,.bia-g-bulle{animation:none}}
`;

type Reponse = { bande?: VueBandeIA; nouveaux?: MessagePoteIA[]; error?: string };

async function envoyer(corps: Record<string, unknown>): Promise<Reponse> {
  const r = await fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) }).catch(() => null);
  if (!r) return { error: "Pas de réseau." };
  return (await r.json().catch(() => ({ error: "Pas de réponse." }))) as Reponse;
}

/** Le texte d'un pote, ses instants en ▶ qui ouvrent la vidéo à cette seconde. */
function Texte({ m, video }: { m: MessagePoteIA; video?: string }) {
  if (!m.instants?.length || !(m.video ?? video)) return <>{m.texte}</>;
  const id = m.video ?? video;
  const morceaux = m.texte.split(/((?:\d{1,2}:)?\d{1,3}:[0-5]\d)/g);
  return (
    <>
      {morceaux.map((x, i) => {
        const t = m.instants!.find((s) => instant(s) === x);
        return t !== undefined ? (
          <a key={i} className="bia-instant" href={`https://www.youtube.com/watch?v=${id}&t=${t}s`} target="_blank" rel="noreferrer">
            ▶ {x}
          </a>
        ) : (
          <span key={i}>{x}</span>
        );
      })}
    </>
  );
}

export function BandeIA() {
  const visible = useContext(OngletVisible);
  const [b, setB] = useState<VueBandeIA | null>(null);
  const [ouvert, setOuvert] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [texte, setTexte] = useState("");
  const [dit, setDit] = useState("");
  const [fiche, setFiche] = useState<ClePoteIA | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  // ⚔️ (lot P4) le duel d'entraînement ouvert, et contre qui il commence
  const [duel, setDuel] = useState<{ pote: ClePoteIA | null } | null>(null);
  const fil = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!visible) return;
    let vivant = true;
    fetch(ROUTE, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<Reponse>) : null))
      .then((j) => {
        if (vivant && j?.bande) setB(j.bande);
      })
      .catch(() => undefined);
    return () => {
      vivant = false;
    };
  }, [visible]);

  useEffect(() => {
    if (ouvert && fil.current) fil.current.scrollTop = fil.current.scrollHeight;
  }, [ouvert, b?.messages.length, occupe]);

  // (🪑 trois bandes distinctes, 8 décembre 2026 : ma bande des potes IA reste là, même quand l'autre est formée)
  if (!b || (b.vraieBande && b.choix !== "oui" && !TROIS_BANDES)) return null;

  async function choisir(choix: "oui" | "non") {
    const j = await envoyer({ action: "choisir", choix });
    if (j.bande) setB(j.bande);
    if (choix === "oui") setOuvert(true);
  }
  async function regler(c: { reglage?: ReglagePotes; retirer?: ClePoteIA }) {
    const j = await envoyer({ action: "regler", ...c });
    if (j.bande) setB(j.bande);
    if (c.retirer) setFiche(null);
  }
  async function signalerIA(id: string) {
    setMenu(null);
    const j = await envoyer({ action: "signaler", id });
    if (j.bande) setB(j.bande);
    setDit(j.error ?? PH.signale);
  }
  async function ecrire(t: string) {
    const x = t.trim();
    if (!x || occupe || !b) return;
    setTexte("");
    setDit("");
    setOccupe(true);
    // (mon message s'affiche tout de suite ; le serveur rend la bande avec les réponses)
    setB({ ...b, messages: [...b.messages, { id: `local-${maintenant()}`, de: "moi", texte: x, le: maintenant() }] });
    const j = await envoyer({ action: "ecrire", texte: x, ...(b.video ? { video: b.video.id } : {}) });
    setOccupe(false);
    if (j.bande) setB(j.bande);
    if (j.error) setDit(j.error);
  }

  const potes = b.potes.map((k) => potePourCle(k)!).filter(Boolean);
  const dernier = [...b.messages].reverse().find((m) => m.de !== "moi");
  const dernierPote = dernier && dernier.de !== "moi" ? potePourCle(dernier.de) : null;
  // (👀 lot P3 : derrière qui chaque vrai lien grandit ; celui qui est devant a pris la place)
  const derriere = new Map((TROIS_BANDES ? [] : (b.derriere ?? [])).map((d) => [d.pote, d]));
  const approche = TROIS_BANDES ? undefined : (b.derriere ?? []).find((d) => d.approche);
  const approchePote = approche ? potePourCle(approche.pote) : null;
  const ligne = TROIS_BANDES ? null : b.vraie100 ? PD.vraie100 : approchePote ? PD.approche(approchePote.prenom) : null;
  // (la bulle de la grande carte : ce qu'ils ont dit en dernier, à tour de rôle)
  const dits = b.messages.filter((m) => m.de !== "moi").slice(-4);
  const sieges = POTES_IA.filter((p) => b.potes.includes(p.k) || derriere.has(p.k));

  // ─── la première fois : « 4 potes IA pour démarrer » ───
  if (b.choix === null) {
    return (
      <section className={`bia-carte bia-feuille${TROIS_BANDES ? " bia-mb" : ""}`} aria-label={PH.titreFeuille} data-bande-ia="feuille">
        <div className="bia-tetes-grand">
          {POTES_IA.map((p, i) => (
            <span key={p.k} className="bia-pote-pop" style={{ animationDelay: `${i * 0.18}s` }}>
              <span className="bia-av" style={{ boxShadow: `0 0 0 3px ${p.couleur}, 0 0 18px ${p.couleur}` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={tete(p.k)} alt={`${p.prenom}, pote IA`} />
              </span>
              <b>{p.prenom}</b>
            </span>
          ))}
        </div>
        <h3 className="bia-titre">
          {PH.titreFeuille} <span className="bia-ia">{PHRASES_POTES_IA.badge}</span>
        </h3>
        <p className="bia-p">{PH.feuille1(b.passions.slice(0, 3).join(", ").toLowerCase())}</p>
        <p className="bia-p">{PH.feuille2}</p>
        <button type="button" className="bia-bouton" onClick={() => void choisir("oui")}>
          {PH.oui}
        </button>
        <button type="button" className="bia-bouton bia-sec" onClick={() => void choisir("non")}>
          {PH.non}
        </button>
        <style>{STYLES_BANDE_IA}</style>
      </section>
    );
  }

  // ─── « Sans potes IA » : une ligne discrète pour les reprendre ───
  if (b.choix === "non") {
    return (
      <div className="bia-reprendre">
        <button type="button" className="bia-lien" onClick={() => void choisir("oui")}>
          🤖 {PH.remettre}
        </button>
        <style>{STYLES_BANDE_IA}</style>
      </div>
    );
  }

  const ficheDe = fiche ? potePourCle(fiche) : null;
  return (
    <>
      {TROIS_BANDES ? (
        <GrandeCarte potes={potes} dits={dits} vide={PH.vide} onOuvrir={() => setOuvert(true)} />
      ) : b.vraieBande ? (
        <div className="bia-reprendre">
          <button type="button" className="bia-lien" onClick={() => setOuvert(true)} data-bande-ia="entrainement">
            {PD.entrainement}
          </button>
          <style>{STYLES_BANDE_IA}</style>
        </div>
      ) : (
      <button type="button" className="bia-carte bia-ligne" onClick={() => setOuvert(true)} data-bande-ia="carte">
        <span className="bia-tetes">
          {potes.map((p, i) => (
            <span key={p.k} className="bia-av bia-av-petit" style={{ marginLeft: i ? -9 : 0, boxShadow: `0 0 0 2px ${p.couleur}` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={tete(p.k)} alt="" />
            </span>
          ))}
        </span>
        <span className="bia-ligne-txt">
          <b>
            {PH.carte} <span className="bia-ia">{PHRASES_POTES_IA.badge}</span>
          </b>
          {ligne ? <span className="bia-ligne-pousse">{ligne}</span> : null}
          <span>{dernier && dernierPote ? `${dernierPote.prenom} : ${dernier.texte}` : PHRASES_POTES_IA.enTete(potes.length)}</span>
        </span>
        <span className="bia-ouvrir">›</span>
        <style>{STYLES_BANDE_IA}</style>
      </button>
      )}

      {ouvert ? (
        <div className="bia-salon" role="dialog" aria-label={PH.carte} data-bande-ia="salon">
          <header className="bia-tete">
            <button type="button" className="bia-retour" aria-label="Fermer" onClick={() => setOuvert(false)}>
              ‹
            </button>
            <span className="bia-tete-txt">
              <b>{PH.carte}</b>
              <span>
                {PHRASES_POTES_IA.enTete(potes.length)} <span className="bia-ia">{PHRASES_POTES_IA.badge}</span>
              </span>
            </span>
            <button type="button" className="bia-plus" aria-label={PH.reglages} onClick={() => setFiche(potes[0]?.k ?? null)}>
              ⋯
            </button>
          </header>

          <div className="bia-scene">
            <div className="bia-tele">
              {b.video ? (
                <a href={`https://www.youtube.com/watch?v=${b.video.id}`} target="_blank" rel="noreferrer" className="bia-tele-lien">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`https://i.ytimg.com/vi/${b.video.id}/mqdefault.jpg`} alt="" />
                  <span>📺 {b.video.titre}</span>
                </a>
              ) : (
                <span className="bia-tele-vide">{PH.sansVideo}</span>
              )}
            </div>
            <div className="bia-sieges">
              {[...sieges.slice(0, 2).map((p) => ({ k: p.k as string, p })), { k: "moi", p: null }, ...sieges.slice(2).map((p) => ({ k: p.k as string, p }))].map(({ k, p }) => {
                if (!p)
                  return (
                    <span key="moi" className="bia-siege" style={{ ["--c" as string]: "#ff2e9a" }}>
                      <span className="bia-av">
                        {b.figurine ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={b.figurine} alt="Toi" style={{ objectPosition: "50% 18%" }} />
                        ) : null}
                      </span>
                      <span className="bia-corps" />
                      <span className="bia-n">Toi</span>
                    </span>
                  );
                const d = derriere.get(p.k);
                // (brûlant : le vrai pote est passé devant, à la place du pote IA)
                if (d && d.niveau === 3)
                  return (
                    <button key={k} type="button" className="bia-siege bia-vrai" style={{ ["--c" as string]: "#ff2e5a" }} onClick={() => setDit(`${PD.devant(d.prenom ?? PD.vraiPote, p.prenom)} ${PD.devantSuite}`)} aria-label={d.prenom ?? PD.vraiPote}>
                      <span className="bia-av">
                        {d.figurine ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={d.figurine} alt="" style={{ objectPosition: "50% 18%" }} />
                        ) : null}
                      </span>
                      <span className="bia-corps" />
                      <span className="bia-n">🔥 {d.prenom ?? PD.vraiPote}</span>
                    </button>
                  );
                const la = b.potes.includes(p.k);
                return (
                  <span key={k} className="bia-place">
                    {d ? <Ombre d={d} /> : null}
                    {la ? (
                      <button type="button" className={`bia-siege${dernierPote?.k === p.k && occupe === false ? " bia-parle" : ""}`} style={{ ["--c" as string]: p.couleur }} onClick={() => setFiche(p.k)} aria-label={nomPoteIA(p)}>
                        <span className="bia-av">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={tete(p.k)} alt="" />
                        </span>
                        <span className="bia-corps" />
                        <span className="bia-n">
                          {p.prenom} <span className="bia-ia bia-ia-mini">IA</span>
                        </span>
                      </button>
                    ) : (
                      <span className="bia-siege bia-vide" />
                    )}
                  </span>
                );
              })}
            </div>
          </div>

          {ligne ? <div className={`bia-bandeau${b.vraie100 ? " bia-bandeau-vrai" : ""}`}>{b.vraie100 ? `${PD.vraie100} · ${PD.vraie100Suite}` : ligne}</div> : null}

          <div className="bia-fil" ref={fil}>
            {b.messages.length === 0 ? <div className="bia-sys">{PH.vide}</div> : null}
            {b.messages.map((m) => {
              const p = m.de === "moi" ? null : potePourCle(m.de);
              return (
                <div key={m.id} className={`bia-m${p ? "" : " bia-moi"}`}>
                  {p ? (
                    <button type="button" className="bia-av bia-av-m" onClick={() => setFiche(p.k)} aria-label={nomPoteIA(p)}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={tete(p.k)} alt="" />
                    </button>
                  ) : null}
                  <div className="bia-b">
                    {p ? (
                      <div className="bia-qui">
                        {p.prenom} <span className="bia-ia">{PHRASES_POTES_IA.badge}</span>
                        <button type="button" className="bia-menu" aria-label="Plus" onClick={() => setMenu(menu === m.id ? null : m.id)}>
                          ⋯
                        </button>
                      </div>
                    ) : null}
                    <Texte m={m} video={b.video?.id} />
                    {menu === m.id ? (
                      <button type="button" className="bia-signaler" onClick={() => void signalerIA(m.id)}>
                        {PH.signaler}
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
            {occupe && b.reglage !== "pause" && !b.repos ? (
              <div className="bia-m">
                <span className="bia-av bia-av-m bia-attente" />
                <div className="bia-b bia-points">
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            ) : null}
            {b.repos ? <div className="bia-sys">{PHRASES_POTES_IA.repos}</div> : null}
            {dit ? <div className="bia-sys">{dit}</div> : null}
          </div>

          <div className="bia-bas">
            <div className="bia-rapides">
              <button type="button" className="bia-rapide-duel" disabled={occupe} onClick={() => setDuel({ pote: null })} data-duel-ia-ouvrir>
                {PDU.bouton}
              </button>
              {PH.rapides.map((r) => (
                <button key={r} type="button" disabled={occupe} onClick={() => void ecrire(r)}>
                  {r}
                </button>
              ))}
            </div>
            <form
              className="bia-saisie"
              onSubmit={(e) => {
                e.preventDefault();
                void ecrire(texte);
              }}
            >
              <label htmlFor="bia-ecrire" className="bia-cache">
                {PH.ecrire}
              </label>
              <input id="bia-ecrire" value={texte} maxLength={280} placeholder={PH.ecrire} onChange={(e) => setTexte(e.target.value)} />
              <button type="submit" aria-label="Envoyer" disabled={occupe || !texte.trim()}>
                ➤
              </button>
            </form>
          </div>

          {ficheDe ? (
            <div className="bia-voile" onClick={() => setFiche(null)}>
              <div className="bia-fiche" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={nomPoteIA(ficheDe)}>
                <div className="bia-fiche-tete">
                  <span className="bia-av bia-av-grand" style={{ boxShadow: `0 0 0 3px ${ficheDe.couleur}` }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={tete(ficheDe.k)} alt="" />
                  </span>
                  <span>
                    <b>{nomPoteIA(ficheDe)}</b>
                    <span className="bia-ia">🤖 Pote IA de ClikMe</span>
                    <span className="bia-desc">{ficheDe.desc}</span>
                  </span>
                </div>
                <ul className="bia-liste">
                  <li>📺 {PH.sait}</li>
                  <li>🚫 {PH.jamais}</li>
                  <li>👋 {PH.place}</li>
                </ul>
                <div className="bia-sous">{PH.reglages}</div>
                <div className="bia-reglages">
                  {REGLAGES_POTES.map((r) => (
                    <button key={r.k} type="button" className={b.reglage === r.k ? "bia-choisi" : ""} onClick={() => void regler({ reglage: r.k })}>
                      {r.nom}
                    </button>
                  ))}
                </div>
                {b.potes.includes(ficheDe.k) ? (
                  <button
                    type="button"
                    className="bia-bouton"
                    onClick={() => {
                      setDuel({ pote: ficheDe.k });
                      setFiche(null);
                    }}
                  >
                    {PDU.defier(ficheDe.prenom)}
                  </button>
                ) : null}
                <div className="bia-fiche-bas">
                  <button type="button" className="bia-lien" onClick={() => void regler({ retirer: ficheDe.k })}>
                    {PH.retirer(ficheDe.prenom)}
                  </button>
                  <button type="button" className="bia-lien" onClick={() => setFiche(null)}>
                    OK
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {duel ? <DuelIA b={b} poteDepart={duel.pote} onBande={setB} onFermer={() => setDuel(null)} /> : null}
        </div>
      ) : null}
    </>
  );
}

const STYLES_BANDE_IA = `
.bia-carte{display:block;width:100%;box-sizing:border-box;margin:12px 0;padding:16px;border-radius:22px;background:#1d1116;border:1px solid rgba(255,255,255,.1);color:#fff;font-family:inherit;text-align:left}
.bia-feuille{text-align:center}
.bia-feuille.bia-mb{width:auto;margin:0 16px 16px;padding:20px 18px;border-radius:26px;background:linear-gradient(160deg,#232a6b,#1b1734 60%);border-color:rgba(255,255,255,.08)}
.bia-mb .bia-titre{font-size:22px}
.bia-mb .bia-av{width:68px;height:68px}
.bia-tetes-grand{display:flex;justify-content:center;gap:12px;margin:4px 0 12px}
.bia-pote-pop{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;animation:bia-pop .55s ease-out both}
.bia-av{position:relative;display:inline-block;width:50px;height:50px;border-radius:50%;overflow:hidden;background:#2a1d22;flex:none;padding:0;border:0}
.bia-av img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.bia-av-petit{width:30px;height:30px;border:2px solid #1d1116}
.bia-av-m{width:30px;height:30px}
.bia-av-grand{width:68px;height:68px}
.bia-titre{margin:0 0 6px;font-size:17px;font-weight:800}
.bia-p{margin:0 0 6px;font-size:13.5px;line-height:1.45;color:#e2d0d6}
.bia-ia{display:inline-flex;align-items:center;gap:3px;border-radius:7px;padding:1px 6px;font-size:10px;font-weight:900;background:rgba(159,231,255,.14);color:#9fe7ff;border:1px solid rgba(159,231,255,.35);vertical-align:middle;white-space:nowrap}
.bia-ia-mini{font-size:8.5px;padding:0 4px}
.bia-bouton{display:flex;align-items:center;justify-content:center;width:100%;min-height:50px;margin-top:10px;border-radius:25px;border:0;background:linear-gradient(135deg,#ff2e9a,#ff8a3d);color:#fff;font:inherit;font-weight:800;font-size:15.5px}
.bia-sec{background:transparent;color:#d9c6cc;font-weight:700;font-size:14px;min-height:44px;margin-top:2px}
.bia-reprendre{margin:8px 0;text-align:center}
.bia-lien{background:none;border:0;color:#d9c6cc;font:inherit;font-size:13px;font-weight:700;min-height:44px;padding:0 8px}
.bia-ligne{display:flex;gap:12px;align-items:center}
.bia-tetes{display:flex;flex:none}
.bia-ligne-txt{flex:1;min-width:0;display:flex;flex-direction:column}
.bia-ligne-txt b{font-size:15px}
.bia-ligne-txt span{font-size:12.5px;color:#cbb3bb;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bia-ouvrir{font-size:26px;color:#cbb3bb}
.bia-salon{position:fixed;inset:0;z-index:80;display:flex;flex-direction:column;background:#120a0c;color:#fff}
.bia-tete{flex:none;display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top) + 8px) 12px 8px;background:rgba(20,10,14,.96);border-bottom:1px solid rgba(255,255,255,.07)}
.bia-retour,.bia-plus{width:40px;height:40px;border-radius:20px;border:0;background:rgba(255,255,255,.08);color:#fff;font-size:20px;font-weight:900}
.bia-tete-txt{flex:1;min-width:0;display:flex;flex-direction:column}
.bia-tete-txt b{font-size:15px}
.bia-tete-txt span{font-size:11.5px;color:#c9b8bd}
.bia-scene{flex:none;position:relative;height:222px;overflow:hidden;background:linear-gradient(180deg,#2d1a2a 0%,#24131f 60%,#3e2418 60%,#2e1a12 100%)}
.bia-tele{position:absolute;left:50%;top:10px;width:200px;height:112px;margin-left:-100px;border-radius:10px;border:5px solid #4a2c38;overflow:hidden;background:#0b1428;box-shadow:0 0 30px rgba(110,200,255,.2)}
.bia-tele-lien{position:absolute;inset:0;color:#fff;text-decoration:none}
.bia-tele-lien img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.bia-tele-lien span{position:absolute;left:0;right:0;bottom:0;padding:14px 6px 4px;background:linear-gradient(180deg,transparent,rgba(0,0,0,.85));font-size:10.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bia-tele-vide{display:flex;align-items:center;justify-content:center;height:100%;padding:8px;box-sizing:border-box;text-align:center;font-size:11px;color:#c9d6ff}
.bia-sieges{position:absolute;left:0;right:0;bottom:6px;display:flex;justify-content:space-around;align-items:flex-end}
.bia-siege{display:flex;flex-direction:column;align-items:center;background:none;border:0;padding:0;color:#fff;font:inherit;animation:bia-respire 3.2s ease-in-out infinite}
.bia-siege .bia-av{z-index:2;box-shadow:0 0 0 2.5px var(--c),0 6px 14px rgba(0,0,0,.5)}
.bia-place{position:relative;display:flex;flex-direction:column;align-items:center}
.bia-place>.bia-siege{position:relative;z-index:2}
.bia-vide{width:50px;height:86px}
.bia-ombre{position:absolute;z-index:1;left:50%;top:-34px;width:56px;height:56px;margin-left:-28px;transform-origin:50% 100%;transform:scale(calc(.72 + var(--t) * .48));opacity:calc(.72 + var(--t) * .28);transition:transform 1.3s cubic-bezier(.3,.8,.3,1),opacity 1.3s;pointer-events:none}
.bia-ombre-tete{position:absolute;inset:0;border-radius:50%;overflow:hidden;background:radial-gradient(circle at 50% 38%,#b9b2c0 0%,#6d6676 55%,#3f3a46 100%);box-shadow:0 0 18px rgba(255,255,255,.25)}
.bia-ombre-tete img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.bia-ombre-1 .bia-ombre-tete{filter:blur(1.2px)}
.bia-ombre-2 .bia-ombre-tete{box-shadow:0 0 0 2px rgba(255,138,61,.85),0 0 16px rgba(255,120,40,.65)}
.bia-ombre-qui{position:absolute;top:-20px;left:50%;transform:translateX(-50%);white-space:nowrap;padding:2px 6px;border-radius:9px;background:#2a1a10;border:1px solid #ff8a3d;font-size:10px;font-weight:800;color:#ffd3b0}
.bia-ombre-pousse{animation:bia-pousse 2.4s ease-in-out infinite}
@keyframes bia-pousse{0%,100%{filter:none}50%{filter:drop-shadow(0 0 8px rgba(255,170,90,.75))}}
.bia-vrai .bia-av{box-shadow:0 0 0 3px #ff2e5a,0 0 22px rgba(255,46,90,.9)}
.bia-bandeau{flex:none;padding:7px 12px;font-size:12.5px;font-weight:700;color:#ffd3b0;background:rgba(255,138,61,.14);border-bottom:1px solid rgba(255,138,61,.25);text-align:center}
.bia-bandeau-vrai{color:#fff;background:linear-gradient(90deg,#ff2e5a,#ff8a3d)}
.bia-ligne-txt .bia-ligne-pousse{font-weight:800;color:#ffb27a}
.bia-rapides .bia-rapide-duel{background:#ff8a3d;color:#2a1a10;border-color:#ff8a3d;font-weight:900}
.bia-corps{width:42px;height:30px;margin-top:-6px;border-radius:18px 18px 6px 6px;background:var(--c)}
.bia-n{margin-top:3px;font-size:10.5px;font-weight:800;text-shadow:0 1px 3px #000;display:flex;gap:3px;align-items:center}
.bia-parle{animation:bia-saute .7s ease-out}
.bia-fil{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:9px}
.bia-m{display:flex;gap:8px;align-items:flex-end;animation:bia-monte .3s ease-out both}
.bia-moi{flex-direction:row-reverse}
.bia-b{max-width:78%;padding:8px 12px;border-radius:16px 16px 16px 4px;background:rgba(255,255,255,.09);font-size:14px;line-height:1.38;overflow-wrap:anywhere}
.bia-moi .bia-b{border-radius:16px 16px 4px 16px;background:linear-gradient(135deg,#ff2e9a,#c2207a)}
.bia-qui{display:flex;gap:5px;align-items:center;font-size:11px;font-weight:800;color:#e6d3d9;margin-bottom:2px}
.bia-menu{margin-left:auto;background:none;border:0;color:#cbb3bb;font-size:14px;min-width:28px;min-height:24px;padding:0}
.bia-signaler{display:block;margin-top:6px;background:rgba(255,255,255,.08);border:0;border-radius:10px;color:#fff;font:inherit;font-size:12.5px;font-weight:700;min-height:36px;padding:0 12px}
.bia-instant{display:inline-flex;padding:0 7px;border-radius:8px;background:rgba(255,46,154,.22);color:#ffc0df;font-weight:800;font-size:12.5px;text-decoration:none}
.bia-sys{align-self:center;max-width:300px;text-align:center;font-size:12px;color:#cbb3bb;padding:6px 12px;border-radius:12px;background:rgba(255,255,255,.05)}
.bia-points{display:flex;gap:3px;padding:12px}
.bia-points i{width:6px;height:6px;border-radius:50%;background:#e6d3d9;animation:bia-points 1.2s infinite}
.bia-points i:nth-child(2){animation-delay:.15s}
.bia-points i:nth-child(3){animation-delay:.3s}
.bia-attente{background:rgba(159,231,255,.15)}
.bia-bas{flex:none;padding:8px 12px calc(env(safe-area-inset-bottom) + 12px);background:#120a0c;border-top:1px solid rgba(255,255,255,.06)}
.bia-rapides{display:flex;gap:6px;margin-bottom:8px;overflow-x:auto;scrollbar-width:none}
.bia-rapides button{flex:none;min-height:36px;padding:0 12px;border-radius:18px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:#fff;font:inherit;font-size:13px;font-weight:800}
.bia-saisie{display:flex;gap:8px}
.bia-saisie input{flex:1;min-width:0;height:44px;border-radius:22px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.06);color:#fff;padding:0 16px;font:inherit;font-size:15px;box-sizing:border-box}
.bia-saisie button{flex:none;width:44px;height:44px;border-radius:50%;border:0;background:linear-gradient(140deg,#ff2e9a,#ff8a3d);color:#fff;font-weight:900}
.bia-saisie button:disabled,.bia-rapides button:disabled{opacity:.5}
.bia-cache{position:absolute;left:-9999px}
.bia-voile{position:absolute;inset:0;z-index:5;background:rgba(0,0,0,.5);display:flex;align-items:flex-end}
.bia-fiche{width:100%;box-sizing:border-box;border-radius:26px 26px 0 0;background:#1a1014;border-top:1px solid rgba(255,255,255,.1);padding:18px 18px calc(env(safe-area-inset-bottom) + 20px);animation:bia-monte .3s ease-out both}
.bia-fiche-tete{display:flex;gap:12px;align-items:center}
.bia-fiche-tete b{display:block;font-size:17px}
.bia-desc{display:block;font-size:12px;color:#cbb3bb;margin-top:3px}
.bia-liste{margin:12px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px;font-size:13px;color:#e2d0d6}
.bia-sous{margin-top:12px;font-size:12px;font-weight:800;color:#cbb3bb}
.bia-reglages{display:flex;gap:6px;margin-top:8px}
.bia-reglages button{flex:1;min-height:44px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);color:#fff;font:inherit;font-size:12.5px;font-weight:800}
.bia-reglages .bia-choisi{background:rgba(159,231,255,.16);border-color:rgba(159,231,255,.5);color:#9fe7ff}
.bia-fiche-bas{display:flex;justify-content:space-between;margin-top:8px}
@keyframes bia-pop{0%{transform:scale(.2);opacity:0}60%{transform:scale(1.12);opacity:1}100%{transform:scale(1)}}
@keyframes bia-monte{0%{transform:translateY(10px);opacity:0}100%{transform:none;opacity:1}}
@keyframes bia-respire{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}
@keyframes bia-saute{0%,100%{transform:translateY(0)}30%{transform:translateY(-12px)}60%{transform:translateY(0)}}
@keyframes bia-points{0%,80%,100%{opacity:.25}40%{opacity:1}}
@media (prefers-reduced-motion:reduce){.bia-salon *,.bia-carte *{animation:none!important}}
`;
