// 😇😈 L'ESSAI « L'ANGE ET LE DÉMON SUR TON ÉPAULE », étape 1 (`docs/univers/ange-demon.md` § 7, décidée par le
// propriétaire le 14 décembre 2026 : « c'est parti »). Une page d'essai, liée de nulle part, à ouvrir sur un vrai téléphone :
// la caméra en selfie, l'ange ou le démon assis sur l'épaule choisie qui suit les mouvements, le revers de main qui le
// chasse, le cadrage, le passage à la caméra arrière (il vole dans un coin) et l'enregistrement du tout, avec le son.
//
// Aucune IA, aucun envoi : le corps est lu dans le téléphone (MediaPipe), la vidéo reste dans le téléphone. Les rushes sont
// ceux de l'essai du 14 décembre (Kilian et Élodie), dans `public/collection/ange-demon/essai/`.
import type { Metadata } from "next";
import { EssaiAngeDemon } from "./essai";

export const metadata: Metadata = { title: "L’ange et le démon — essai", robots: { index: false, follow: false } };

export default function PageEssaiAngeDemon() {
  return <EssaiAngeDemon />;
}
