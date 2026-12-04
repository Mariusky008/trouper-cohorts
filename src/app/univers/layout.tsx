// 👆 (4 décembre 2026) comme dans `/collection` : un bouton répond tout de suite au toucher (`collection/toucher.ts`).
import { ToucherBranche } from "../collection/toucher-branche";

export default function MiseEnPageUnivers({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ToucherBranche />
      {children}
    </>
  );
}
