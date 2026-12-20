/**
 * 🎬 CLIKME PRO — LE LIEN D'UN EMPLOYÉ (`docs/univers/clikme-pro.md` § 12.4) : sans compte, gratuit. Il y fait son
 * selfie, choisit son caractère et sa voix, donne son accord ; le même lien lui permet d'en sortir quand il veut.
 *
 * POST {jeton, action} :
 *   · `etat` : le commerce, son personnage ;
 *   · `fiche` {caracteres?, jauges?, voix?} ;
 *   · `selfie` {selfie, accord} : son Mini-moi (une image, trente secondes à une minute) ;
 *   · `sortir` : il retire son accord ; son Mini-moi et ses rushes sont effacés, il ne joue plus.
 */
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { MODELES, VOIX, jaugesValides, serieProAllumee, texteCourt } from "@/lib/direct/serie-pro";
import { avancerLaTroupe, changerPerso, ecrireSerie, effacerPersonnage, fabriquerDepuisSelfie, lireInvitation, oublierInvitation, personnagePublic, photoDe } from "@/lib/direct/serie-pro-serveur";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const s = (v: unknown) => String(v ?? "").trim();
const non = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  if (!serieProAllumee()) return non("Pas encore ouvert.", 404);
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const jeton = s(p?.jeton);
  const action = s(p?.action) || "etat";
  const supabase = createAdminClient();
  const lu = await lireInvitation(supabase, jeton);
  if (!lu) return non("Ce lien n’est plus valable.", 404);
  let { serie } = lu;
  const { siteId, perso } = lu;
  const rendre = async () => {
    const x = serie.personnages.find((y) => y.id === perso.id) ?? perso;
    const { lien: _l, ...moi } = await personnagePublic(supabase, siteId, x);
    void _l;
    return NextResponse.json({ ok: true, commerce: serie.commerce, ton: serie.ton, moi, caracteres: MODELES[x.role].caracteres });
  };

  try {
    if (action === "etat") return rendre();

    if (action === "fiche") {
      const caracteres = Array.isArray(p?.caracteres)
        ? p.caracteres
            .map((x) => texteCourt(x, 28))
            .filter(Boolean)
            .slice(0, 3)
        : null;
      serie = changerPerso(serie, perso.id, (x) => ({
        ...x,
        ...(caracteres ? { caracteres } : {}),
        jauges: p?.jauges ? jaugesValides(p.jauges, x.jauges, serie.ton) : x.jauges,
        voix: VOIX.some((v) => v.cle === p?.voix) ? s(p?.voix) : x.voix,
      }));
      await ecrireSerie(supabase, siteId, serie);
      return rendre();
    }

    if (action === "selfie") {
      if (p?.accord !== true) return non("Coche ton accord pour que ton visage joue dans la série.");
      const selfie = photoDe(p?.selfie);
      if (!selfie) return non("Selfie manquant ou trop lourd (3 Mo au plus).");
      const f = await fabriquerDepuisSelfie(supabase, siteId, serie, perso.id, selfie, { par: "personne" });
      if ("erreur" in f) return non(f.erreur, f.statut);
      serie = (await avancerLaTroupe(supabase, siteId, f.serie, { force: true }).catch(() => ({ serie: f.serie }))).serie;
      return rendre();
    }

    if (action === "sortir") {
      await effacerPersonnage(supabase, siteId, perso.id);
      await oublierInvitation(supabase, jeton);
      serie = changerPerso(serie, perso.id, (x) => ({ ...x, accord: { le: x.accord?.le ?? new Date().toISOString(), par: "personne", retire: new Date().toISOString() }, invitation: null, fabrication: "attend-selfie" }));
      await ecrireSerie(supabase, siteId, serie);
      return NextResponse.json({ ok: true, sorti: true });
    }

    return non("Action inconnue.");
  } catch (e) {
    console.error("[serie-pro invitation]", e);
    return non("Erreur du serveur.", 500);
  }
}
