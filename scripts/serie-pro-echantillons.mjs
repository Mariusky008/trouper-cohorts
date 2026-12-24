// 🎬 ClikMe Pro : les extraits des voix du catalogue (▶ dans la fiche d'un personnage). Tournés UNE fois (≈ 0,0015 $
// chacun, Gemini TTS) puis rangés dans `public/serie-pro/voix/<voix>.mp3` : les pros les écoutent sans rien payer.
// Lancer seulement avec l'accord du propriétaire (génération payante) :
//   GEMINI_VIDEO_API_KEY=… node scripts/serie-pro-echantillons.mjs [Voix…]
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const CLE = process.env.GEMINI_VIDEO_API_KEY || process.env.FIGURINE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
const BASE = (process.env.GEMINI_VIDEO_BASE_URL || "https://generativelanguage.googleapis.com").replace(/\/$/, "");
const MODELE = process.env.CLIKME_PRO_VOIX_MODEL || "gemini-3.8-flash-tts";
// (les mêmes que `VOIX` dans src/lib/direct/serie-pro.ts)
const VOIX = ["Fenrir", "Charon", "Achird", "Algenib", "Aoede", "Puck", "Kore", "Orus", "Leda", "Gacrux", "Sulafat", "Pulcherrima"];
const PHRASE = "Salut ! C'est moi qui vais jouer dans ta série. Alors, on tourne quand ?";
const DOSSIER = path.join(process.cwd(), "public/serie-pro/voix");

if (!CLE) throw new Error("Il faut la clé Gemini (GEMINI_VIDEO_API_KEY).");
mkdirSync(DOSSIER, { recursive: true });
const voulues = process.argv.slice(2).length ? process.argv.slice(2) : VOIX;
for (const voix of voulues) {
  const r = await fetch(`${BASE}/v1beta/models/${MODELE}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": CLE },
    body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: PHRASE }] }], generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voix } } } } }),
  });
  const j = await r.json();
  const son = j?.candidates?.[0]?.content?.parts?.find((x) => x.inlineData?.data)?.inlineData;
  if (!son) {
    console.log(`❌ ${voix} : ${r.status} ${JSON.stringify(j).slice(0, 200)}`);
    continue;
  }
  const taux = Number(/rate=(\d+)/.exec(son.mimeType ?? "")?.[1]) || 24_000;
  const brut = path.join(os.tmpdir(), `voix-${voix}.pcm`);
  writeFileSync(brut, Buffer.from(son.data, "base64"));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "s16le", "-ar", String(taux), "-ac", "1", "-i", brut, "-b:a", "64k", path.join(DOSSIER, `${voix}.mp3`)]);
  console.log(`✅ ${voix}.mp3`);
}
