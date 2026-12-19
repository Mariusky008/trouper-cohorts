// ✨ LE PORTRAIT DE LA FIGURINE, L'IMAGE À PARTAGER (`docs/univers/ma-figurine.md`, section 8) — le sien seulement.
//
// GET ?cle=<sujet> → une image PNG, 1080 × 1350 : la phrase, sa figurine avec la tête de cette phrase, « Raconté par la
// figurine de … · ClikMe ». Seulement une phrase de son portrait d'aujourd'hui où personne d'autre n'apparaît (sinon
// 403) ; sans compte : 401 ; sans figurine : 404.
import { ImageResponse } from "next/og";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { figurineDuJourEnImage, vueDuDouble } from "@/lib/direct/image-du-double-serveur";
import { monPortrait } from "@/lib/direct/portrait-serveur";
import { IMAGE_PORTRAIT, PHRASES_PORTRAIT, sansEmoji } from "@/lib/direct/portrait";
import { policesClikme } from "@/lib/og/clikme-og";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const sansCache = { "cache-control": "private, no-store" };
const { largeur: L, hauteur: H } = IMAGE_PORTRAIT;
const FIG = { h: 700, lMax: 860, bas: 1150 };
const CREME = "#FFF4E6";

export async function GET(req: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ error: "Crée d’abord ton Mini-moi sur ce téléphone." }, { status: 401, headers: sansCache });
  const cle = new URL(req.url).searchParams.get("cle") ?? "";
  const [portrait, d] = await Promise.all([monPortrait(supabase, moi), vueDuDouble(supabase, moi.id)]);
  const phrase = portrait.phrases.find((x) => x.cle === cle);
  if (!phrase?.partageable) return NextResponse.json({ error: "Cette phrase reste entre toi et ton Mini-moi." }, { status: 403, headers: sansCache });
  const tete = d.tetes.find((t) => t.cle === phrase.e)?.src;
  const [fig, polices] = await Promise.all([figurineDuJourEnImage(supabase, d, new URL(req.url).origin, tete ? { tete } : {}), policesClikme()]);
  if (!fig) return NextResponse.json({ error: "Ton Mini-moi n’est pas encore prêt." }, { status: 404, headers: sansCache });

  const echelle = Math.min(FIG.h / fig.hauteur, FIG.lMax / fig.largeur);
  const [fl, fh] = [Math.round(fig.largeur * echelle), Math.round(fig.hauteur * echelle)];
  const texte = `« ${sansEmoji(phrase.texte)} »`;
  const carte = new ImageResponse(
    (
      <div style={{ width: L, height: H, display: "flex", flexDirection: "column", alignItems: "center", position: "relative", fontFamily: "Poppins", color: CREME, backgroundColor: "#120c09", backgroundImage: "linear-gradient(160deg, #3a2433 0%, #120c09 75%)" }}>
        <div style={{ position: "absolute", left: L / 2 - 460, top: FIG.bas - 640, width: 920, height: 920, borderRadius: 460, backgroundImage: "radial-gradient(circle, rgba(246,181,75,0.5) 0%, rgba(255,46,154,0.2) 40%, rgba(255,46,154,0) 70%)" }} />
        <div style={{ position: "absolute", top: 80, left: 90, width: L - 180, display: "flex", justifyContent: "center", textAlign: "center", fontSize: texte.length <= 60 ? 64 : 52, fontWeight: 800, lineHeight: 1.18, letterSpacing: -1 }}>{texte}</div>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={`data:image/png;base64,${fig.png.toString("base64")}`} width={fl} height={fh} style={{ position: "absolute", left: Math.round((L - fl) / 2), top: FIG.bas - fh }} />
        <div style={{ position: "absolute", bottom: 70, left: 0, width: L, display: "flex", justifyContent: "center", fontSize: 40, fontWeight: 800 }}>
          <span style={{ color: "#FF2E9A" }}>{portrait.prenom ? PHRASES_PORTRAIT.signature(portrait.prenom) : PHRASES_PORTRAIT.signatureSansPrenom}</span>
          <span style={{ color: "#CDB8A4", marginLeft: 14, marginRight: 14 }}>·</span>
          <span>ClikMe</span>
        </div>
      </div>
    ),
    { width: L, height: H, fonts: polices },
  );
  const png = Buffer.from(await carte.arrayBuffer());
  return new NextResponse(new Uint8Array(png), { headers: { ...sansCache, "content-type": "image/png", "content-disposition": `inline; filename="${IMAGE_PORTRAIT.nom}"` } });
}
