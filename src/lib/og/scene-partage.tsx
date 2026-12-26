/**
 * 🎬 L'APERÇU D'UN LIEN CLIKME (WhatsApp, SMS…), au style d'aujourd'hui (le propriétaire, 24 décembre 2026) : des Mini-moi assis
 * dans leur décor, une bulle juste au-dessus de la tête de celui qui parle, le logo. Le reste (qui, quoi) est écrit par WhatsApp
 * sous l'image, avec le titre et la description de la page.
 *
 * Dessiné avec les images du dépôt (`public/mini/`) et celles des personnes : aucune IA, rien à payer. Qui montrer :
 * `partage-serveur.ts`. FICHIER SERVEUR.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { ASSISE, ASSISE_REBORD } from "@/lib/direct/mini-scene";
import type { RoleMini } from "@/lib/direct/mini-clikme";
import { NUAGE, decorDe } from "@/lib/direct/mini-decors";
import { duDepot } from "./du-depot";
import { MotMarque, OG_SIZE, policesClikme, texteDessinable } from "./clikme-og";

export type ScenePartage = {
  decor: RoleMini;
  /** Assis, détourés, de gauche à droite. */
  assis: Buffer[];
  /** Ce que dit l'un d'eux (son rang). */
  bulle: string;
  parle?: number;
  /** Une place vide qui brille, à droite. */
  siege?: boolean;
};

const { width: L, height: H } = OG_SIZE;
/** L'arête où ils sont assis, et leur taille : seul, il est plus grand. */
const mesures = (seul: boolean) => (seul ? { BORD: 480, TAILLE: 522 } : { BORD: 452, TAILLE: 478 });

type Assis = { src: string; l: number; /** le milieu de sa tête, de 0 à 1 */ tete: number };
async function preparer(b: Buffer, TAILLE: number): Promise<Assis | null> {
  try {
    const { data, info } = await sharp(b).trim({ threshold: 1 }).resize({ height: TAILLE }).ensureAlpha().png().toBuffer({ resolveWithObject: true });
    // (sa tête : ce qu'il y a de lui dans la bande du haut, ailes et queue mises à part)
    const haut = Math.round(TAILLE * 0.24);
    const px = await sharp(data).extract({ left: 0, top: Math.round(TAILLE * 0.12), width: info.width, height: haut }).extractChannel("alpha").raw().toBuffer();
    let [somme, n] = [0, 0];
    for (let i = 0; i < px.length; i++) if (px[i] > 128) [somme, n] = [somme + (i % info.width), n + 1];
    return { src: `data:image/png;base64,${data.toString("base64")}`, l: info.width, tete: n ? somme / n / info.width : 0.5 };
  } catch {
    return null;
  }
}
const jpeg = async (chemin: string, l: number, h: number, position: string) => {
  const b = duDepot(chemin);
  return b ? `data:image/jpeg;base64,${(await sharp(b).resize({ width: l, height: h, fit: "cover", position }).flatten({ background: "#160d1f" }).jpeg({ quality: 86 }).toBuffer()).toString("base64")}` : null;
};
const nuage = async (l: number) => {
  const b = duDepot(NUAGE);
  if (!b) return null;
  const { data, info } = await sharp(b).resize({ width: l }).png().toBuffer({ resolveWithObject: true });
  return { src: `data:image/png;base64,${data.toString("base64")}`, h: info.height };
};
const bangers = () => readFile(join(process.cwd(), "src/lib/og/polices/bangers-latin-400-normal.woff")).catch(() => null);

export async function imageDePartage(s: ScenePartage): Promise<ImageResponse> {
  const ciel = s.decor === "ange";
  const parts = s.assis.length + (s.siege ? 1 : 0);
  const { BORD, TAILLE } = mesures(parts === 1);
  const d = decorDe(s.decor);
  const [fonts, bd, fond, muret, qui, coton] = await Promise.all([
    policesClikme(),
    bangers(),
    jpeg(d.image, L, ciel ? H : BORD, ciel ? "centre" : "bottom"),
    ciel ? null : jpeg(d.muret, L, H - BORD, "top"),
    Promise.all(s.assis.map((b) => preparer(b, TAILLE))),
    ciel ? nuage(Math.round(TAILLE * 1.36)) : null,
  ]);
  const la = qui.filter((x): x is Assis => Boolean(x));
  // (chacun sa part de la largeur, la place vide comprise ; à trois, un peu à gauche : le logo est en bas à droite)
  const pas = parts > 2 ? 350 : 400;
  const centre = (i: number) => L / 2 - (parts > 2 ? 48 : 0) + (i - (parts - 1) / 2) * pas;
  const haut = BORD - Math.round(TAILLE * (ciel ? ASSISE : ASSISE_REBORD));
  const celui = Math.min(s.parle ?? 0, Math.max(0, la.length - 1));
  const tete = la[celui] ? centre(celui) + (la[celui].tete - 0.5) * la[celui].l : L / 2;
  const mots = texteDessinable(s.bulle).toUpperCase();
  const lettre = mots.length > 26 ? 48 : 58;
  // (la bulle reste dans l'image ; sa pointe, elle, montre toujours la tête)
  const large = Math.min(L - 60, Math.round(mots.length * lettre * 0.44) + 90);
  const gauche = Math.max(30, Math.min(L - 30 - large, tete - large / 2));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", backgroundColor: "#160d1f", fontFamily: "Poppins" }}>
        {fond ? <img src={fond} alt="" width={L} height={ciel ? H : BORD} style={{ position: "absolute", left: 0, top: 0 }} /> : null}
        {muret ? <img src={muret} alt="" width={L} height={H - BORD} style={{ position: "absolute", left: 0, top: BORD }} /> : null}
        {s.siege ? (
          <div style={{ position: "absolute", left: centre(parts - 1) - 105, top: BORD - 290, width: 210, height: 290, display: "flex", alignItems: "center", justifyContent: "center", border: "7px dashed #ffd23f", borderRadius: 34, backgroundColor: "rgba(22,13,31,.45)", color: "#ffd23f", fontSize: 130, fontFamily: "Bangers" }}>?</div>
        ) : null}
        {la.map((x, i) => (
          <div key={i} style={{ position: "absolute", left: 0, top: 0, width: L, height: H, display: "flex" }}>
            {coton ? <img src={coton.src} alt="" width={Math.round(TAILLE * 1.36)} height={coton.h} style={{ position: "absolute", left: centre(i) - TAILLE * 0.68, top: haut + TAILLE * 1.03 - coton.h }} /> : null}
            {ciel ? null : <div style={{ position: "absolute", left: centre(i) - TAILLE * 0.31, top: BORD - TAILLE * 0.085, width: TAILLE * 0.62, height: TAILLE * 0.085, backgroundImage: "radial-gradient(50% 100% at 50% 100%, rgba(0,0,0,.72), rgba(0,0,0,.42) 45%, rgba(0,0,0,0))" }} />}
            {ciel ? null : <div style={{ position: "absolute", left: centre(i) - TAILLE * 0.17, top: BORD, width: TAILLE * 0.4, height: TAILLE * 0.27, backgroundImage: "radial-gradient(50% 100% at 50% 0%, rgba(0,0,0,.72), rgba(0,0,0,.4) 55%, rgba(0,0,0,0))" }} />}
            <img src={x.src} alt="" width={x.l} height={TAILLE} style={{ position: "absolute", left: centre(i) - x.l / 2, top: haut }} />
          </div>
        ))}
        {mots ? (
          <div style={{ position: "absolute", left: 0, top: 0, width: L, height: H, display: "flex" }}>
            <div style={{ position: "absolute", left: tete - 15, top: haut - 38, width: 30, height: 30, backgroundColor: "#fff", border: "5px solid #1c1026", transform: "rotate(45deg)" }} />
            <div style={{ position: "absolute", left: gauche, top: haut - 108, width: large, height: 88, display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "#fff", border: "5px solid #1c1026", borderRadius: 30, color: "#1c1026", fontFamily: "Bangers", fontSize: lettre, letterSpacing: 1 }}>{mots}</div>
            <div style={{ position: "absolute", left: tete - 17, top: haut - 44, width: 34, height: 19, backgroundColor: "#fff" }} />
          </div>
        ) : null}
        <div style={{ position: "absolute", right: 34, bottom: 26, display: "flex", padding: "10px 20px 12px", borderRadius: 24, backgroundColor: "rgba(22,13,31,.72)" }}>
          <MotMarque taille={46} />
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: [...fonts, ...(bd ? [{ name: "Bangers", data: bd, weight: 400 as const, style: "normal" as const }] : [])] },
  );
}
