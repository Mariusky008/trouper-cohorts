// 👆 (4 décembre 2026, « on rappuie plusieurs fois parce qu'on pense que ça n'a pas marché ») sur toutes les pages de
// l'appli, un bouton s'éclaire dès qu'on le touche et reste « en cours » jusqu'à la réponse du serveur (`toucher.ts`).
import { ToucherBranche } from "./toucher-branche";

export default function MiseEnPageCollection({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ToucherBranche />
      {children}
    </>
  );
}
