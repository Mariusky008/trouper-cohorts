"use client";

/**
 * 🏠 MA MAISON AU FORMAT PHOTO (lot PC11 ; `docs/univers/figurines-photo.md` § 12, écran 16 de la maquette validée).
 *
 * En haut de Ma maison, derrière l'interrupteur `?photos=1` : moi assis sur ma photo du moment (ma dernière photo commentée,
 * avec ma phrase), puis mes tuiles. Chaque tuile mène à ce qui existe déjà ; ce qui n'existe pas encore le dit (« bientôt »).
 * Le reste de Ma maison est en dessous, rien n'est effacé.
 */
import { useEffect, useState } from "react";
import { PHRASES_MAISON as M, type Acteur } from "@/lib/direct/photo-commentee";
import { FigurineAuBord } from "./fil-photos";
import { RegleSceneChoix } from "./ami-en-scene";

type Moment = { photo: string | null; texte: string; moi: Acteur };

/** Aller à une partie de Ma maison (plus bas dans la page) ; sans elle, rien. */
const allerA = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

export function MaPhotoDuMoment({ actif }: { actif: boolean }) {
  const [moment, setMoment] = useState<Moment | null>(null);
  // (🐞 l'audit du 18 décembre 2026, B16 : la tuile « Ange et Démon » seulement quand ils sont faits — sinon, une impasse)
  const [angeDemon, setAngeDemon] = useState(false);
  useEffect(() => {
    if (!actif) return;
    let fini = false;
    fetch("/api/direct/photo-commentee?moment=1", { cache: "no-store" })
      .then((r) => r.json().catch(() => ({})))
      .then((j: { moment?: Moment; angeDemon?: boolean }) => {
        if (fini) return;
        if (j.moment) setMoment(j.moment);
        setAngeDemon(j.angeDemon === true);
      })
      .catch(() => undefined);
    return () => {
      fini = true;
    };
  }, [actif]);

  const tuiles: { e: string; nom: string; aide: string; href?: string; vers?: string }[] = [
    { e: "🎭", nom: M.scenes, aide: M.scenesAide, href: "/collection#figurines" },
    { e: "😂", nom: M.attitudes, aide: M.attitudesAide, href: "/collection/boutique" },
    { e: "⭐", nom: M.moments, aide: M.momentsAide, vers: "mes-moments-forts" },
    { e: "⚖️", nom: M.duels, aide: M.duelsAide, vers: "mes-duels" },
    // (🐞 audit du 18 déc. 2026, B10 : « 📌 Nos souvenirs — Bientôt » retiré tant qu'il n'est pas prêt)
    ...(angeDemon ? [{ e: "😇😈", nom: M.angeDemon, aide: M.angeDemonAide, href: "/collection?creer=ange-demon#figurines" }] : []),
  ];

  return (
    <section className="mpm" aria-label={M.titre}>
      <div className="mpm-photo">
        {moment?.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="mpm-img" src={moment.photo} alt={M.titre} />
        ) : (
          <a className="mpm-sans" href="/collection?creer=photo#figurines">
            {M.sansPhoto}
          </a>
        )}
        {moment?.texte && <p className="dpc-bulle moi mpm-bulle">{moment.texte}</p>}
        {moment && <FigurineAuBord f={moment.moi} cote="gauche" largeur="34%" />}
        <a className="mpm-changer" href="/collection?creer=photo#figurines">
          {M.changer}
        </a>
      </div>
      <div className="mpm-tuiles">
        {tuiles.map((t) =>
          t.href ? (
            <a key={t.nom} className="mpm-tuile" href={t.href}>
              <span aria-hidden="true">{t.e}</span>
              <b>{t.nom}</b>
              <small>{t.aide}</small>
            </a>
          ) : (
            <button key={t.nom} type="button" className="mpm-tuile" disabled={!t.vers} onClick={() => t.vers && allerA(t.vers)}>
              <span aria-hidden="true">{t.e}</span>
              <b>{t.nom}</b>
              <small>{t.aide}</small>
            </button>
          ),
        )}
      </div>
      <RegleSceneChoix />
    </section>
  );
}

export const STYLES_MA_PHOTO_DU_MOMENT = `
.mpm{display:flex;flex-direction:column;gap:12px;margin:0 0 16px}
.mpm-photo{position:relative;border-radius:18px;margin-bottom:calc(34% * 16 / 9 * .28);background:linear-gradient(160deg,#3a2418,#1c1411 60%,#2a1830);min-height:120px}
.mpm-img{display:block;width:100%;aspect-ratio:4 / 3;object-fit:cover;border-radius:18px}
.mpm-sans{display:flex;align-items:center;justify-content:center;aspect-ratio:4 / 3;padding:0 20%;text-align:center;color:#fff4e6;font-weight:700;text-decoration:none}
.mpm-bulle{left:auto;right:4%;bottom:46%}
.mpm-changer{position:absolute;top:10px;right:10px;min-height:36px;display:flex;align-items:center;padding:0 12px;border-radius:999px;background:rgba(18,12,9,.75);color:#fff4e6;font-size:13px;font-weight:800;text-decoration:none}
.mpm-tuiles{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.mpm-tuile{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-height:88px;padding:10px 12px;border:1px solid rgba(255,196,140,.14);border-radius:16px;background:#1c1411;color:#fff4e6;text-align:left;text-decoration:none;font:inherit}
.mpm-tuile span{font-size:20px}
.mpm-tuile b{font-size:14.5px}
.mpm-tuile small{font-size:12px;color:#cdb8a4;line-height:1.25}
.mpm-tuile:disabled{opacity:.55}
`;
