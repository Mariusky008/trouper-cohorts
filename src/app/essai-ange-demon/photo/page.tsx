// 😇😈 L'ESSAI « L'ANGE ET LE DÉMON SUR TA PHOTO » (15 décembre 2026 ; maquette « balcon » validée par le propriétaire,
// qui a choisi de commencer par la photo : https://claude.ai/artifact/2GLVdVboJnJwGbQbfa2QSa). Une page d'essai, liée de
// nulle part, à ouvrir sur un vrai téléphone : choisir ou prendre une photo, l'ange et le démon s'assoient sur son bord bas,
// on pose une question, l'IA regarde la photo et écrit leurs deux répliques (bulles BD, jamais de voix), puis on en fait un
// petit clip à partager.
//
// La photo et la question partent au serveur (`/api/direct/ange-demon-photo`), rien n'y est gardé. Le clip reste dans le
// téléphone. Les rushes assis (calme, bouche ouverte) sont ceux du 15 décembre (Kilian et Élodie), dans `public/collection/ange-demon/essai/`.
import type { Metadata } from "next";
import { EssaiPhoto } from "./essai-photo";

export const metadata: Metadata = { title: "L’ange et le démon sur ta photo — essai", robots: { index: false, follow: false } };

export default function PageEssaiPhoto() {
  return <EssaiPhoto />;
}
