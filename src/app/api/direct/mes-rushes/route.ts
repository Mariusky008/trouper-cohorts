// 📤 (lot FJ5) Ses rushes tournés, pour envoyer sa figurine en « GIF » (fabriqué sur le téléphone, `figurine-gif.ts`).
// GET → { rushes: [{ cle, video, debut?, fin? }] } : seulement les siens, adresses signées un jour.
// 🛍️ (lot B3 de la boutique) avec, après les douze, ceux de ses packs achetés qui sont tournés.
// 📍 (« Ma vidéo » qui comprend la scène, lot L3) et ses six rushes du lieu ; `packs` : les clés de ses packs achetés (les
// autres portent un cadenas dans la rangée de ＋ Créer).
// 📍 (14 décembre 2026) `?lieu=1`, envoyé par « Ma vidéo » : ses rushes du lieu sont demandés la première fois, et la
// fabrique avance (au plus une fois toutes les 20 s).
// 🚶 (lot AB2) `?balade=1`, envoyé par « Une balade » : en plus, `balade` — les rushes de son ange et de son démon qui
// marchent, s'ils sont tournés (`ange-marche`, `ange-dos`, `demon-marche`, `demon-dos`) ; et (lot AB3) `bouches` : leurs
// images debout bouche grande ouverte, pour quand ils débarquent.
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { RUSHES, RUSHES_DES_PACKS, demanderLesRushesDuLieu, packsPayes, rushVu, rushesFaits } from "@/lib/direct/rushes-serveur";
import { avancerLaFabrique } from "@/lib/direct/boutique-serveur";
import { CLES_RUSHES_DU_LIEU } from "@/lib/direct/rushes-du-lieu";
import { mesBouchesBalade, mesRushesBalade } from "@/lib/direct/ange-demon-fabrique-serveur";

export const dynamic = "force-dynamic";
const sansCache = { "cache-control": "private, no-store" };

export async function GET(req: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ error: "Crée d’abord ton Mini-moi." }, { status: 403, headers: sansCache });
  if (new URL(req.url).searchParams.get("lieu") === "1") {
    const lieuFait = (await rushesFaits(supabase, moi.id, CLES_RUSHES_DU_LIEU).catch(() => [] as string[])).length === CLES_RUSHES_DU_LIEU.length;
    if (!lieuFait) {
      await demanderLesRushesDuLieu(supabase, moi.id).catch(() => false);
      await avancerLaFabrique(supabase, moi.id).catch(() => undefined);
    }
  }
  const payes = await packsPayes(supabase, moi.id).catch(() => [] as string[]);
  const desPacks = RUSHES_DES_PACKS.filter((r) => payes.some((p) => r.cle.startsWith(`${p}-`)));
  const faits = await rushesFaits(supabase, moi.id, [...RUSHES.map((r) => r.cle), ...CLES_RUSHES_DU_LIEU, ...desPacks.map((r) => r.cle)]).catch(() => [] as string[]);
  const rushes = (await Promise.all(faits.map(async (cle) => {
    const r = await rushVu(supabase, moi.id, cle).catch(() => null);
    return r ? { cle, ...r } : null;
  }))).filter((x): x is NonNullable<typeof x> => Boolean(x));
  const enBalade = new URL(req.url).searchParams.get("balade") === "1";
  const [balade, bouches] = enBalade ? await Promise.all([mesRushesBalade(supabase, moi.id).catch(() => []), mesBouchesBalade(supabase, moi.id).catch(() => ({}))]) : [null, null];
  return NextResponse.json({ ok: true, rushes, packs: payes, ...(balade ? { balade } : {}), ...(bouches ? { bouches } : {}) }, { headers: sansCache });
}
