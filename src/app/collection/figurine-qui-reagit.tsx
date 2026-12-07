"use client";
/**
 * ✨ (lot R6) SA VRAIE FIGURINE, QUI RÉAGIT : son corps entier et la tête qui change (`FigurineVivanteVue`, ses
 * expressions fabriquées), là où l'on choisit ses passions et ses camps. Tant que ses expressions ne sont pas prêtes (juste
 * après sa naissance, par exemple), son image entière, comme avant. Maquette validée le 5 décembre 2026,
 * https://claude.ai/artifact/SNsVfsb5xFXwCPd457v7cT#r6.
 */
import { useEffect, useState } from "react";
import { FigurineVivanteVue } from "@/app/univers/visage/figurine-vivante";
import type { ExpressionFigurine, FigurineVivante } from "@/lib/direct/expressions-figurine";
import type { IdTheme } from "@/lib/direct/decouvrir";

/** Sa figurine vivante (une fois) ; `null` tant qu'elle n'est pas prête, ou sans réseau. */
export function useMaVivante(): FigurineVivante | null {
  const [v, setV] = useState<FigurineVivante | null>(null);
  useEffect(() => {
    let fini = false;
    void fetch("/api/direct/mon-double", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { vivante?: FigurineVivante | null } | null) => !fini && j?.vivante?.corps && setV(j.vivante))
      .catch(() => undefined);
    return () => {
      fini = true;
    };
  }, []);
  return v;
}

/** La tête qu'elle fait à chaque thème choisi (sa phrase va avec, `PHRASES_FIGURINE_CHOISIT.reactions`). */
export const TETE_DU_THEME: Partial<Record<IdTheme, ExpressionFigurine>> = {
  humour: "rire",
  foot: "surprise",
  tele: "bof",
  influ: "bof",
  musique: "sourire",
  societe: "reflechi",
  series: "surprise",
  jeux: "grimace",
  manga: "sourire",
  mode: "bof",
  cuisine: "rire",
  sciences: "surprise",
  livres: "reflechi",
  animaux: "sourire",
  revisions: "reflechi",
  parents: "sourire",
};

/** Sa figurine : vivante si elle l'est (la tête `e`), sinon son image ; rien sans l'une ni l'autre. */
export function FigurineQuiReagit({ vivante, image, e, hauteur }: { vivante: FigurineVivante | null; image: string | null; e: ExpressionFigurine | null; hauteur: number }) {
  if (vivante) return <FigurineVivanteVue v={vivante} hauteur={hauteur} e={e} />;
  // eslint-disable-next-line @next/next/no-img-element
  return image ? <img src={image} alt="" draggable={false} style={{ height: hauteur, width: "auto" }} data-figee /> : null;
}
