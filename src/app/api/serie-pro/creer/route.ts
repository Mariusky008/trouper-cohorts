/**
 * 🎬 CLIKME PRO — « CRÉER MA SÉRIE » depuis pro.clikme.fr (21 décembre 2026, maquette
 * https://claude.ai/artifact/WAAffWxUt1oh3Jt2gGsqju ; `docs/univers/clikme-pro.md` § 12.9).
 *
 * POST {nom, metier, ville, email?} : trois questions (et son e-mail, facultatif, pour retrouver son lien), et c'est tout. On crée en silence sa page (sans fiche Google : rien n'est
 * lu, rien n'est payé), son jeton pro de 12 caractères et sa série (le patron, son Ange, son Démon, le client fidèle). Il
 * part ensuite directement dans « Ma série », au selfie. Son lien privé (`pro.clikme.fr/<code>`) ouvre Ma série, pas le
 * comptoir (`metadata.serie_pro`).
 *
 * Garde-fous : 3 séries par adresse IP et par jour, 150 en tout par jour ; rien de payant ici (le selfie, lui, compte
 * dans sa série).
 */
import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { nomPropre } from "@/lib/site-internet/nom-propre";
import { serieProAllumee, texteCourt } from "@/lib/direct/serie-pro";
import { commencerSerie } from "@/lib/direct/serie-pro-serveur";
import { siteDuParrain } from "@/lib/direct/serie-pro-avis-serveur";
import { emailPro } from "@/lib/direct/serie-pro-lien-serveur";
import { insererSitePro } from "@/lib/direct/serie-pro-demo-serveur";

export const dynamic = "force-dynamic";

const non = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  if (!serieProAllumee()) return non("Pas encore ouvert.", 404);
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const nom = texteCourt(p?.nom, 60);
  const metier = texteCourt(p?.metier, 40);
  const ville = texteCourt(p?.ville, 60);
  // 🔑 (24 décembre 2026, facultative) : son adresse, pour lui renvoyer son lien privé s'il le perd
  const email = emailPro(p?.email);
  if (nom.length < 2 || metier.length < 2 || ville.length < 2) return non("Le nom de votre commerce, votre métier et votre ville.");

  const supabase = createAdminClient();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "inconnue";
  const ipHash = createHash("sha256").update(`popey:${ip}`).digest("hex").slice(0, 32);
  const depuis = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  try {
    const { count: parIp } = await supabase
      .from("human_vitrine_sites")
      .select("id", { count: "exact", head: true })
      .eq("channel", "letter")
      .eq("metadata->>serie_pro_ip", ipHash)
      .gte("created_at", depuis);
    if ((parIp ?? 0) >= (Number(process.env.SERIE_PRO_CREER_PAR_IP) || 3)) return non("Vous avez déjà créé plusieurs séries aujourd’hui. Écrivez-nous pour la suite.", 429);
    const { count: duJour } = await supabase
      .from("human_vitrine_sites")
      .select("id", { count: "exact", head: true })
      .eq("channel", "letter")
      .eq("metadata->>serie_pro", "true")
      .gte("created_at", depuis);
    if ((duJour ?? 0) >= (Number(process.env.SERIE_PRO_CREER_PAR_JOUR) || 150)) return non("Beaucoup de séries se créent aujourd’hui. Réessayez un peu plus tard.", 429);
  } catch {
    /* sans compteur, on continue (comme public-generate) */
  }

  const site = await insererSitePro(supabase, { nom, metier, ville, metadata: { serie_pro_ip: ipHash, ...(email ? { serie_pro_email: email } : {}) } });
  if (!site) return non("La création a échoué. Réessayez dans un instant.", 500);
  const { siteId, slug, token } = site;
  // 🤝 venu par le lien d'un autre commerce (`?p=<son slug>`) : son parrain sera remercié quand il lancera sa série
  const parrain = p?.parrain ? await siteDuParrain(supabase, p.parrain).catch(() => null) : null;
  await commencerSerie(supabase, siteId, { nom: nomPropre(nom), metier, parrain });
  return NextResponse.json({ ok: true, slug, token }, { status: 201 });
}
