/**
 * 🔑 CLIKME PRO — « J'AI PERDU MON LIEN » (24 décembre 2026). POST {email} : le lien privé part, par e-mail, vers cette
 * adresse SEULEMENT si un pro l'a enregistrée dans sa série (`lib/direct/serie-pro-lien-serveur.ts`). La réponse est la
 * même dans tous les cas. Garde-fous : trois envois par heure et par série ; dix demandes par heure et par adresse IP.
 */
import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { serieProAllumee } from "@/lib/direct/serie-pro";
import { emailPro, envoyerLiensPerdus } from "@/lib/direct/serie-pro-lien-serveur";

export const dynamic = "force-dynamic";

const non = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Les demandes récentes par adresse IP (en mémoire : un garde-fou, pas une preuve). */
const parIp = new Map<string, number[]>();

export async function POST(request: Request) {
  if (!serieProAllumee()) return non("Pas encore ouvert.", 404);
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const email = emailPro(p?.email);
  if (!email) return non("Cette adresse ne semble pas complète.");
  if (!process.env.RESEND_API_KEY && process.env.NODE_ENV === "production") return non("L’envoi d’e-mails n’est pas configuré.", 503);

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "inconnue";
  const cle = createHash("sha256").update(`serie-pro-lien:${ip}`).digest("hex").slice(0, 24);
  const heure = Date.now() - 3600 * 1000;
  const recentes = (parIp.get(cle) ?? []).filter((t) => t > heure);
  if (recentes.length >= (Number(process.env.SERIE_PRO_LIEN_PAR_IP) || 10)) return non("Beaucoup de demandes. Réessayez dans une heure.", 429);
  parIp.set(cle, [...recentes, Date.now()]);

  try {
    await envoyerLiensPerdus(createAdminClient(), email);
  } catch {
    /* même réponse : on ne dit pas si l'adresse est connue */
  }
  return NextResponse.json({ ok: true });
}
