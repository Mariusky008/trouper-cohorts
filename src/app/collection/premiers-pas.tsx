"use client";

/**
 * 👣 LES PREMIERS PAS, DANS L'APPLI (`lib/direct/premiers-pas.ts` ; `docs/univers/premiers-pas.md`) : ce que chaque
 * écran demande avant de montrer une fonction (`useDebloque("pancarte")`).
 *
 * Le serveur dit où en est quelqu'un en ouvrant la page. Un nouveau venu, lui, n'a pas encore de compte quand la page
 * s'ouvre : sa figurine se fait sans recharger. Pour lui seul (le serveur ne le connaissait pas), le jour noté sur ce
 * téléphone à « C'est moi ! » (`CLE_INSCRIT_LE`) fait foi : s'il est d'aujourd'hui, c'est son premier jour.
 */
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { debloque, type EtatPremiersPas, type FonctionPremiersPas } from "@/lib/direct/premiers-pas";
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
