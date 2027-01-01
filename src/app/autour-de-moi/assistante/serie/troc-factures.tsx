"use client";

/** 📄 « MES FACTURES » DU TROC, dans ClikMe Pro : le panneau de l'échange d'octobre 2026 tel quel (`../echanges-factures.tsx`), avec ses couleurs à lui. Chargé seulement quand on l'ouvre. */
import { StylesEchanges } from "../echanges-comptoir";
import { PanneauFactures, type ReponseFactures } from "../echanges-factures";
import { StylesVille } from "../echanges-ville";

export default function FacturesDuTroc({ agir, onFermer }: { agir: (action: string, plus?: Record<string, unknown>) => Promise<unknown>; onFermer: () => void }) {
  return (
    <div className="tr-factures">
      <style>{`.tr-factures{--fond:#0d0a1a;--nappe:#1c1533;--nappe2:#2a2049;--creme:#f6f2ff;--gris:#b9b0d6;--ambre:#ffc83d;--rose:#e0287a;--trait:#3a2e63;text-align:left}
.tr-factures .cz-go{width:100%;min-height:54px;border:0;border-radius:16px;font-weight:900;font-size:17px;color:#fff;background:linear-gradient(90deg,#7c4df0,#e0287a)}
.tr-factures .cz-go:disabled{opacity:.45}.tr-factures .cz-lien{border:0;background:none;color:var(--ambre);font-weight:800;min-height:44px}`}</style>
      <StylesEchanges />
      <StylesVille />
      <PanneauFactures charger={() => agir("factures") as Promise<ReponseFactures>} enregistrer={(infos) => agir("facturation", { ...infos }) as Promise<ReponseFactures>} onFermer={onFermer} />
    </div>
  );
}
