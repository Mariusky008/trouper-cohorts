// 📤 (lot FJ5) Ses rushes tournés, pour envoyer sa figurine en « GIF » (fabriqué sur le téléphone, `figurine-gif.ts`).
// GET → { rushes: [{ cle, video, debut?, fin? }] } : seulement les siens, adresses signées un jour.
// 🛍️ (lot B3 de la boutique) avec, après les douze, ceux de ses packs achetés qui sont tournés.
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { RUSHES, RUSHES_DES_PACKS, packsPayes, rushVu, rushesFaits } from "@/lib/direct/rushes-serveur";

export const dynamic = "force-dynamic";
const sansCache = { "cache-control": "private, no-store" };

export async function GET() {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ error: "Crée d’abord ta figurine." }, { status: 403, headers: sansCache });
  const payes = await packsPayes(supabase, moi.id).catch(() => [] as string[]);
  const desPacks = RUSHES_DES_PACKS.filter((r) => payes.some((p) => r.cle.startsWith(`${p}-`)));
  const faits = await rushesFaits(supabase, moi.id, [...RUSHES, ...desPacks].map((r) => r.cle)).catch(() => [] as string[]);
  const rushes = (await Promise.all(faits.map(async (cle) => {
    const r = await rushVu(supabase, moi.id, cle).catch(() => null);
    return r ? { cle, ...r } : null;
  }))).filter((x): x is NonNullable<typeof x> => Boolean(x));
  return NextResponse.json({ ok: true, rushes }, { headers: sansCache });
}
