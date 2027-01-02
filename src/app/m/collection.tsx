"use client";

/**
 * 🏙️ MA COLLECTION (`docs/univers/ma-collection.md`, maquette https://claude.ai/artifact/Yae2E9a2t2XGrv8q1NZ4Vo) : un immeuble la nuit.
 * Chaque Mini-moi qu'il a habite une fenêtre allumée ; les autres attendent dans le noir. On y va d'un geste depuis Messages, une
 * conversation ou Moi (`BoutonCollection`) ; « Changer » ouvre « Qui s'assoit ? ». Les prix et les achats : ceux d'avant (`petit.tsx`).
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { PRIX_MINI_CENTIMES, RIRE_MINI, ROLES_MINI, SUPER_MINI, TRIO, costume, creditsPour, enEurosSeulement, estRoleRire, estRoleSuper, lotDe, nomLot, roleMini, type CarnetPublic, type RoleMini } from "@/lib/direct/mini-clikme";
import type { CreePublic } from "@/lib/direct/mini-crees";
import { decorDe } from "@/lib/direct/mini-decors";
import { enCredits, enEuros } from "@/lib/direct/mini-film";
import { AU_REVEIL } from "@/lib/direct/mini-reveil";
import { EcranMini, Trace } from "./ecrans";
import { Tete } from "./messagerie";
import { ouvrirLeSon } from "./reveil/bruits";
import { FeuilleEnBas, PleineScene } from "./pleine";
import { EnVitrine, enVente, type Rappel } from "./[jeton]/creer";

/** Ceux qui, ailleurs, jouent chez un autre ont ici une pièce à eux. */
const PIECES: Partial<Record<RoleMini, string>> = { vieux: "/mini/mondes/plage.jpg", bebe: "/mini/mondes/espace.jpg", diva: "/mini/mondes/toit.jpg", super: "/mini/mondes/lune.jpg" };
const pieceDe = (r: RoleMini) => PIECES[r] ?? decorDe(r).image;

export const aLui = (c: Pick<CarnetPublic, "roles">, r: RoleMini) => c.roles.find((x) => x.cle === r);
const superVisible = (c: CarnetPublic) => c.vente || SUPER_MINI.some((r) => aLui(c, r.cle) || c.droits.includes(r.cle));
/** Tous, dans l'ordre des étages. */
const etages = (c: CarnetPublic): { nom: string; roles: RoleMini[] }[] => [
  { nom: "Toi", roles: [...TRIO] },
  { nom: "Les rôles", roles: ROLES_MINI.map((r) => r.cle).filter((r) => !TRIO.includes(r)) },
  { nom: "Pour rire", roles: RIRE_MINI.map((r) => r.cle) },
  ...(superVisible(c) ? [{ nom: "Le Super", roles: SUPER_MINI.map((r) => r.cle) }] : []),
];
/** Les siens d'abord (celui qui joue en tête), puis les autres. */
export const lesSiensDabord = (c: CarnetPublic): RoleMini[] => {
  const tous = etages(c).flatMap((e) => e.roles);
  return [c.role, ...tous.filter((r) => r !== c.role && aLui(c, r)), ...tous.filter((r) => !aLui(c, r))];
};

/** Ce qui le fait venir chez lui : `quoi` est ce que `petit.tsx` doit faire. */
export type Facon = "arrive" | "ouvrir" | "cadenas" | "payer" | "voir";
/** `garder` : il est déjà là, pour voir. */
export function faconDe(c: CarnetPublic, r: RoleMini, garder = false): { quoi: Facon; mot: string } {
  if (c.seFabriquent.includes(r)) return { quoi: "arrive", mot: "Il enfile son costume…" };
  if (c.droits.includes(r)) return { quoi: "ouvrir", mot: "L’ouvrir" };
  if (c.cles > 0 && !estRoleSuper(r)) return { quoi: "cadenas", mot: "L’ouvrir avec mon cadenas" };
  if (!c.vente) return { quoi: "voir", mot: "Comment l’avoir" };
  const lot = lotDe(TRIO.filter((x) => !aLui(c, x) && !c.droits.includes(x)), r);
  return { quoi: "payer", mot: `${lot.length > 1 ? "Les avoir" : garder ? "Le garder" : "Le prendre"} · ${enEurosSeulement(r) ? enEuros(PRIX_MINI_CENTIMES) : enCredits(creditsPour(r, false))}` };
}

// ─── les morceaux ────────────────────────────────────────────────────────────────────────────────────────────────────────

const Lui = ({ image, x, petit }: { image: string; x?: number; petit?: boolean }) =>
  image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="lui" src={image} alt="" loading="lazy" style={{ "--x": x === undefined ? undefined : `${x}%`, "--k": petit ? 0.84 : undefined } as CSSProperties} />
  ) : null;
/** Une pièce : allumée, il y habite ; dans le noir, sa silhouette attend. */
function Piece({ image, decor, nom, allumee, ici, nait, faire, ...plus }: { image: string; decor: string; nom: string; allumee: boolean; /** c'est lui qu'on voit partout */ ici?: boolean; /** il vient d'arriver */ nait?: boolean; faire: () => void }) {
  return (
    <button type="button" className={`pm-piece-la${allumee ? "" : " non"}${ici ? " ici" : ""}${nait ? " nait" : ""}`} onClick={faire} aria-label={`${nom}${allumee ? "" : ", pas encore chez toi"}`} aria-pressed={ici} {...plus}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="fond" src={decor} alt="" loading="lazy" />
      <i className="sol" />
      <Lui image={image} />
      <b>{nom.replace(/^Mon (?!Super)/, "")}</b>
    </button>
  );
}
const PieceDuRole = ({ c, r, nait, faire }: { c: CarnetPublic; r: RoleMini; nait?: boolean; faire: () => void }) => {
  const o = aLui(c, r);
  return <Piece image={o?.image ?? costume(r)} decor={pieceDe(r)} nom={c.seFabriquent.includes(r) && !o ? "Il arrive…" : roleMini(r).nom} allumee={Boolean(o)} ici={c.role === r} nait={nait} faire={faire} data-piece={r} data-chez-toi={o ? "" : undefined} />;
};
const Inventer = ({ mot, image, faire, ...plus }: { mot: string; image: string; faire: () => void }) => (
  <button type="button" className="pm-piece-la chantier" onClick={faire} {...plus}>
    <i className="sol" />
    <Lui image={image} />
    <i className="plus">
      <Trace t="plus" taille={26} />
    </i>
    <b>{mot}</b>
  </button>
);

// ─── le même bouton, partout ─────────────────────────────────────────────────────────────────────────────────────────────

/** 👥 Trois de ses Mini-moi et un « + », en haut à droite. `serre` : deux visages, et sur un téléphone il passe sous le nom de l'ami (une conversation a déjà ses boutons). */
export function BoutonCollection({ c, faire, serre }: { c: CarnetPublic; faire: () => void; serre?: boolean }) {
  const siens = lesSiensDabord(c).filter((r) => aLui(c, r)).slice(0, serre ? 2 : 3);
  return (
    <button type="button" className={`pm-troupe pm-verre${serre ? " serre" : ""}`} onClick={faire} aria-label="Ma collection de Mini-moi" data-ma-collection>
      <style href="pm-collection" precedence="default">
        {STYLES}
      </style>
      {siens.map((r) => (
        <i key={r} className="pm-rond">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={aLui(c, r)!.image} alt="" />
        </i>
      ))}
      <i className="plus">
        <Trace t="plus" taille={16} />
      </i>
    </button>
  );
}

/** 🏢 Sur « Moi » : l'immeuble vu de loin. */
export function Facade({ c, ouvrir }: { c: CarnetPublic; ouvrir: () => void }) {
  const tous = lesSiensDabord(c).slice(0, 11);
  return (
    <section className="pm-facade-la">
      <h2>Ma collection</h2>
      <button type="button" onClick={ouvrir} aria-label="Ouvrir ma collection de Mini-moi" data-facade>
        {tous.map((r) => (
          <span key={r} className={aLui(c, r) ? "on" : ""}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={aLui(c, r)?.image ?? costume(r)} alt="" loading="lazy" />
          </span>
        ))}
        <span className="plus">
          <Trace t="plus" taille={24} />
        </span>
      </button>
    </section>
  );
}

/** 🎭 « Qui s'assoit ? » : les siens, puis ceux qu'il n'a pas encore. */
export function QuiSAssoit({ c, fermer, choisir, inventer }: { c: CarnetPublic; fermer: () => void; choisir: (r: RoleMini) => void; inventer?: () => void }) {
  return (
    <FeuilleEnBas nom="Qui s’assoit ?" fermer={fermer} data-qui-s-assoit>
      <style href="pm-collection" precedence="default">
        {STYLES}
      </style>
      <h2>Qui s’assoit ?</h2>
      <div className="pm-rangee-la">
        {lesSiensDabord(c).map((r) => (
          <PieceDuRole key={r} c={c} r={r} faire={() => choisir(r)} />
        ))}
        {inventer ? <Inventer mot="Inventer" image={costume("showman")} faire={inventer} data-inventer-ici /> : null}
      </div>
    </FeuilleEnBas>
  );
}

/** Il s'est assis dans la conversation, le temps de voir : « Non », ou il reste. */
export function EssaiIci({ c, role, non, garder }: { c: CarnetPublic; role: RoleMini; non: () => void; garder: (f: Facon) => void }) {
  const f = faconDe(c, role, true);
  return (
    <div className="pm-essai-la" data-essai-ici={role}>
      <h2>{enVente(role).titre}</h2>
      <div>
        <button type="button" className="pm-pilule b" onClick={non} data-essai-non>
          Non
        </button>
        <button type="button" className="pm-pilule" disabled={f.quoi === "arrive"} onClick={() => garder(f.quoi)} data-essai-garder={f.quoi}>
          {f.mot}
        </button>
      </div>
    </div>
  );
}

// ─── l'immeuble ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const Confettis = () => (
  <span className="pm-confettis" aria-hidden="true">
    {Array.from({ length: 34 }, (_, k) => (
      <i key={k} style={{ background: ["#ffe27a", "#ff4fa3", "#8dffc9", "#fff", "#9a6bd8"][k % 5], "--dx": `${Math.round(Math.cos(k * 2.4) * (60 + k * 5))}px`, "--dy": `${Math.round(Math.sin(k * 2.4) * (60 + k * 4))}px` } as CSSProperties} />
    ))}
  </span>
);

export function Immeuble({ c, miens, catalogue, credits, neuf, rappel, nav, feuille, erreur, attente, boutique, voir, voirCree, inventer, toutLeCatalogue }: { c: CarnetPublic; /** ceux qu'il a inventés, ou pris au catalogue */ miens: CreePublic[]; /** trois du catalogue, à la porte du théâtre (vide : il n'y en a pas) */ catalogue: string[]; credits: number | null; /** le rôle, ou le Mini-moi, qui vient d'arriver */ neuf: string; rappel?: Rappel | null; nav: ReactNode; feuille?: ReactNode; erreur: string; attente: string; boutique?: () => void; voir: (r: RoleMini) => void; voirCree: (id: string) => void; inventer: () => void; toutLeCatalogue: () => void }) {
  const moi = aLui(c, c.role) ?? c.roles[0];
  const la = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!neuf) return;
    la.current?.querySelector(".nait")?.scrollIntoView({ block: "center" });
  }, [neuf]);
  const chezLui = miens.filter((x) => x.etat !== "rate");
  const n = c.roles.length + chezLui.filter((x) => x.etat === "pret").length;
  const plein = (roles: RoleMini[]) => roles.every((r) => aLui(c, r));
  const complet = etages(c).some((e) => e.roles.some((r) => r === neuf) && plein(e.roles));
  const dit = neuf ? (complet ? "Étage complet !" : `On est ${n} !`) : etages(c).every((e) => plein(e.roles)) ? "On est au complet, ici !" : "Il reste de la place, chez nous.";
  const etage = (nom: string, dedans: ReactNode, nb: number, estPlein = false) => (
    <section key={nom} className={`etage${estPlein ? " plein" : ""}`} aria-label={nom}>
      <h2>
        {nom}
        {estPlein && nom !== "Toi" ? <span>Au complet !</span> : null}
      </h2>
      <div className={`pieces${nb === 4 ? " quatre" : ""}`} style={{ "--n": nb === 4 ? 2 : Math.min(nb, 3) } as CSSProperties}>
        {dedans}
      </div>
    </section>
  );
  const [toit, ...autres] = etages(c).map((e) => etage(e.nom, e.roles.map((r) => <PieceDuRole key={r} c={c} r={r} nait={r === neuf} faire={() => voir(r)} />), e.roles.length, plein(e.roles)));
  return (
    <EcranMini
      plein
      nav={nav}
      erreur={erreur}
      attente={attente}
      titre={<h1 className="pm-im-titre">Ma collection</h1>}
      droite={
        boutique && credits !== null ? (
          <button type="button" className="pm-im-credits" onClick={boutique} aria-label={`Tu as ${enCredits(credits)}, voir la boutique`} data-mon-solde={credits}>
            {enCredits(credits)} +
          </button>
        ) : null
      }
      dessus={feuille}
    >
      <style href="pm-collection" precedence="default">
        {STYLES}
      </style>
      <div className="pm-im" ref={la} data-immeuble={n}>
        <div className="toit">
          <Lui image={moi.image} />
          <div className="pm-bulle" key={dit}>
            {dit}
          </div>
          <div className="enseigne" data-enseigne>
            {n} Mini-moi
          </div>
        </div>
        <div className="murs">
          {rappel ? (
            <button type="button" className="pm-pilule rappel" onClick={rappel.ouvrir} {...rappel.attributs}>
              {rappel.mot}
            </button>
          ) : null}
          {toit}
          {etage(
            chezLui.length ? "Tes trouvailles" : "Agrandir",
            <>
              {chezLui.map((x) => (
                <Piece key={x.id} image={x.image} decor={PIECES_CREEES[parseInt(x.id.slice(0, 6), 16) % PIECES_CREEES.length]} nom={x.etat === "tourne" ? "On le filme…" : x.nom} allumee={x.etat === "pret"} nait={x.id === neuf} faire={() => voirCree(x.id)} data-piece-creee={x.id} />
              ))}
              <Inventer mot="En inventer un" image={costume("showman")} faire={inventer} data-creer-le-mien />
              {catalogue.length ? (
                <button type="button" className="pm-piece-la theatre" onClick={toutLeCatalogue} data-tout-le-catalogue>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="fond" src="/mini/matin/theatre.jpg" alt="" loading="lazy" />
                  <i className="sol" />
                  {catalogue.slice(0, 3).map((image, k) => (
                    <Lui key={k} image={image} petit={k > 0} x={catalogue.length === 1 ? 50 : [50, 26, 74][k]} />
                  ))}
                  <b>Tout le catalogue</b>
                </button>
              ) : null}
            </>,
            chezLui.length + (catalogue.length ? 2 : 1),
          )}
          {autres}
        </div>
        {neuf ? <Confettis /> : null}
      </div>
    </EcranMini>
  );
}
const PIECES_CREEES = ["/mini/mondes/tokyo.jpg", "/mini/mondes/plage.jpg", "/mini/mondes/lune.jpg", "/mini/mondes/toit.jpg", "/mini/mondes/espace.jpg", "/mini/decors/showman.jpg"];

/** 🔍 De près : il est chez lui, ou l'on voit ce qu'on aurait. */
export function DePres({ c, depart, clip, attente, erreur, retour, changer, partout, scene, avoir, autrement, essayer, pouvoir, reveiller }: { c: CarnetPublic; depart: RoleMini; /** d'où il grandit */ clip: string; attente: string; erreur: string; retour: () => void; /** celui d'à côté */ changer: (r: RoleMini) => void; partout: (r: RoleMini) => void; scene: (r: RoleMini) => void; avoir: (r: RoleMini, f: Facon) => void; /** les façons gratuites */ autrement: (r: RoleMini) => void; essayer: (r: RoleMini) => void; /** ⏰ ce qu'il fait au réveil (`reveil/`), pour voir ; et réveiller un ami avec lui */ pouvoir: (r: RoleMini) => void; reveiller: (r: RoleMini, ami: string) => void }) {
  const [r, setR] = useState(depart);
  const [aQui, setAQui] = useState(false);
  const outils = useRef<HTMLHeadingElement | null>(null);
  const tous = etages(c).flatMap((e) => e.roles);
  const aller = (pas: 1 | -1) => {
    const x = tous[(tous.indexOf(r) + pas + tous.length) % tous.length];
    setR(x);
    changer(x);
  };
  const o = aLui(c, r);
  const essai = c.rire.essai?.role === r && o ? c.rire.essai : null;
  const f = faconDe(c, r, Boolean(essai));
  const lot = o ? [] : lotDe(TRIO.filter((x) => !aLui(c, x)), r);
  const trio = lot.length > 1;
  const vente = enVente(r);
  const fleche = (pas: 1 | -1) => (
    <button type="button" className={`pm-cr-rond fin${pas === 1 ? " suite" : ""}`} onClick={() => aller(pas)} aria-label={pas === 1 ? "Suivant" : "Précédent"} data-voisin={pas === 1 ? "suivant" : "precedent"}>
      <Trace t="retour" />
    </button>
  );
  const prendre = (
    <button type="button" className="pm-cr-btn" disabled={f.quoi === "arrive"} onClick={() => avoir(r, f.quoi)} data-l-avoir={f.quoi}>
      {f.mot}
    </button>
  );
  if (aQui)
    return (
      <EcranMini retour={() => setAQui(false)}>
        <h1>Réveiller qui ?</h1>
        <div className="pm-amis" style={{ marginTop: 22 }}>
          {c.amis.map((a) => (
            <button key={a.id} type="button" onClick={() => reveiller(r, a.id)} data-reveiller-cet-ami={a.id}>
              <Tete image={a.montre?.image} nom={a.prenom} taille={60} />
              <span>{a.prenom}</span>
            </button>
          ))}
        </div>
      </EcranMini>
    );
  return (
    <div className="pm-de-pres" style={{ "--clip": clip || "inset(0)" } as CSSProperties} data-de-pres={r}>
      <style href="pm-collection" precedence="default">
        {STYLES}
      </style>
      <PleineScene decor={r} retour={retour} attente={attente} erreur={erreur} vue={<EnVitrine c={c} cible={r} trio={trio} dit={o ? roleMini(r).salut : undefined} bas={outils} />}>
        <div className="pm-cr-mots">
          <h1 ref={outils}>{trio ? nomLot(lot) : o ? roleMini(r).nom : vente.titre}</h1>
          {o ? null : <p>{trio ? "Ils ont toujours quelque chose à dire." : vente.sous}</p>}
        </div>
        <div className="pm-cr-rangee">
          {fleche(-1)}
          {!o || essai ? (
            prendre
          ) : c.role === r ? (
            <button type="button" className="pm-cr-btn verre" disabled data-partout="deja">
              C’est lui, partout
            </button>
          ) : (
            <button type="button" className="pm-cr-btn" onClick={() => partout(r)} data-partout="">
              Le montrer partout
            </button>
          )}
          {fleche(1)}
        </div>
        <div className="pm-au-reveil" data-pouvoir-au-reveil={r}>
          <p>
            <small>Son pouvoir au réveil</small>
            {AU_REVEIL[r].p[0].toUpperCase() + AU_REVEIL[r].p.slice(1)}.
          </p>
          <div>
            <button type="button" onClick={() => (ouvrirLeSon(), pouvoir(r))} data-essayer-au-reveil>
              Essayer
            </button>
            {o && !essai && c.amis.length ? (
              <button type="button" onClick={() => (c.amis.length === 1 ? reveiller(r, c.amis[0].id) : setAQui(true))} data-reveiller-avec-lui>
                Réveiller {c.amis.length === 1 ? c.amis[0].prenom : "un ami"}
              </button>
            ) : null}
          </div>
        </div>
        {o ? (
          <button type="button" className="pm-cr-btn verre" onClick={() => scene(r)} data-scene-avec-lui>
            Créer une scène avec lui
          </button>
        ) : estRoleRire(r) && c.rire.peut ? (
          <button type="button" className="pm-cr-btn verre" onClick={() => essayer(r)} data-essayer-un-jour>
            L’essayer un jour, gratuit
          </button>
        ) : f.quoi === "payer" && !estRoleRire(r) && !estRoleSuper(r) && (c.commerce || c.revenir) ? (
          <button type="button" className="pm-cr-btn verre" onClick={() => autrement(r)} data-gratuit>
            L’avoir gratuitement
          </button>
        ) : null}
      </PleineScene>
    </div>
  );
}

const STYLES = `
.pm-au-reveil{width:100%;padding:12px 14px;border-radius:22px;background:#1d1229c9;border:1px solid #ffffff2e;text-align:center}
.pm .pm-au-reveil p{margin:0;font-size:17px;font-weight:800;line-height:1.25;text-wrap:balance}
.pm .pm-au-reveil small{display:block;margin:0;font-size:14px;font-weight:700;color:#ffe27a}
.pm-au-reveil div{display:flex;gap:8px;margin-top:9px}
.pm-au-reveil button{flex:1;min-height:44px;border-radius:99px;border:0;background:#ffffff24;color:#fff;font:800 16px var(--pm-texte),sans-serif;cursor:pointer}
.pm-troupe{height:46px;border-radius:99px;padding:0 6px;display:flex;align-items:center;flex:none;cursor:pointer;color:#fff}
.pm-troupe .pm-rond{width:34px;height:34px;border:2px solid #ffe6a8;background:linear-gradient(#6d3f8c,#b0567f);margin-right:-12px}
.pm-troupe .plus{position:relative;width:28px;height:28px;border-radius:50%;background:#ffe27a;color:#1c1026;display:grid;place-items:center;margin-left:4px;box-shadow:0 0 0 2px #1d1229}.pm-troupe .plus svg{stroke-width:3.2}
@media(max-width:899px){.pm-troupe.serre{position:absolute;right:0;top:64px}}
@media(max-width:375px){.pm-troupe .pm-rond:nth-of-type(3){display:none}}
.pm-haut>.pm-a-droite{position:absolute;right:-6px;top:8px;display:flex;align-items:center;gap:4px}.pm-a-droite .pm-ret{position:static}
.pm .pm-facade-la h2{margin:24px 0 10px;font-size:22px}
.pm-facade-la button{display:grid;width:100%;grid-template-columns:repeat(6,minmax(0,1fr));gap:7px;padding:11px;border-radius:20px;background:#3a2338 repeating-linear-gradient(#0000 0 9px,#0003 9px 10px);border:1px solid #ffffff2e;cursor:pointer}
.pm-facade-la span{aspect-ratio:1/1.12;border-radius:9px;background:#4b3169;overflow:hidden;display:flex;justify-content:center;border:2px solid #170e22;box-shadow:0 2px 0 #ffffff24}
.pm-facade-la img{height:190%;max-width:none;margin-top:8%;filter:brightness(0) opacity(.75)}
.pm-facade-la .on{background:linear-gradient(#ffd98a,#f09a4b);box-shadow:0 0 14px #ffc46a66,0 2px 0 #ffffff24}.pm-facade-la .on img{filter:none}
.pm-facade-la .plus{background:#ffe27a;color:#1c1026;align-items:center}
.pm-piece-la,.pm-im .toit{--l:63%;--t:51%}
.pm-im .lui,.pm-piece-la .lui{position:absolute;left:var(--x,50%);top:calc(var(--l) - var(--t)*var(--k,1));height:calc(var(--t)*var(--k,1)/.745);transform:translateX(-50%);max-width:none;filter:drop-shadow(0 3px 4px #0008)}
.pm-piece-la{position:relative;height:174px;min-width:0;border-radius:14px 14px 5px 5px;overflow:hidden;background:#130b1e;border:3px solid #1a0f1f;box-shadow:0 4px 0 #6b4a52,0 0 22px #ffb35c4d;padding:0;color:#fff;cursor:pointer}
.pm-piece-la .fond{position:absolute;left:0;top:0;width:100%;height:65%;object-fit:cover}
.pm-piece-la .sol{position:absolute;inset:var(--l) 0 0;background:linear-gradient(#73513f,#2a1822);border-top:2px solid #b98a64}
.pm-piece-la b{position:absolute;z-index:2;left:4px;right:4px;bottom:5px;font:800 14px/1.1 var(--pm-texte),sans-serif;text-align:center;text-shadow:0 1px 3px #000,0 0 8px #000;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.pm-piece-la.non{box-shadow:0 4px 0 #6b4a52}.pm-piece-la.non .fond{filter:brightness(.16) saturate(.5)}.pm-piece-la.non .sol{background:#1a1022;border-color:#3b2a47}
.pm-piece-la.non:after{content:"";position:absolute;inset:0;background:radial-gradient(circle at 50% 42%,#a87ae6b0,#0000 66%)}.pm-piece-la.non .lui{z-index:1;filter:brightness(0)}.pm-piece-la.non b{color:#ffffffd9}
.pm-piece-la.ici:before{content:"";position:absolute;inset:0;z-index:3;border:3px solid #ffe27a;border-radius:11px 11px 3px 3px}
.pm-piece-la.chantier{background:#1d3a6b linear-gradient(#ffffff1c 1px,#0000 1px) 0 0/17px 17px;background-image:linear-gradient(#ffffff1c 1px,#0000 1px),linear-gradient(90deg,#ffffff1c 1px,#0000 1px);box-shadow:0 4px 0 #6b4a52}
.pm-piece-la.chantier .lui{filter:brightness(0) invert(1) opacity(.24)}
.pm-piece-la .plus{position:absolute;z-index:2;left:50%;top:41%;transform:translate(-50%,-50%);width:50px;height:50px;border-radius:50%;background:#ffe27a;color:#1c1026;display:grid;place-items:center;box-shadow:0 4px 14px #0007}
.pm-piece-la.nait{animation:pm-allume 1.1s steps(1) both}.pm-piece-la.nait .lui{animation:pm-tombe .7s cubic-bezier(.3,1.5,.5,1) .9s both}
@keyframes pm-allume{0%,20%,34%,60%{filter:brightness(.12)}12%,28%,48%{filter:brightness(1.5)}72%{filter:none}}
@keyframes pm-tombe{from{transform:translate(-50%,-130%)}}
.pm-rangee-la{display:flex;gap:9px;overflow-x:auto;scrollbar-width:none;margin:0 -16px;padding:3px 16px 6px}.pm-rangee-la::-webkit-scrollbar{display:none}
.pm-rangee-la .pm-piece-la{flex:none;width:96px;height:132px;box-shadow:none}.pm-rangee-la b{font-size:13px}
.pm-c.plein:has(>.pm-im){max-width:none;background:#0c1022;padding-bottom:0}
.pm-c:has(>.pm-im) .pm-haut{justify-content:space-between;gap:10px}
.pm h1.pm-im-titre{color:#fff;font:800 23px/1.1 var(--pm-texte),sans-serif;text-shadow:0 2px 10px #000a;white-space:nowrap}
.pm-im-credits{min-height:44px;border:0;border-radius:99px;padding:0 15px;background:#ffe27a;color:#1c1026;font:800 15px var(--pm-texte),sans-serif;white-space:nowrap;cursor:pointer}
.pm-im{position:relative;flex:1;display:flex;flex-direction:column;margin:0 -16px}
.pm-im .toit{position:relative;flex:none;height:clamp(286px,37vh,390px);--l:78%;--t:41%;background:url(/mini/matin/ny.jpg) 50% 79%/max(100%,460px) auto #0c1022;overflow:hidden}
.pm-im .toit:before{content:"";position:absolute;inset:0;background:linear-gradient(#0c1022cc,#0c102200 34%)}
.pm-im .toit .pm-bulle{bottom:calc(100% - var(--l) + var(--t) + 14px);background:#ffe27a;animation:pm-dit .35s cubic-bezier(.3,1.6,.5,1) .2s both}@keyframes pm-dit{from{transform:translateX(-50%) scale(.5);opacity:0}}
.pm-im .enseigne{position:absolute;z-index:2;left:16px;bottom:9px;font:400 25px/1 var(--pm-bd),sans-serif;letter-spacing:.06em;color:#ffe9a6;text-shadow:0 0 8px #ffb84d,0 0 22px #ff8a3d;white-space:nowrap}
.pm-im .murs{position:relative;flex:1;padding:14px 12px calc(104px + env(safe-area-inset-bottom));background:#38222f repeating-linear-gradient(#0000 0 11px,#0000002e 11px 12px);box-shadow:inset 0 14px 18px -10px #000a}
.pm-im .rappel{width:100%;margin-bottom:14px}
.pm-im .etage+.etage{margin-top:18px}
.pm.pm .pm-im .etage h2{font:400 20px/1 var(--pm-bd),sans-serif;letter-spacing:.05em;color:#ffffffc9;padding:0 3px 8px;display:flex;justify-content:space-between}.pm.pm .pm-im .etage.plein h2{color:#8dffc9;text-shadow:0 0 10px #22e08a}
.pm-im .pieces{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:9px}
.pm-confettis{position:fixed;left:50%;top:50%;z-index:9;pointer-events:none}.pm-confettis i{position:absolute;width:9px;height:14px;animation:pm-eclate 1.4s cubic-bezier(.1,.7,.4,1) 1.1s both}@keyframes pm-eclate{from{opacity:1}to{transform:translate(var(--dx),var(--dy)) rotate(500deg);opacity:0}}
.pm-de-pres{display:contents}.pm-de-pres .pm-cr{animation:pm-entre .42s cubic-bezier(.3,.9,.3,1)}@keyframes pm-entre{from{clip-path:var(--clip)}to{clip-path:inset(0)}}
.pm-de-pres .suite svg{transform:scaleX(-1)}.pm-de-pres .pm-cr-rangee>.pm-cr-btn{padding:8px 12px}
.pm-changer{position:absolute;z-index:6;left:10px;bottom:8px;min-height:44px;border-radius:99px;padding:0 14px 0 11px;display:flex;align-items:center;gap:7px;color:#fff;cursor:pointer;font:800 14px var(--pm-texte),sans-serif}
.pm-essai-la{position:relative;z-index:5;flex:none;margin:0 -16px;padding:18px 16px calc(18px + env(safe-area-inset-bottom));border-radius:28px 28px 0 0;background:#1d1229f5;border-top:1px solid #ffffff2e;display:grid;gap:14px}
.pm-essai-la div{display:grid;grid-template-columns:1fr 2fr;gap:9px}.pm-essai-la .pm-pilule{min-height:54px;padding:0 12px}
@media(max-width:899px){.pm-c.tchat.liste .pm-mur h1{align-self:flex-start}}
@media(max-height:700px){.pm-im .pm-piece-la{height:158px}}
@media(min-width:700px){.pm-im .pieces.quatre{--n:4!important}.pm-im .murs{width:min(100% - 60px,900px);margin:0 auto;padding:18px 18px 110px;border-inline:8px solid #24141d}.pm-im .pieces{gap:14px}.pm-im .pm-piece-la{height:230px}.pm-im .pm-piece-la b{font-size:16px}
.pm-im .toit{height:46vh;background-size:cover;background-position:50% 76%}.pm-im .enseigne{font-size:34px;left:max(34px,50% - 430px)}.pm-c:has(>.pm-im) .pm-haut{left:max(30px,50% - 440px);right:max(30px,50% - 440px)}.pm-essai-la{margin:0;border-radius:28px;margin-bottom:18px;border:1px solid #ffffff2e}}
@media(prefers-reduced-motion:reduce){.pm-piece-la.nait,.pm-piece-la.nait .lui,.pm-de-pres .pm-cr,.pm-im .toit .pm-bulle{animation:none}.pm-confettis{display:none}}
`;
