"use client";

/**
 * 👣 LES PREMIERS PAS, DANS L'APPLI (`lib/direct/premiers-pas.ts` ; `docs/univers/premiers-pas.md`) : ce que chaque
 * écran demande avant de montrer une fonction (`useDebloque("pancarte")`).
 *
 * Le serveur dit où en est quelqu'un en ouvrant la page. Un nouveau venu, lui, n'a pas encore de compte quand la page
 * s'ouvre : sa figurine se fait sans recharger. Pour lui seul (le serveur ne le connaissait pas), le jour noté sur ce
 * téléphone à « C'est moi ! » (`CLE_INSCRIT_LE`) fait foi : s'il est d'aujourd'hui, c'est son premier jour.
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { annonceDuJour, debloque, type EtatPremiersPas, type FonctionPremiersPas } from "@/lib/direct/premiers-pas";
import { CLE_INSCRIT_LE } from "@/lib/direct/rituel";

type Valeur = { allume: boolean; etat: EtatPremiersPas | null };
const Contexte = createContext<Valeur>({ allume: false, etat: null });

const jourParis = () => new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });

/** Le jour de l'inscription noté sur ce téléphone, s'il est d'aujourd'hui. */
function inscritAujourdhui(): boolean {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(CLE_INSCRIT_LE) === jourParis();
  } catch {
    return false;
  }
}

/**
 * `etat` : ce que le serveur a lu ; `compte` : a-t-il une figurine maintenant (elle peut venir d'être faite) ; `plus` : ce
 * que l'appli sait en plus (un proche, un duel, un moment gardé).
 */
export function PremiersPas({ allume, etat, compte, plus, children }: { allume: boolean; etat: EtatPremiersPas | null; compte: boolean | null; plus?: Omit<EtatPremiersPas, "jour">; children: ReactNode }) {
  const valeur = useMemo<Valeur>(() => {
    if (!allume) return { allume, etat: null };
    // (le serveur ne le connaissait pas à l'ouverture, et sa figurine vient d'être faite aujourd'hui : son premier jour)
    const base = etat ?? (compte && inscritAujourdhui() ? { jour: 1 } : null);
    return { allume, etat: base ? { ...base, ...plus } : null };
  }, [allume, etat, compte, plus]);
  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

/** Cette fonction se voit-elle, ici et maintenant ? */
export function useDebloque(f: FonctionPremiersPas): boolean {
  const { allume, etat } = useContext(Contexte);
  return debloque(f, etat, allume);
}

/** Où en est-il (`null` : tout se voit). */
export function useEtatPremiersPas(): EtatPremiersPas | null {
  const { allume, etat } = useContext(Contexte);
  return allume ? etat : null;
}

const CLE_ANNONCE = "clikme-premiers-pas-annonce";

/**
 * 🎉 (lot 5) Sa figurine annonce ce qui s'ouvre aujourd'hui (jour 2, 3, 7), en haut du fil. Un toucher la range pour de
 * bon (le jour rangé est noté sur ce téléphone).
 */
export function AnnonceDuJour({ figurine }: { figurine?: string | null }) {
  const etat = useEtatPremiersPas();
  const [vue, setVue] = useState<number | null>(null);
  useEffect(() => {
    let n = 0;
    try {
      n = Number(window.localStorage.getItem(CLE_ANNONCE)) || 0;
    } catch {
      n = 99; // (sans mémoire : pas de bulle, plutôt que la même chaque jour)
    }
    const t = window.setTimeout(() => setVue(n), 600);
    return () => window.clearTimeout(t);
  }, []);
  const a = vue == null ? null : annonceDuJour(etat, vue, true);
  if (!a) return null;
  const ranger = () => {
    setVue(a.jour);
    try {
      window.localStorage.setItem(CLE_ANNONCE, String(a.jour));
    } catch {
      /* rien */
    }
  };
  return (
    <button type="button" className="pp-annonce" data-annonce-du-jour={a.jour} onClick={ranger}>
      {figurine ? <img src={figurine} alt="" aria-hidden="true" /> : <i aria-hidden="true">🎉</i>}
      <span>
        <b>{a.titre}</b>
        {a.texte}
      </span>
      <small>OK</small>
      <style>{STYLES_ANNONCE}</style>
    </button>
  );
}

const STYLES_ANNONCE = `
.pp-annonce{position:relative;display:flex;align-items:center;gap:10px;align-self:stretch;margin:6px 12px 8px;padding:10px 12px;border:0;border-radius:18px;background:#FFF4E6;color:#120c09;font:inherit;font-size:13.5px;line-height:1.3;text-align:left;box-shadow:0 10px 26px rgba(0,0,0,.4);cursor:pointer;animation:pp-annonce .4s cubic-bezier(.2,1.4,.4,1) both}
.pp-annonce img{flex:none;width:52px;height:52px;object-fit:contain;animation:pp-saut 1.2s ease-in-out .4s 2}
.pp-annonce i{flex:none;font-size:30px;font-style:normal}
.pp-annonce span{flex:1;display:flex;flex-direction:column;gap:2px;font-weight:700}
.pp-annonce b{color:#FF2E9A;font-weight:900;font-size:12px;text-transform:uppercase;letter-spacing:.04em}
.pp-annonce small{flex:none;padding:6px 10px;border-radius:999px;background:#FF2E9A;color:#fff;font-weight:900;font-size:12px}
@keyframes pp-annonce{from{opacity:0;transform:translateY(-8px) scale(.96)}to{opacity:1;transform:none}}
@keyframes pp-saut{0%,100%{transform:none}30%{transform:translateY(-8px) rotate(-6deg)}60%{transform:translateY(0) rotate(4deg)}}
@media (prefers-reduced-motion:reduce){.pp-annonce,.pp-annonce img{animation:none}}
`;
