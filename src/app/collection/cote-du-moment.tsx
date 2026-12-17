"use client";
/**
 * 😇😈 (lot AD4 de `docs/univers/ange-demon.md`, maquette validée le 17 décembre 2026 :
 * https://claude.ai/artifact/7JjUvsixQnbGKM7iuczBGg) dans le grand moment de la salle, la réaction faite par son ange ou
 * son démon : son rush « bouche ouverte » (calme s'il n'est pas fait), détouré, et le cri de la réaction en lettres BD qui
 * sortent de sa bouche. Jamais de voix.
 */
import { RushEnBoucle } from "@/app/univers/visage/figurine-vivante";
import type { RushDUnCote } from "@/lib/direct/reactions-video";
import { LettresBD, type CoteBD } from "./lettres-bd";

/** (les rushes sont cadrés en 9:16, la bouche au milieu, au tiers haut) */
const RATIO = 9 / 16;
const BOUCHE = 0.3;

export function CoteDuMoment({ rush, h, texte, cote }: { rush: RushDUnCote; h: number; texte: string; cote: CoteBD }) {
  const w = Math.round(h * RATIO);
  return (
    <span style={{ position: "relative", display: "block", width: w, height: h }} data-cote-moment={cote}>
      <RushEnBoucle r={rush.bouche ?? rush.calme} fond="transparent" style={{ width: "100%", height: "100%" }} />
      {texte && <LettresBD texte={texte} cote={cote} bouche={{ x: w / 2, y: h * BOUCHE }} largeurParent={w} libre />}
    </span>
  );
}
