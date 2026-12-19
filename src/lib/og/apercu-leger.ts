// L'APERÇU D'UN LIEN PARTAGÉ, LÉGER ET RAPIDE.
//
// Le 19 décembre 2026, un post partagé sur WhatsApp arrivait SANS son image (seulement le titre et le lien). L'aperçu
// existait bien, mais c'était un PNG de 718 Ko, refait à chaque visite en 5 à 7 s : WhatsApp laisse tomber une image
// au-delà d'environ 600 Ko, et n'attend pas longtemps. On rend donc un JPEG (≈ 80 à 150 Ko) et on le garde une heure
// au bord du réseau (Vercel), pour que le robot de WhatsApp le reçoive tout de suite.
import sharp from "sharp";

export const APERCU_TYPE = "image/jpeg";

/** Convertit l'image d'aperçu (un PNG d'`ImageResponse`) en JPEG léger, gardé une heure au bord du réseau. */
export async function apercuLeger(image: Response, qualite = 80): Promise<Response> {
  const png = Buffer.from(await image.arrayBuffer());
  const jpg = await sharp(png).flatten({ background: "#0b0806" }).jpeg({ quality: qualite, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpg), {
    headers: {
      "content-type": APERCU_TYPE,
      "cache-control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
