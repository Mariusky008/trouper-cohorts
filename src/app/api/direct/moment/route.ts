// 📸 ENVOYER LE MOMENT (les grands moments, lot R3 ; `lib/direct/moment-partage.ts`) — le sien seulement (le cookie
// d'habitant).
//
// POST { video, titre, t, e, mot? } → { moment, image, lien } : l'image story de mon grand moment, fabriquée et gardée ;
// son adresse (`/moment/<id>`). Sans compte : 401 ; sans figurine : 404 ; plus de vingt aujourd'hui : 429.
// ⚡ (audit UX, lot 4) pendant mon grand moment :
// POST { video, titre, t, e, mot?, preparer: true } → { brouillon } : la même image, préparée, montrée à personne.
// POST { garder: <id> }                            → { moment, image, lien } : « Envoyer ta réaction » la garde ; 404 :
//                                                    elle n'est plus là (le téléphone la refait comme avant).
// 📸 (« Mon Moment », M3) un moment envoyé : son aperçu du lien (« Et toi ? ») se fait juste après la réponse, avant
// que WhatsApp ne vienne le chercher.
import { NextResponse, after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { creerMoment, garderMoment, preparerApercuMoment } from "@/lib/direct/moment-partage-serveur";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const sansCache = { "cache-control": "private, no-store" };

export async function POST(req: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ error: "Crée d’abord ton Mini-moi sur ce téléphone." }, { status: 401, headers: sansCache });
  const p = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const origine = new URL(req.url).origin;
  const r = p.garder !== undefined ? await garderMoment(supabase, moi, p.garder, origine) : await creerMoment(supabase, moi, p, origine, { brouillon: p.preparer === true });
  if (r.error !== undefined) return NextResponse.json({ error: r.error }, { status: r.statut, headers: sansCache });
  if (p.preparer === true && p.garder === undefined) return NextResponse.json({ ok: true, brouillon: r.moment.id }, { headers: sansCache });
  const envoye = r.moment;
  // (🔁 30 novembre 2026, le soir, le propriétaire : WhatsApp montrait le logo de ClikMe sous le lien, pas la carte — elle
  // se faisait après la réponse, et WhatsApp venait la chercher avant qu'elle soit prête (puis s'en souvient). Elle se fait
  // maintenant avant que le lien parte, quatre secondes au plus ; plus longue, elle finit juste après)
  const carte = preparerApercuMoment(supabase, envoye.id, envoye).catch((e: unknown) => {
    console.error("[moment] l'aperçu du lien n'a pas pu se faire", envoye.id, e);
    return null;
  });
  await Promise.race([carte, new Promise((ok) => setTimeout(ok, 4000))]);
  after(() => carte);
  return NextResponse.json({ ok: true, moment: r.moment, image: r.image, lien: r.lien }, { headers: sansCache });
}
