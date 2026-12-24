/**
 * 🔗 L'image que montre un lien dans WhatsApp : une surprise floutée (`?s=`, jamais la scène), un Mini-moi envoyé à un ami
 * (`?l=`), nos pages (`?x=`), ou le lien d'une personne ou d'un commerce (`?m=`, `?place=`, `?employe=`, `?guest=`, `?avis=`,
 * `?message=` ; `lib/og/partage-serveur.ts`). Un lien qui ne mène plus nulle part montre l'image de l'accueil.
 */
import { createAdminClient } from "@/lib/supabase/admin";
import { miniAllumee } from "@/lib/direct/mini-clikme";
import { apercuLettre } from "@/lib/direct/mini-lettres-serveur";
import { apercuSurprise } from "@/lib/direct/mini-amis-serveur";

import { apercuLeger } from "@/lib/og/apercu-leger";
import { APERCUS_FIXES, apercuDUnLien, apercuFixe } from "@/lib/og/partage-serveur";
import { imageDePartage } from "@/lib/og/scene-partage";

const SORTES = ["m", "place", "employe", "guest", "avis", "message"];

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const lettre = q.get("l");
  const sorte = SORTES.find((k) => q.get(k));
  const x0 = APERCUS_FIXES.find((k) => k === q.get("x"));
  if (sorte || x0) {
    const scene = sorte ? await apercuDUnLien(createAdminClient(), sorte, q.get(sorte)!).catch(() => null) : null;
    const image = await apercuLeger(await imageDePartage(scene ?? apercuFixe(x0 ?? "accueil")), 84);
    // (celui d'une personne ne reste pas au bord du réseau)
    if (sorte) image.headers.set("cache-control", "private, max-age=3600");
    image.headers.set("x-robots-tag", "noindex");
    return image;
  }
  const supabase = createAdminClient();
  const x = !miniAllumee() ? null : lettre ? await apercuLettre(supabase, lettre) : await apercuSurprise(supabase, q.get("s") ?? "");
  if (!x) return new Response("Introuvable", { status: 404 });
  return new Response(new Uint8Array(x.image), { headers: { "content-type": "image/jpeg", "x-robots-tag": "noindex", "cache-control": "public, max-age=3600" } });
}
