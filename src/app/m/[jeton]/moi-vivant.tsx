"use client";

/**
 * 🌇 UNE PAGE QUI VIT (`docs/univers/album.md` § 10, maquette https://claude.ai/artifact/AtEB8yaM65N1eZU5aFwqaP, écrans 1, 2
 * et 12 à 14) : son Mini-moi assis dans le décor de son rôle, sa bulle au-dessus de la tête ; et « Qui joue ton rôle ? ».
 */
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { RushEnBoucle } from "@/app/univers/visage/figurine-vivante";
import { rolesMontres, costume, type CarnetPublic, type RoleMini } from "@/lib/direct/mini-clikme";
import { NUAGE, decorDe } from "@/lib/direct/mini-decors";
import { fondDuMonde, fondDuRole, type Monde } from "@/lib/direct/mini-monde";
import { ASSISE, ASSISE_REBORD } from "@/lib/direct/mini-scene";
import type { ViePublique } from "@/lib/direct/mini-vivant";
import { Cadenas, EcranMini } from "../ecrans";
import type { Effet } from "@/lib/direct/mini-gestes";
import type { CarteEnMain } from "../attraper";
import { Envol, RushDuGeste } from "../gestes";
import { Attentions, FondDuMonde, PetitMot } from "../monde";
import { ETATS } from "@/lib/direct/mini-scene-vivante";
import { Boule, DecorVivant, Toucher, cielVu, type SceneVivante } from "../scene-vivante";

/** 😆 Un geste filmé, joué une fois par lui (0) ou par celui d’à côté (1) ; `effet` : ce que l’autre reçoit, au même moment. */
export type GesteJoue = { id: string; clip: string; parleur: 0 | 1; image: string; effet?: { quoi: Effet; clip: string; image: string }; /** ce qu’il dit en le faisant */ dit?: string; /** il se tourne vers l’autre */ vers: boolean; fini: () => void };

/** Assis à côté : son ami, une silhouette (`ombre`), ou sa place, vide (`place-libre.tsx`). */
export type Voisin = { image: string; ombre?: boolean; place?: undefined } | { place: ReactNode; image?: undefined; ombre?: undefined };

/** Son ombre sur le rebord : sous lui, sur la pierre, et derrière ses jambes, sur le devant du muret. */
export const OmbreAssise = ({ hauteur }: { hauteur: number }) => <i className="pm-assise" aria-hidden="true" style={{ fontSize: hauteur, bottom: hauteur * (1 - ASSISE_REBORD) }} data-ombre-assise />;

/** Le décor : sa boucle muette, sur son image fixe (elle reste si la boucle ne part pas, ou si l'on demande moins d'animations). */
export function Decor({ role }: { role: RoleMini }) {
  const d = decorDe(role);
  return (
    <div className={role === "ange" ? "pm-decor ciel" : "pm-decor"} data-decor={role}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={d.image} alt="" />
      <video key={role} src={d.film} poster={d.image} autoPlay muted loop playsInline aria-hidden="true" />
    </div>
  );
}

type Part = { cle: string; clip: string; image: string; miroir: boolean; /** (ms) sa dernière image reste */ tient?: number; /** la hauteur libre au-dessus de ses pieds : au-delà, on recule */ place?: number; /** ✋ ce qu’il attrape */ carte?: CarteEnMain; devant?: boolean; dit?: string; coup?: { effet: Effet; part: "agit" | "subit"; relais: EventTarget }; fini: () => void };
/** Son image assise, et son geste par-dessus, le temps qu'il le joue. */
export function AvecGeste({ geste, hauteur, children }: { geste?: Part; hauteur: number; children: ReactNode }) {
  const [pret, setPret] = useState("");
  const [passe, setPasse] = useState("");
  const [touche, setTouche] = useState("");
  const revient = geste && passe === geste.cle;
  const { cle, coup } = geste ?? {};
  const choc = coup?.part === "subit" ? ({ recoit: "Splatch !", attrape: "Hop !", salue: "Bravo !", tombe: "", envol: "" } as const)[coup.effet] : "";
  const splatch = choc ? coup?.relais : null;
  useEffect(() => {
    if (!splatch || !cle) return;
    let t = 0;
    const parti = () => (t = window.setTimeout(() => setTouche(cle), 180));
    splatch.addEventListener("parti", parti);
    return () => {
      window.clearTimeout(t);
      splatch.removeEventListener("parti", parti);
    };
  }, [splatch, cle]);
  if (!geste) return <>{children}</>;
  const finir = () => {
    setPasse(geste.cle);
    geste.fini();
  };
  return (
    <span className={`pm-joue${pret === cle && !revient ? " la" : ""}${revient ? ` revient ${coup?.effet === "tombe" && coup.part === "subit" ? "remonte" : ""}` : ""}${coup?.part === "agit" || geste.devant ? " devant" : ""}`} data-joue-un-geste={cle}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={geste.image} alt="" style={{ height: hauteur }} />
      {revient ? null : (
        <RushDuGeste
          key={cle}
          src={geste.clip}
          hauteur={hauteur}
          place={geste.place}
          carte={geste.carte}
          miroir={geste.miroir}
          coup={coup}
          pret={() => setPret(geste.cle)}
          fini={() => (geste.tient ? void window.setTimeout(finir, geste.tient) : finir())}
        />
      )}
      {touche === cle && !revient ? (
        <>
          {coup?.effet === "salue" ? <i className="pm-projo">{Array.from({ length: 22 }, (_, k) => <i key={k} />)}</i> : null}
          <b className={`pm-splatch ${coup?.effet}`}>{choc}</b>
        </>
      ) : null}
      {geste.dit && pret === cle && !revient ? <span className="pm-bulle dite">{geste.dit}</span> : null}
    </span>
  );
}
/** Il vit : ses deux rushes posés pile sur son image (qui reste jusqu'à leur première image) ; sans eux, elle respire. */
export function Vivant({ image, alt, vie, parle, hauteur }: { image: string; alt: string; vie?: ViePublique; parle: boolean; hauteur: number }) {
  const [pret, setPret] = useState(false);
  const place: CSSProperties | undefined = vie && { position: "absolute", height: hauteur / vie.boite[3], width: ((hauteur / vie.boite[3]) * 9) / 16, left: (-vie.boite[0] * (hauteur / vie.boite[3]) * 9) / 16, top: (-vie.boite[1] * hauteur) / vie.boite[3] };
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={vie ? "" : "respire"} src={image} alt={alt} style={{ height: hauteur, opacity: vie && pret ? 0 : 1 }} data-au-bord />
      {vie
        ? (["ecoute", "parle"] as const).map((k) => (
            <RushEnBoucle key={k} r={{ video: vie[k], vert: true, marge: vie.marge }} fond="transparent" onPret={k === "ecoute" ? () => setPret(true) : undefined} style={{ ...place, opacity: pret && (k === "parle") === parle ? 1 : 0 }} />
          ))
        : null}
    </>
  );
}

/** La scène : le décor, un titre, sa bulle, et lui, assis au bord. `cache` : un costume encore fermé, sans son visage. */
export function SceneMoi({ role, image, alt = "Ton Mini-moi, assis", vie, dit, hauteur, titre, cache, voisin, fond, parleur, voix, geste, monde, film, vivant, children }: { /** 🎭 elle joue ce qui s’écrit (§ 35) */ vivant?: SceneVivante; /** 🎬 leur film, à la place de tout le reste (un geste ou une voix : la scène revient) */ film?: ReactNode; /** 🌤️ leur monde à deux : son fond remplace le décor du rôle, tous deux sur le nuage ; `null` : rien de posé encore */ monde?: Monde | null; /** 😆 */ geste?: GesteJoue; /** à la place de son décor (une photo) */ fond?: ReactNode; /** qui dit la bulle : lui (0), ou celui d'à côté (1) ; posé, ils ne bougent plus quand la bulle change de tête */ parleur?: 0 | 1; /** une vraie voix s'écoute : la bulle bat, sans mots */ voix?: boolean; voisin?: Voisin; role: RoleMini; image: string; alt?: string; vie?: ViePublique; dit: string; hauteur: number; titre?: ReactNode; cache?: boolean; children?: ReactNode }) {
  // (il parle le temps de lire sa bulle)
  const [dite, setDite] = useState("");
  useEffect(() => {
    const t = window.setTimeout(() => setDite(dit), Math.min(6000, 1400 + dit.length * 45));
    return () => window.clearTimeout(t);
  }, [dit]);
  // (🌤️ il a fini de parler : le petit mot accroché revient)
  const mot = monde?.mot && !voix && !geste && (!dit || dit === dite) ? monde.mot : "";
  const bulle = (dit || voix) && !geste && !mot ? (
    <div key={voix ? "voix" : dit} className={`${dit.length > 90 ? "pm-bulle longue" : "pm-bulle"}${voix ? " voix" : ""}`} data-bulle data-parleur={parleur ?? 0}>
      {voix ? [0, 1, 2, 3, 4].map((k) => <i key={k} />) : dit}
    </div>
  ) : null;
  // (à deux : c'est fini quand les deux ont fini ; `relais` les accorde)
  const id = geste?.id ?? "";
  const duo = useMemo(() => ({ id, relais: new EventTarget(), finis: new Set<number>() }), [id]);
  const vol = geste?.effet?.quoi === "envol" ? geste : null;
  const [envole, setEnvole] = useState("");
  const joue = (place: 0 | 1): Part | undefined => {
    const c = vivant?.clips[place];
    if (!geste && c) return { cle: c.id, clip: c.src, image: c.image, miroir: c.miroir, tient: c.tient, devant: c.miroir, fini: () => vivant.poser(place, null) };
    if (!geste || vol) return undefined;
    const effet = geste.effet?.clip ? geste.effet : null;
    const sien = geste.parleur === place;
    if (!sien && !effet) return undefined;
    const fini = () => {
      duo.finis.add(place);
      if (!effet) geste.fini();
      // (le temps qu'il remonte sur son nuage)
      else if (duo.finis.size === 2) window.setTimeout(geste.fini, 700);
    };
    return { cle: `${id}-${place}`, clip: sien ? geste.clip : effet!.clip, image: sien ? geste.image : effet!.image, devant: sien && geste.vers, dit: sien ? geste.dit : undefined, miroir: geste.parleur === 1 && geste.vers, coup: effet ? { effet: effet.quoi, part: sien ? "agit" : "subit", relais: duo.relais } : undefined, fini };
  };
  const parle = voix ? !parleur : dit !== dite && !parleur;
  const leur = fondDuMonde(vivant?.lieu || monde?.fond);
  // (dans le ciel, un nuage ; partout ailleurs, le rebord du lieu, la place d'un ami aussi)
  const surNuage = leur ? leur.sorte === "ciel" : role === "ange";
  const rebord = surNuage ? "" : (leur?.muret ?? decorDe(role).muret);
  // (ce qui pend sous l'arête : ses jambes ; l'ami, un peu plus petit, y a les genoux aussi, et la place vide reste sur la pierre)
  const pend = -Math.round(hauteur * (1 - (rebord ? ASSISE_REBORD : ASSISE)));
  const etat = vivant ? cielVu(vivant, surNuage, leur?.cle ?? "") : null;
  const duLieu = leur?.lumiere ?? decorDe(role).lumiere;
  const lumiere = !etat ? duLieu : surNuage ? `${ETATS[etat].lumiere.replace("none", "")} drop-shadow(0 4px 4px #0006)`.trim() : `${duLieu} ${ETATS[etat].lumiere.replace("none", "")}`.trim();
  const aCote = !rebord ? undefined : { marginBottom: Math.round(hauteur * (voisin?.place ? ASSISE - ASSISE_REBORD : 0.06 * (1 - ASSISE_REBORD))) };
  const aussi = voisin?.place ? null : voisin ? (
    <AvecGeste geste={joue(1)} hauteur={hauteur * 0.94}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={voisin.image} alt={voisin.ombre ? "Une place libre, à côté" : "Son ami, assis à côté"} style={{ height: hauteur * 0.94 }} />
    </AvecGeste>
  ) : null;
  if (film && !geste && !voix) return <section className="pm-bord decor">{film}</section>;
  return (
    <section className="pm-bord decor">
      {fond ?? (monde === undefined ? <Decor role={role} /> : <FondDuMonde cle={leur?.cle ?? ""} decor={<Decor role={role} />} />)}
      {/* (le devant du muret : ses jambes pendent devant la pierre, pas dans le vide) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {rebord ? <img key={rebord} className="pm-muret" src={rebord} alt="" style={etat ? { filter: ETATS[etat].lumiere } : undefined} data-rebord /> : null}
      {vivant ? <DecorVivant v={vivant} etat={etat} surNuage={surNuage} lieu={leur?.cle ?? fondDuRole(role)} /> : null}
      {titre}
      <div className="pm-pousse" />
      {monde ? <Attentions monde={monde} seul={!voisin} /> : null}
      {mot ? <PetitMot texte={mot} /> : null}
      <div className={surNuage ? "pm-pose vogue" : "pm-pose rebord"} style={{ marginBottom: pend }}>
        {surNuage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="pm-nuage" src={NUAGE} alt="" style={{ width: hauteur * (voisin?.place ? 2.2 : voisin ? 1.9 : 1.36), bottom: Math.round(hauteur * 0.3) - pend - Math.round(hauteur * (voisin?.place ? 0.68 : 0.62)), filter: surNuage && etat ? ETATS[etat].nuage : leur?.nuage }} />
        ) : null}
        <div className={`pm-duo${parleur === undefined ? "" : " fixe"}${vol && envole === id ? " envole" : ""}`}>
          {vol ? <Envol key={id} src={vol.clip} hauteur={hauteur} miroir={vol.parleur === 1} pret={() => setEnvole(id)} fini={vol.fini} /> : null}
          <div className="lui">
            {parleur ? null : bulle}
            <div key={`${role} ${image}`} className="pm-vivant" style={{ height: hauteur, filter: lumiere }} data-corps data-vivant={vie ? "rushes" : "image"}>
              {rebord ? <OmbreAssise hauteur={hauteur} /> : null}
              <AvecGeste geste={joue(0)} hauteur={hauteur}>
                <Vivant image={vol ? (vol.parleur === 0 ? vol.image : vol.effet!.image) : image} alt={alt} vie={cache ? undefined : vie} parle={parle} hauteur={hauteur} />
              </AvecGeste>
              {vivant && !geste ? <Toucher v={vivant} k={0} nom="Toucher ton Mini-moi" /> : null}
            </div>
          </div>
          {vivant && !geste && !monde?.objet ? <Boule v={vivant} bas={Math.round(hauteur * (1 - ASSISE_REBORD)) - 20} /> : null}
          {voisin ? (
            <div className={voisin.ombre ? "pm-voisin ombre" : "pm-voisin"} style={aCote} data-voisin={voisin.ombre || voisin.place ? "place-libre" : "la"}>
              {rebord && voisin.image && !voisin.ombre ? <OmbreAssise hauteur={hauteur * 0.94} /> : null}
              {parleur ? bulle : null}
              {voisin.place ?? (vivant && !voisin.ombre ? <span className="pm-lumiere" style={{ filter: lumiere }} data-corps>{aussi}</span> : aussi)}
              {vivant?.deux && !geste ? <Toucher v={vivant} k={1} nom="Toucher son Mini-moi" /> : null}
              {voisin.ombre ? <b aria-hidden="true">?</b> : null}
            </div>
          ) : null}
        </div>
      </div>
      {children}
    </section>
  );
}

const DIT: Record<RoleMini, string> = { normal: "Tout simplement moi.", ange: "J’ai rien fait, promis.", demon: "C’était mon idée.", heros: "J’arrive !", super: "Montre-moi un message.", detective: "Je sais tout.", showman: "Mon public m’attend.", vieux: "De mon temps, c’était mieux !", bebe: "OUIIIN !", zombie: "Cafééé…", diva: "Je ne m’en remets pas." };

/** (2, 12 à 14) « Qui joue ton rôle ? » : chacun arrive avec son décor ; un cadenas montre le sien avant de s'ouvrir. */
export function ChoisirQuiJoue({ c, attente, erreur, retour, choisir, ouvrir }: { c: CarnetPublic; attente: string; erreur: string; retour: () => void; choisir: (r: RoleMini) => void; ouvrir: (r: RoleMini) => void }) {
  const [vu, setVu] = useState<RoleMini>(c.role);
  const sien = c.roles.find((r) => r.cle === vu);
  return (
    <EcranMini retour={retour} attente={attente} erreur={erreur} plein decor={vu}>
      <SceneMoi role={vu} image={sien?.image ?? costume(vu)} vie={c.vies.find((v) => v.role === vu)} cache={!sien} dit={sien ? DIT[vu] : "Débloque-moi !"} hauteur={226} />
      <h1 className="pm-sous-lui">Qui joue ton rôle ?</h1>
      <div className="pm-qui">
        {rolesMontres(c.roles.map((r) => r.cle)).map((r) => {
          const o = c.roles.find((x) => x.cle === r.cle);
          return (
            <button
              key={r.cle}
              type="button"
              aria-pressed={vu === r.cle}
              aria-label={o ? r.nom : `${r.nom}, fermé`}
              onClick={() => {
                setVu(r.cle);
                if (o && r.cle !== c.role) choisir(r.cle);
              }}
              data-qui={r.cle}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={o?.image ?? costume(r.cle)} alt="" className={o ? "" : "ferme"} />
              <span>{r.nom.replace(/^Mon /, "")}</span>
              {o ? null : <Cadenas />}
            </button>
          );
        })}
      </div>
      <div className="pm-pousse" />
      {sien ? (
        <button type="button" className="pm-btn pm-jaune" onClick={retour} data-c-est-moi>
          C’est moi !
        </button>
      ) : (
        <button type="button" className="pm-btn" onClick={() => ouvrir(vu)} data-debloquer>
          L’ouvrir
        </button>
      )}
    </EcranMini>
  );
}
