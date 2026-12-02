"use client";

/**
 * ⬅️ « RETOUR » FERME CE QUI EST OUVERT (S4, priorité 3 de l'audit Collection du 2 décembre 2026 : « avec la feuille
 * "Ajouter chez moi" ouverte, Retour change d'onglet derrière mais laisse la feuille ouverte ; dans un salon, Retour
 * fait sortir de l'appli. Sur Android, c'est le geste le plus utilisé »).
 *
 * Ce qui s'ouvre par-dessus (une feuille, la salle d'une vidéo en plein écran, une conversation, Activité) prend une page
 * d'historique, à la même adresse : « Retour » (le bouton d'Android, le geste de l'iPhone, celui du navigateur) ferme ce
 * qui est au-dessus, et seulement lui. Fermé d'un toucher (✕, le fond, Échap), la page d'historique s'en va aussi.
 *
 * Une seule écoute de `popstate` pour toute l'appli : une pile, le dernier ouvert en haut.
 */
import { useEffect, useRef } from "react";

type Ouvert = { id: number; fermer: () => void };
const pile: Ouvert[] = [];
let suivant = 1;
/** (nos propres `history.back()`, après une fermeture d'un toucher : le `popstate` qui suit ne ferme rien) */
let aIgnorer = 0;
let ecoute = false;

function surRetour() {
  if (aIgnorer > 0) {
    aIgnorer--;
    return;
  }
  pile.pop()?.fermer();
}

const marque = () => (window.history.state as { clikmeOuvert?: number } | null)?.clikmeOuvert;

/** `ouvert` : ce qui est par-dessus est ouvert ; `fermer` : le fermer (appelé par « Retour »). */
export function useRetourFerme(ouvert: boolean, fermer: () => void): void {
  const fermerRef = useRef(fermer);
  useEffect(() => {
    fermerRef.current = fermer;
  }, [fermer]);
  useEffect(() => {
    if (!ouvert || typeof window === "undefined") return;
    if (!ecoute) {
      window.addEventListener("popstate", surRetour);
      ecoute = true;
    }
    const id = suivant++;
    try {
      window.history.pushState({ ...((window.history.state as object | null) ?? {}), clikmeOuvert: id }, "", window.location.href);
    } catch {
      return;
    }
    const entree: Ouvert = { id, fermer: () => fermerRef.current() };
    pile.push(entree);
    return () => {
      const i = pile.indexOf(entree);
      // (fermé par « Retour » : déjà sorti de la pile, la page d'historique déjà partie)
      if (i < 0) return;
      pile.splice(i, 1);
      // (fermé d'un toucher : sa page d'historique s'en va — seulement si elle est encore en haut ; un onglet ouvert
      // entre-temps a poussé la sienne, qu'on ne défait pas)
      if (marque() === id) {
        aIgnorer++;
        window.history.back();
      }
    };
  }, [ouvert]);
}
