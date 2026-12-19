/**
 * 🖼️ LA FIGURINE D'UN HÔTE, POUR UN APERÇU (WhatsApp) OU UNE PAGE SANS COMPTE — lue par nous, passée en PNG.
 * (Sortie de l'aperçu de la bande-annonce, lot AM2, pour servir aussi au partage d'un post, lots AM6 et AM7.)
 *
 * Sa figurine est une adresse de notre stockage (`/api/direct/salon/fichier/<nom>`), une adresse signée, ou une image
 * en `data:`. Au moindre souci : rien.
 *
 * FICHIER SERVEUR.
 */
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { telecharger } from "@/lib/direct/ma-figurine-serveur";
import { NOM_FICHIER_SALON, cheminFichierSalon } from "@/lib/direct/salon-fichiers-serveur";

type Supabase = ReturnType<typeof createAdminClient>;

/** Sa figurine en PNG, `hauteur` points au plus. */
export async function octetsDeFigurine(supabase: Supabase, src: string | null, hauteur = 440): Promise<Buffer | null> {
  if (!src) return null;
  try {
    let octets: Buffer | null = null;
    const nom = src.match(/\/api\/direct\/salon\/fichier\/([^/?#]+)/)?.[1];
    if (nom) octets = NOM_FICHIER_SALON.test(nom) ? await telecharger(supabase, cheminFichierSalon(nom)) : null;
    else if (/^https?:\/\//.test(src)) {
      const r = await fetch(src, { signal: AbortSignal.timeout(4000) });
      octets = r.ok ? Buffer.from(await r.arrayBuffer()) : null;
    } else {
      const m = src.match(/^data:image\/(?:png|jpeg|webp);base64,(.+)$/);
      if (m) octets = Buffer.from(m[1], "base64");
    }
    if (!octets) return null;
    return await sharp(octets).resize({ height: hauteur, withoutEnlargement: true }).png().toBuffer();
  } catch {
    return null;
  }
}

/** La même, en `data:image/png` (pour `ImageResponse`). */
export async function figurinePourApercu(supabase: Supabase, src: string | null, hauteur = 440): Promise<string | null> {
  if (src && (src.startsWith("data:image/png") || src.startsWith("data:image/jpeg"))) return src;
  const png = await octetsDeFigurine(supabase, src, hauteur);
  return png ? `data:image/png;base64,${png.toString("base64")}` : null;
}
