"use client";

/**
 * 📸 Le selfie de la nouvelle appli : le bouton qui l'ouvre, et sa place sur le téléphone. Avant de payer son premier Mini-moi,
 * il ne quitte pas le téléphone ; une fois le Mini-moi fait, on l'efface.
 */
import { useRef } from "react";
import { reduireImage } from "@/lib/direct/reduire-image";
import { Trace } from "./ecrans";

const CLE = "clikme-mini-selfie";
export const selfieGarde = (): string => {
  try {
    return window.localStorage.getItem(CLE) ?? "";
  } catch {
    return "";
  }
};
export const garderSelfie = (image: string) => {
  try {
    if (image) window.localStorage.setItem(CLE, image);
    else window.localStorage.removeItem(CLE);
  } catch {
    /* (on le lui redemandera) */
  }
};

export function MonSelfie({ selfie, choisi, rate }: { selfie: string; choisi: (image: string) => void; rate: (mot: string) => void }) {
  const entree = useRef<HTMLInputElement | null>(null);
  return (
    <>
      <button type="button" className="pm-selfie" onClick={() => entree.current?.click()} style={selfie ? { backgroundImage: `url(${selfie})`, borderStyle: "solid" } : undefined} aria-label={selfie ? "Reprendre mon selfie" : "Mon selfie"} data-mon-selfie>
        {selfie ? null : (
          <>
            <Trace t="moi" taille={56} />
            <span>Mon selfie</span>
          </>
        )}
      </button>
      <input
        ref={entree}
        type="file"
        accept="image/*"
        capture="user"
        hidden
        onChange={(e) => {
          const fichier = e.target.files?.[0];
          e.target.value = "";
          if (fichier)
            void reduireImage(fichier, 1200, 0.88).then(
              (i) => {
                rate("");
                choisi(i);
              },
              () => rate("Cette photo ne s’ouvre pas. Essaie une autre."),
            );
        }}
        data-fichier-selfie
      />
    </>
  );
}
