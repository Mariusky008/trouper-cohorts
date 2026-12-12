/**
 * 🧭 LE MENU À 4, LOT L3 (`docs/univers/menu-a-4.md`) : UN SEUL LIEN. « ＋ Ajouter un proche », partout (vos
 * conversations, le carnet des proches, Mes bandes), envoie le lien de ma table (`/bande/<id>`, créée au premier
 * besoin) : qui l'ouvre devient mon proche réciproque et s'assoit à ma table s'il reste une place. L'ancien lien
 * (`/collection?proche=<clé>`) ne sert plus qu'en secours (pas de réseau), et ceux déjà envoyés marchent toujours.
 */
import { lienDeBandeAmis } from "@/lib/direct/mes-bandes";

let enCours: Promise<string | null> | null = null;
/** Le lien de ma table (null : pas de réponse ; l'appelant se rabat sur l'ancien lien). */
export function lienAjouterUnProche(): Promise<string | null> {
  if (!enCours)
    enCours = fetch("/api/direct/bande-amis", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "creer" }) })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { bande?: { id?: string } } | null) => (j?.bande?.id ? lienDeBandeAmis(window.location.origin, j.bande.id) : null))
      .catch(() => null)
      .then((x) => {
        // (une panne se réessaie au prochain toucher)
        if (!x) enCours = null;
        return x;
      });
  return enCours;
}
