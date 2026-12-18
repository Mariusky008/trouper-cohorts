"use client";

/**
 * 💭 SANS PHOTO (lot PC4 ; `docs/univers/figurines-photo.md` § 13, écran 6 de la maquette validée).
 *
 * Une pensée, une question ou deux choix : la phrase fait l'image, sur un fond qui change (une famille, des variantes au
 * 🎲, ou la mise en scène automatique du genre). Sa figurine est assise au bord bas (ou dans une de ses attitudes) et dit
 * sa phrase ; la place « 🪑 Entre ici » attend un ami. Le même principe que la photo : les autres viennent s'asseoir.
 */
import { useState, type CSSProperties } from "react";
import { ATTITUDES, CHOIX_MAX, FONDS_SANS, GENRES_SANS, PHRASE_MAX, PHRASES_SANS as S, fondSansCss, type FondSans, type GenreSans, type SansPhoto } from "@/lib/direct/photo-commentee";
import { Feuille } from "../ma-figurine";
import { FigurineAuBord, appeler, type FigurinePhoto } from "./fil-photos";

/** Le fond et la phrase (ou les deux choix), à la place de la photo ; la figurine et les bulles se posent à côté, comme sur une photo. */
export function FondSansPhoto({ sans, petit = false }: { sans: SansPhoto; petit?: boolean }) {
  const css = fondSansCss(sans.genre, sans.fond, sans.variante);
  const g = GENRES_SANS.find((x) => x.cle === sans.genre) ?? GENRES_SANS[0];
  const decale = sans.fond === "auto" && g.auto === "decale";
  const style: CSSProperties = { background: css.background, ...(css.filter ? { filter: css.filter } : {}) };
  return (
    <div className={`psp${petit ? " petit" : ""}${sans.fond === "anime" ? " anime" : ""}${sans.fond === "neon" ? " neon" : ""}`} data-sans={sans.genre}>
      <div className="psp-fond" style={style} aria-hidden />
      {sans.genre === "deux-choix" ? (
        <div className="psp-duel">
          <span className="psp-choix a">{sans.a}</span>
          <b className="psp-vs">{S.vs}</b>
          <span className="psp-choix b">{sans.b}</span>
        </div>
      ) : (
        <p className={`psp-phrase${decale ? " decale" : ""}${g.auto === "calme" && sans.fond === "auto" ? " calme" : ""}`}>{sans.phrase}</p>
      )}
    </div>
  );
}

/** La feuille « sans photo » : le genre, la phrase (ou les deux choix), le fond, l'attitude, ce que dit sa figurine. */
export function PublierSansPhoto({ genreDepart, moi, onFermer, onPubliee }: { genreDepart: GenreSans | null; moi: FigurinePhoto; onFermer: () => void; onPubliee: () => void }) {
  const [genre, setGenre] = useState<GenreSans>(genreDepart ?? "pensee");
  const [depart, setDepart] = useState(genreDepart);
  const [phrase, setPhrase] = useState("");
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [fond, setFond] = useState<FondSans>("auto");
  const [variante, setVariante] = useState(0);
  const [attitude, setAttitude] = useState<string | null>(null);
  const [texte, setTexte] = useState("");
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  if (genreDepart !== depart) {
    setDepart(genreDepart);
    if (genreDepart) setGenre(genreDepart);
    setAttitude(null);
  }
  const g = GENRES_SANS.find((x) => x.cle === genre) ?? GENRES_SANS[0];
  const attitudes = moi.attitudes ?? [];
  // (l'attitude : celle qu'il a choisie, sinon celle que propose le genre si elle est tournée, sinon assise)
  const cleAttitude = attitude ?? (attitudes.some((x) => x.cle === g.attitude) ? g.attitude : "");
  const rush = attitudes.find((x) => x.cle === cleAttitude)?.rush ?? null;
  const sans: SansPhoto = { genre, phrase: phrase.trim(), a: a.trim(), b: b.trim(), fond, variante };
  const pret = (genre === "deux-choix" ? Boolean(sans.a && sans.b) : Boolean(sans.phrase)) && Boolean(texte.trim());
  const fermer = () => {
    if (occupe) return;
    setPhrase("");
    setA("");
    setB("");
    setTexte("");
    setVariante(0);
    setFond("auto");
    setAttitude(null);
    setErreur("");
    onFermer();
  };
  const publier = async () => {
    if (occupe) return;
    if (genre === "deux-choix" ? !sans.a || !sans.b : !sans.phrase) return setErreur(genre === "deux-choix" ? S.ecrisChoix : S.ecrisPhrase);
    if (!texte.trim()) return setErreur("Écris ce que dit ton Mini-moi.");
    setOccupe(true);
    setErreur("");
    const r = await appeler<{ id?: string }>({ action: "publier", texte, ton: null, ia: false, qui: rush ? "reaction" : "moi", attitude: rush ? cleAttitude : undefined, sans });
    setOccupe(false);
    if (r.error || !r.id) return setErreur(r.error || "Ce n’est pas parti. Réessaie.");
    setPhrase("");
    setA("");
    setB("");
    setTexte("");
    onPubliee();
  };
  const etiquette = fond === "auto" ? `✨ ${g.etiquette}` : `${FONDS_SANS.find((f) => f.cle === fond)?.nom ?? ""}${variante ? ` · variante ${variante + 1}` : ""}`;

  return (
    <Feuille ouverte={Boolean(genreDepart)} onFermer={fermer} titre={S.titre} className="pcm-feuille">
      <h3 className="tf-feuille-titre">{S.sousTitre}</h3>
      <div className="pcm-tons" role="radiogroup" aria-label="Le genre">
        {GENRES_SANS.map((x) => (
          <button key={x.cle} type="button" role="radio" aria-checked={genre === x.cle} className={genre === x.cle ? "on" : ""} onClick={() => (setGenre(x.cle), setAttitude(null))}>
            {x.e} {x.nom}
          </button>
        ))}
      </div>
      <div className="pcm-photo pcm-apercu">
        <FondSansPhoto sans={sans} />
        {texte.trim() && <p className="pcm-bulle pcm-bulle-auteur">{texte.trim()}</p>}
        <FigurineAuBord f={moi} rush={rush} pose="debout" />
        <span className="pcm-place psp-place" aria-label={S.entre}>
          <small>🪑 {S.entre}</small>
        </span>
      </div>
      <p className="pcm-aide psp-etiquette">{etiquette} · {g.place}</p>
      {genre === "deux-choix" ? (
        <div className="psp-deux">
          <input className="pcm-texte" value={a} maxLength={CHOIX_MAX} placeholder={S.choixA} aria-label={S.choixA} onChange={(e) => setA(e.target.value)} />
          <input className="pcm-texte" value={b} maxLength={CHOIX_MAX} placeholder={S.choixB} aria-label={S.choixB} onChange={(e) => setB(e.target.value)} />
        </div>
      ) : (
        <textarea className="pcm-texte" value={phrase} maxLength={PHRASE_MAX} rows={2} placeholder={S.phraseAide(genre)} aria-label={S.phrase} onChange={(e) => setPhrase(e.target.value)} />
      )}
      <p className="pcm-etiquette">
        {S.fond}{" "}
        <button type="button" className="pcm-lien" onClick={() => (setVariante((v) => (v + 1) % 20), fond === "auto" && setFond("degrade"))}>
          {S.variante}
        </button>
      </p>
      <div className="pcm-tons" role="radiogroup" aria-label={S.fond}>
        {FONDS_SANS.map((f) => (
          <button key={f.cle} type="button" role="radio" aria-checked={fond === f.cle} className={fond === f.cle ? "on" : ""} onClick={() => setFond(f.cle)}>
            {f.nom}
          </button>
        ))}
      </div>
      <p className="pcm-etiquette">{S.attitude}</p>
      <div className="pcm-tons pcm-attitudes" role="radiogroup" aria-label={S.attitude}>
        <button type="button" role="radio" aria-checked={!rush} className={!rush ? "on" : ""} onClick={() => setAttitude("")}>
          {S.assise}
        </button>
        {ATTITUDES.filter((x) => attitudes.some((y) => y.cle === x.cle)).map((x) => (
          <button key={x.cle} type="button" role="radio" aria-checked={cleAttitude === x.cle && Boolean(rush)} className={cleAttitude === x.cle && rush ? "on" : ""} onClick={() => setAttitude(x.cle)}>
            {x.e} {x.nom}
          </button>
        ))}
      </div>
      <label className="pcm-etiquette">{S.dit}</label>
      <textarea className="pcm-texte" value={texte} maxLength={PHRASE_MAX} rows={2} onChange={(e) => setTexte(e.target.value)} />
      <button type="button" className="pcm-publier" onClick={() => void publier()} disabled={occupe || !pret}>
        {occupe ? "…" : S.publier}
      </button>
      {erreur && (
        <p className="pcm-erreur" role="alert">
          {erreur}
        </p>
      )}
    </Feuille>
  );
}

export const STYLES_SANS_PHOTO = `
.psp{position:relative;width:100%;aspect-ratio:4 / 5;border-radius:18px;overflow:hidden}
.psp-fond{position:absolute;inset:0;background-size:300% 300%}
.psp.anime .psp-fond{animation:psp-glisse 12s ease-in-out infinite alternate}
@keyframes psp-glisse{from{background-position:0% 50%}to{background-position:100% 50%}}
.psp.neon .psp-phrase,.psp.neon .psp-choix{text-shadow:0 0 8px #ff2e9a,0 0 22px #ff2e9a}
.psp-phrase{position:absolute;left:8%;right:8%;top:12%;margin:0;color:#fff;font-size:26px;line-height:1.15;font-weight:900;letter-spacing:-.02em;text-shadow:0 3px 14px rgba(0,0,0,.35);overflow-wrap:anywhere}
.psp-phrase.calme{font-style:italic;font-weight:700}
.psp-phrase.decale{transform:rotate(-4deg);font-size:24px}
.psp-duel{position:absolute;left:6%;right:6%;top:10%;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px}
.psp-choix{padding:12px 10px;border-radius:16px;background:rgba(255,255,255,.14);border:2px solid rgba(255,255,255,.4);color:#fff;font-size:18px;font-weight:900;text-align:center;overflow-wrap:anywhere}
.psp-choix.a{border-color:#ff5fa8}
.psp-choix.b{border-color:#3de2a6}
.psp-vs{color:#f5a23a;font-size:22px;font-weight:900}
.psp.petit .psp-phrase{font-size:20px}
.psp-place{right:4%;left:auto}
.psp-etiquette{margin-top:4px}
.psp-deux{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.pcm-camp{display:inline-block;margin-right:6px;padding:1px 7px;border-radius:999px;background:#261b16;color:#fff4e6;font-size:11.5px;font-weight:800}
@media (prefers-reduced-motion:reduce){.psp.anime .psp-fond{animation:none}}
`;
