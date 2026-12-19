"use client";

/**
 * 🏠 « MA MAISON » — son onglet, depuis le 14 novembre 2026 (le propriétaire : « mon univers est difficilement accessible
 * sur l'appli, ça mérite peut-être son onglet direct […] les gens doivent y accéder facilement pour découvrir notre
 * univers ») ; le menu : Découvrir · Messages · Ma maison · Autour, sa figurine sur le bouton de « Ma maison ».
 *
 * Aujourd'hui : mon univers en entier (son décor du moment, ma figurine chez elle, les cadeaux posés, la saison) ;
 * « 👀 Comme la voient mes visiteurs » (ma page de visite) ; ses réglages (⚙️, `/univers/monde`) ; « Mon étagère »
 * (`EtagereChezMoi`).
 *
 * 🎬 SES PIÈCES (14 novembre, « chaque pièce entièrement sur l'écran […] deux ou trois gros objets animés ») : quand il en
 * a (aujourd'hui, celles de l'essai « Une pièce entière, vivante », `lib/direct/pieces-vivantes-serveur.ts`), son univers
 * puis ses pièces défilent — on glisse de l'une à l'autre, la vidéo de celle qu'on regarde joue en boucle ; un toucher,
 * on entre en plein écran (`app/univers/piece-vivante.tsx` : ses vedettes, la caméra qui s'approche).
 *
 * 🏠 LA PIÈCE DE CHACUN (16 novembre 2026 au soir, `docs/univers/ma-maison.md` ; le lot M1) : l'interrupteur
 * `MA_MAISON_CATALOGUE` allumé (19 novembre 2026 ; `catalogue`, la valeur du serveur), l'onglet montre sa pièce du
 * catalogue (`maison-catalogue.tsx`) au lieu de l'univers d'avant — et, à qui a déjà un univers, une carte « Choisis ta
 * pièce » (le lot M3, `MaisonOuUnivers`).
 */
import { MaPhotoDuMoment } from "./photo-commentee/ma-photo-du-moment";
import { usePhotosCommentees } from "./photo-commentee/fil-photos";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { MA_MAISON_CATALOGUE } from "@/lib/direct/ma-maison";
import { PIECE_DANS_MA_MAISON } from "@/lib/direct/ma-maison-moi";
import { TEXTES_PIECE } from "@/lib/direct/choisis-ta-piece";
import { DansLesPieces, useBoucle, type PieceVue } from "@/app/univers/piece-vivante";
import { MaisonDuCatalogue } from "./maison-catalogue";
import { useDebloque } from "./premiers-pas";
import { MEMOIRE_MAISON, lireMemoire } from "./memoire-locale";
import { EtagereChezMoi } from "./etagere";
import { FenetreSurMonUnivers, useMonUnivers } from "./chez-moi";
import { useMesVisites } from "./visites-recues";
import { HumeursDuJour } from "./quoi-de-neuf";
import { ouvrirConversation } from "./rituel";

/** 🙂 (30 novembre 2026) « Lui répondre », depuis les humeurs du jour : la conversation, dans Proches. */
const repondre = (cle: string) => {
  window.location.hash = "proches";
  ouvrirConversation(cle);
};

/** 🎬 Mes pièces prêtes (chacune entière, vivante) : `/api/direct/mes-pieces`. */
function useMesPieces(actif: boolean): PieceVue[] {
  const [pieces, setPieces] = useState<PieceVue[]>([]);
  useEffect(() => {
    if (!actif) return;
    let fini = false;
    fetch("/api/direct/mes-pieces", { cache: "no-store" })
      .then(async (r) => (r.ok ? ((await r.json()) as { pieces?: PieceVue[] }) : null))
      .then((j) => !fini && setPieces(Array.isArray(j?.pieces) ? j.pieces : []))
      .catch(() => undefined);
    return () => {
      fini = true;
    };
  }, [actif]);
  return pieces;
}

/** Une pièce dans le défilé : entière, sa vidéo qui joue quand on la regarde ; un toucher, on entre. */
function ApercuPiece({ p, joue, onEntrer }: { p: PieceVue; joue: boolean; onEntrer: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  useBoucle(video, joue);
  return (
    <button type="button" className="mm-piece" data-piece={p.piece} onClick={onEntrer} aria-label={`Entrer dans ${p.nom.toLowerCase()}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={p.vue} alt="" draggable={false} />
      {p.video && <video ref={video} src={p.video} muted playsInline preload="metadata" />}
      <span className="mm-piece-nom">{p.nom}</span>
      <span className="mm-piece-entrer">▶ Entrer</span>
    </button>
  );
}

/** (`catalogue` : l'interrupteur `MA_MAISON_CATALOGUE`, tel que le serveur le donne — `interrupteurs-serveur.ts`) */
export function MaMaison({ actif, catalogue = MA_MAISON_CATALOGUE }: { actif: boolean; catalogue?: boolean }) {
  // (🏠 lot PC11 : derrière l'interrupteur `?photos=1`, moi assis sur ma photo du moment et mes tuiles, en haut)
  const auFormatPhoto = usePhotosCommentees();
  // (🐞 l'audit du 18 décembre 2026, B3 : le premier et le deuxième jour, « Publie une photo dans Figurines » alors que
  // l'onglet n'est pas encore là — ma photo du moment et ses tuiles viennent avec lui, au 3e jour : `DEBLOCAGE.figurines`)
  const figurinesOuvert = useDebloque("figurines");
  // (🐞 l'audit du 18 décembre 2026, B17 : Ma maison sur un seul écran, sans la pièce — `PIECE_DANS_MA_MAISON`. La pièce
  // reste montée, cachée : c'est elle qui mène l'inscription — ses passions, sa pièce choisie en silence, puis le fil)
  if (!PIECE_DANS_MA_MAISON && auFormatPhoto)
    return (
      <div className="mm mm-seule">
        <MaPhotoDuMoment actif={actif} seule complet={figurinesOuvert} />
        {catalogue && <MaisonDuCatalogue actif={actif} cachee />}
      </div>
    );
  return (
    <>
      {auFormatPhoto && figurinesOuvert && <MaPhotoDuMoment actif={actif} />}
      {catalogue ? <MaisonOuUnivers actif={actif} /> : <MonUniversSeul actif={actif} />}
    </>
  );
}
/** (l'univers d'aujourd'hui, tant que l'interrupteur est éteint) */
function MonUniversSeul({ actif }: { actif: boolean }) {
  return <MonUnivers actif={actif} etat={useMonUnivers(actif)} />;
}

/** Sa pièce du catalogue est-elle choisie ? (`null` le temps de le lire) */
function useASaPiece(actif: boolean): boolean | null {
  const [a, setA] = useState<boolean | null>(null);
  useEffect(() => {
    if (!actif) return;
    let fini = false;
    // (⚡ sa maison de la dernière fois : on sait tout de suite s'il a sa pièce)
    const deja = lireMemoire<{ scene?: unknown }>(MEMOIRE_MAISON);
    if (deja) void Promise.resolve().then(() => !fini && setA((x) => x ?? Boolean(deja.scene)));
    fetch("/api/direct/ma-piece", { cache: "no-store" })
      .then(async (r) => (r.ok ? ((await r.json()) as { maison?: { scene?: unknown } }) : null))
      .then((j) => !fini && setA(Boolean(j?.maison?.scene)))
      .catch(() => !fini && setA(false));
    return () => {
      fini = true;
    };
  }, [actif]);
  return a;
}
const CARTE_PLUS_TARD = "maison:carte-piece-plus-tard";
const carteRemise = () => {
  try {
    return window.localStorage.getItem(CARTE_PLUS_TARD) === "1";
  } catch {
    return false;
  }
};

/**
 * 🏠 « CHOISIS TA PIÈCE », POUR CEUX QUI ONT DÉJÀ UN UNIVERS (`docs/univers/ma-maison.md`, section 3 ; le lot M3). Sa pièce
 * choisie : elle. Pas encore, et un univers fabriqué avant : il le garde, avec une carte proposée une fois (« Choisir ma
 * pièce » ; « Plus tard » : un lien discret reste sous son univers). Ni pièce ni univers : « Choisis ta pièce ».
 */
export function MaisonOuUnivers({ actif }: { actif: boolean }) {
  const aSaPiece = useASaPiece(actif);
  const etat = useMonUnivers(actif);
  const [choisir, setChoisir] = useState(false);
  const [plusTard, setPlusTard] = useState(false);
  useEffect(() => {
    // (« Plus tard » : retenu sur ce téléphone ; lu après l'affichage, le serveur ne le connaît pas)
    if (carteRemise()) void Promise.resolve().then(() => setPlusTard(true));
  }, []);
  const ancien = etat && etat !== "absent" && etat.etape === "decouverte" && etat.decor ? etat : null;
  if (aSaPiece === null || etat === null)
    return (
      <div className="mm">
        <div className="cm-fenetre cm-attente mm-attente" aria-hidden="true" />
      </div>
    );
  if (aSaPiece || !ancien || choisir)
    return (
      <div className="mm">
        <MaisonDuCatalogue actif={actif} onRenoncer={!aSaPiece && ancien ? () => setChoisir(false) : undefined} />
        {/* (🙂 30 novembre 2026 : les humeurs du jour de mes proches — elles ont quitté le haut de Découvrir) */}
        <HumeursDuJour actif={actif} onRepondre={repondre} />
        <EtagereChezMoi actif={actif} />
      </div>
    );
  const remettre = () => {
    try {
      window.localStorage.setItem(CARTE_PLUS_TARD, "1");
    } catch {
      // (sans stockage : la carte reviendra, ce n'est pas grave)
    }
    setPlusTard(true);
  };
  return (
    <MonUnivers
      actif={actif}
      etat={etat}
      carte={
        plusTard ? (
          <button type="button" className="mm-carte-lien" data-carte-piece="lien" onClick={() => setChoisir(true)}>
            {TEXTES_PIECE.carteLien}
          </button>
        ) : (
          <section className="mm-carte" data-carte-piece="carte" aria-label={TEXTES_PIECE.carteTitre}>
            <b>🏠 {TEXTES_PIECE.carteTitre}</b>
            <p>{TEXTES_PIECE.carteTexte}</p>
            <span>
              <button type="button" className="mm-bouton" onClick={() => setChoisir(true)}>
                {TEXTES_PIECE.carteOui}
              </button>
              <button type="button" className="mm-bouton clair" onClick={remettre}>
                {TEXTES_PIECE.carteNon}
              </button>
            </span>
          </section>
        )
      }
    />
  );
}

/** (l'univers d'aujourd'hui : pour tous tant que l'interrupteur `MA_MAISON_CATALOGUE` est éteint ; ensuite, pour ceux qui le gardent) */
function MonUnivers({ actif, etat, carte }: { actif: boolean; etat: ReturnType<typeof useMonUnivers>; carte?: ReactNode }) {
  const { visites } = useMesVisites(actif);
  const pieces = useMesPieces(actif);
  const [page, setPage] = useState(0);
  const [dedans, setDedans] = useState<number | null>(null);
  const defile = useRef<HTMLDivElement>(null);
  const pret = etat && etat !== "absent" && etat.etape === "decouverte" && etat.decor ? etat : null;
  const fenetre = pret && (
    <FenetreSurMonUnivers etat={pret} souvenirs={visites?.poses} entiere>
      {pret.saison && (
        <span className="cm-saison">
          {pret.saison.emoji} {pret.saison.nom}
        </span>
      )}
    </FenetreSurMonUnivers>
  );
  return (
    <div className="mm">
      <header className="cm-titre">
        <h2>Ma maison</h2>
        {pret && (
          <a className="cm-reglages" href="/univers/monde" aria-label="Ma maison : ses réglages">
            ⚙️
          </a>
        )}
      </header>
      {pret && carte}
      {etat === null ? (
        <div className="cm-fenetre cm-attente mm-attente" aria-hidden="true" />
      ) : pret ? (
        <>
          {pieces.length ? (
            // 🎬 mon univers, puis mes pièces : on glisse de l'une à l'autre
            <>
              <div className="mm-defile" ref={defile} onScroll={(e) => setPage(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}>
                <div className="mm-page">{fenetre}</div>
                {pieces.map((p, k) => (
                  <div key={p.piece} className="mm-page">
                    <ApercuPiece p={p} joue={actif && page === k + 1 && dedans === null} onEntrer={() => setDedans(k)} />
                  </div>
                ))}
              </div>
              <div className="mm-points" aria-label={`Page ${page + 1} sur ${pieces.length + 1}`}>
                {[0, ...pieces.map((_, k) => k + 1)].map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={k === page ? "la" : ""}
                    aria-label={k ? pieces[k - 1].nom : "Mon univers"}
                    onClick={() => defile.current?.scrollTo({ left: k * defile.current.clientWidth, behavior: "smooth" })}
                  />
                ))}
                <span>{page ? pieces[page - 1].nom : "Glisse pour visiter tes pièces →"}</span>
              </div>
            </>
          ) : (
            fenetre
          )}
          <div className="mm-actions">
            {visites?.cle && (
              <a className="mm-bouton" href={`/univers/chez/${visites.cle}`}>
                👀 Comme la voient mes visiteurs
              </a>
            )}
            <a className="mm-bouton clair" href="/univers/monde">
              🛠️ La retoucher · qui peut entrer
            </a>
          </div>
        </>
      ) : (
        <a className="cm-attend" href="/univers">
          <b>{etat !== "absent" && etat.etape === "a-creer" ? "Ta maison est prête à être créée ✨" : etat !== "absent" && etat.etape === "creation" ? "Ta maison se construit… 🛠️" : "Ta maison t’attend 🏡"}</b>
          <span>
            {etat !== "absent" && etat.figurine ? "Pablito l’imagine avec toi, d’après ce que tu lui racontes." : "D’abord ton Mini-moi, assis dans son fauteuil. Ensuite, on imagine ta maison ensemble."}
          </span>
          <span className="cm-attend-bouton">{etat !== "absent" && etat.etape === "creation" ? "La voir" : "C’est parti"}</span>
        </a>
      )}
      {/* (🙂 30 novembre 2026 : les humeurs du jour de mes proches — elles ont quitté le haut de Découvrir) */}
      <HumeursDuJour actif={actif} onRepondre={repondre} />
      {/* 📚 mon étagère : ce que nos figurines notent sur moi, et ce que j'y dépose */}
      <EtagereChezMoi actif={actif} />
      {pret && !pieces.length && <p className="mm-bientot">🏗️ Ta maison va s’agrandir : de nouvelles pièces apparaîtront au fil de tes conversations.</p>}
      {dedans !== null && pieces.length > 0 && <DansLesPieces pieces={pieces} depart={dedans} figurine={pret?.figurine?.assise} onFermer={() => setDedans(null)} />}
    </div>
  );
}

export const STYLES_MA_MAISON = `
.mm{display:flex;flex-direction:column;gap:12px;padding-bottom:8px}
.mm-attente{height:min(130vw,640px)}
.mm-actions{display:flex;flex-wrap:wrap;gap:8px}
.mm-bouton{display:inline-flex;align-items:center;gap:6px;padding:10px 15px;border-radius:999px;background:#FF2E9A;color:#fff;font-size:14.5px;font-weight:900;text-decoration:none;box-shadow:0 8px 20px -8px rgba(255,46,154,.9)}
.mm-bouton.clair{background:rgba(255,255,255,.08);color:#FFF4E6;box-shadow:none}
.mm .et-chez{margin-top:2px}
.mm-bientot{margin:2px 2px 0;color:#CDB4C0;font-size:13.5px;line-height:1.45}
.mm-defile{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.mm-defile::-webkit-scrollbar{display:none}
.mm-page{flex:0 0 100%;min-width:0;scroll-snap-align:center}
.mm-piece{position:relative;display:block;width:100%;aspect-ratio:2/3;padding:0;border:0;border-radius:22px;overflow:hidden;background:#1a0f14;cursor:pointer;box-shadow:0 18px 40px -20px rgba(0,0,0,.8)}
.mm-piece img,.mm-piece video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.mm-piece video{transition:opacity .85s ease}
.mm-piece-nom{position:absolute;left:10px;top:10px;padding:6px 12px;border-radius:999px;background:rgba(20,10,14,.62);color:#FFF4E6;font-weight:900;font-size:14px;backdrop-filter:blur(8px)}
.mm-piece-entrer{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);padding:10px 18px;border-radius:999px;background:#FF2E9A;color:#fff;font-weight:900;font-size:15px;box-shadow:0 8px 20px -8px rgba(255,46,154,.9)}
.mm-points{display:flex;align-items:center;gap:7px;margin-top:-2px}
.mm-points button{width:8px;height:8px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.28);cursor:pointer}
.mm-points button.la{background:#FF2E9A}
.mm-points span{margin-left:6px;color:#CDB4C0;font-size:13.5px;font-weight:700}
.mm-carte{display:flex;flex-direction:column;gap:8px;padding:14px 16px;border-radius:18px;background:linear-gradient(135deg,rgba(255,46,154,.22),rgba(255,180,90,.16));border:1px solid rgba(255,214,150,.35)}
.mm-carte b{font-size:16.5px;color:#FFF4E6}
.mm-carte p{margin:0;color:#EBD9E2;font-size:14px;line-height:1.45}
.mm-carte span{display:flex;flex-wrap:wrap;gap:8px}
.mm-carte .mm-bouton{border:0;cursor:pointer;font-family:inherit}
.mm-carte-lien{align-self:flex-start;padding:6px 2px;border:0;background:none;color:#FFD3A6;font:inherit;font-size:14px;font-weight:800;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
`;
