/**
 * 🎭 LE VISAGE ANIMÉ D'UNE FIGURINE, LE SERVEUR (2 décembre 2026 ; l'essai « Ma figurine à l'écran », `/essai-video` ;
 * le propriétaire a choisi « le vrai visage animé »).
 *
 * Huit têtes de plus, faites comme ses expressions (`expressions-figurine-serveur.ts` : le moteur sur la figurine
 * entière, « seul le visage change », puis sa tête découpée là où elle est vraiment, au cadrage de sa tête habituelle) —
 * mais chacune ne change QU'UNE partie du visage : les yeux fermés, un clin d'œil de chaque côté, la bouche entrouverte,
 * en « o », en « i », les sourcils levés, froncés. La toile de l'essai les pose zone par zone sur sa tête habituelle et
 * les mélange en continu (`app/essai-video/visage-anime.ts`). La bouche grande ouverte, c'est sa tête « parle », déjà là.
 *
 * Rangées à côté de ses calques, à part de ses expressions (rien ne change pour elles) : `<empreinte>-anime-<x>.png`
 * (entière), `<empreinte>-tete-anime-<x>.png` (sa tête), `<empreinte>-visage-anime.json` (leurs adresses publiées).
 *
 * FICHIER SERVEUR.
 */
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { boiteDuCorps, calquesDeFigurine, cheminFigurineAssise, empreinteDe } from "./calques-figurine-serveur";
import { teteAuMemeEndroit, type Cadrage } from "./expressions-figurine-serveur";
import { LARGEURS_CALQUES } from "./figurine-calques";
import { depotDans, telecharger } from "./ma-figurine-serveur";
import { demanderUneImage } from "./moteur-images-serveur";
import { consigneMemeFigurine, consigneVisageAssiseLibre } from "./perso-consignes";
import { lireFichePerso } from "./fiches-serveur";
import { prendre, rendre } from "./pieces-duo-serveur";
import { imageSalon } from "./salon-fichiers-serveur";
import { PARTIES_VISAGE, type PartieVisage, type VisageAnime } from "./visage-anime";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const cle = () => s(process.env.OPENAI_PERSO_API_KEY) || s(process.env.OPENAI_API_KEY);
const base = () => s(process.env.OPENAI_PERSO_BASE_URL) || s(process.env.OPENAI_BASE_URL) || "https://api.openai.com";

const CALME = "the usual calm, neutral face";
const RESTE = "everything else on the face stays EXACTLY as in the original (same eyes, same eyebrows, same mouth, same cheeks, same lighting)";
/** Pour le moteur (en anglais) : une seule partie du visage change. « gauche » / « droite » : de l'image. */
const PARTIES: Record<PartieVisage, string> = {
  yeux: `${CALME}, only BOTH EYES CLOSED in a relaxed blink (upper eyelids fully down, eyelashes visible), eyebrows unchanged, mouth closed as usual; ${RESTE}`,
  "clin-g": `${CALME}, only the eye on the LEFT SIDE OF THE IMAGE closed in a playful wink (eyelid fully down), the other eye wide open as usual, eyebrows unchanged, mouth closed as usual; ${RESTE}`,
  "clin-d": `${CALME}, only the eye on the RIGHT SIDE OF THE IMAGE closed in a playful wink (eyelid fully down), the other eye wide open as usual, eyebrows unchanged, mouth closed as usual; ${RESTE}`,
  mi: `${CALME}, only the mouth slightly open as when saying « eh » in the middle of a word: the jaw a little lowered, lips parted, the upper teeth just visible; eyes and eyebrows as usual; ${RESTE}`,
  o: `${CALME}, only the lips rounded and pushed forward in a small round « oh » / « oo » shape, a small round dark opening in the middle; eyes and eyebrows as usual; ${RESTE}`,
  i: `${CALME}, only the lips stretched wide sideways as when saying « ee »: teeth visible and almost closed, the corners of the mouth pulled to the sides, no smile in the eyes; eyes and eyebrows as usual; ${RESTE}`,
  haut: `${CALME}, only BOTH EYEBROWS RAISED HIGH (curious, interested), the forehead a little lifted; eyes open as usual, mouth closed as usual; ${RESTE}`,
  bas: `${CALME}, only BOTH EYEBROWS LOWERED and drawn together (concentrated, a slight frown); eyes open as usual, mouth closed as usual; ${RESTE}`,
};
const consigne = (p: PartieVisage) => consigneVisageAssiseLibre(`${PARTIES[p]}. The head keeps EXACTLY the same position, size and angle (no tilt, no turn): only this part of the face changes`);

const dossier = (h: string) => `${h}/calques`;
const NOMS = {
  etat: (k: string) => `${k}-visage-anime.json`,
  entiere: (k: string, p: PartieVisage) => `${k}-anime-${p}.png`,
  tete: (k: string, p: PartieVisage) => `${k}-tete-anime-${p}.png`,
  debout: (k: string) => `${k}-debout.png`,
};
const lesParties = PARTIES_VISAGE.map((x) => x.cle);

async function lireEtat(supabase: Supabase, h: string, k: string): Promise<VisageAnime> {
  const b = await depotDans(supabase, dossier(h))
    .lire(NOMS.etat(k))
    .catch(() => null);
  let o: Partial<VisageAnime> = {};
  try {
    o = JSON.parse(b?.toString() || "{}") as Partial<VisageAnime>;
  } catch {
    o = {};
  }
  if (o.empreinte !== k) return { empreinte: k, tetes: {} };
  const tetes: VisageAnime["tetes"] = {};
  for (const p of lesParties) if (s(o.tetes?.[p])) tetes[p] = s(o.tetes?.[p]);
  return { empreinte: k, tetes, ...(s(o.debout) ? { debout: s(o.debout) } : {}), ...(s(o.le) ? { le: s(o.le) } : {}), ...(s(o.erreur) ? { erreur: s(o.erreur) } : {}) };
}

/** 🎭 Son visage animé pour son image d'aujourd'hui (rien n'est fabriqué ici) ; `null` : pas de figurine assise. */
export async function sonVisageAnime(supabase: Supabase, h: string): Promise<VisageAnime | null> {
  const chemin = await cheminFigurineAssise(supabase, h);
  return chemin ? lireEtat(supabase, h, empreinteDe(chemin)) : null;
}

/**
 * 🛠️ Fabriquer ce qui manque de son visage animé (toutes les têtes qui manquent à la fois), avant `avant`. Une tête
 * entière déjà faite se redécoupe sans le moteur. Un seul passage à la fois (`<habitant>/visage-anime-verrou/`).
 */
export async function fabriquerVisageAnime(supabase: Supabase, h: string, o: { avant: number }): Promise<{ etat?: VisageAnime; erreur?: string }> {
  const chemin = await cheminFigurineAssise(supabase, h);
  if (!chemin) return { erreur: "Ton Mini-moi n’est pas encore prêt." };
  const k = empreinteDe(chemin);
  const verrou = depotDans(supabase, `${h}/visage-anime-verrou`);
  const qui = await prendre(verrou);
  if (!qui) return { erreur: "C’est déjà en train de se faire : reviens dans deux minutes." };
  const d = depotDans(supabase, dossier(h));
  try {
    const etat = await lireEtat(supabase, h, k);
    const manquent = lesParties.filter((p) => !etat.tetes[p]);
    if (!manquent.length && etat.debout) return { etat };
    const calques = await calquesDeFigurine(supabase, h).catch(() => null);
    if (!calques?.sources) return { erreur: "Tes calques ne sont pas prêts." };
    const figurine = await telecharger(supabase, chemin);
    if (!figurine) return { erreur: "Ton Mini-moi est introuvable." };
    const [boite, m] = await Promise.all([boiteDuCorps(figurine), sharp(figurine).metadata()]);
    if (!boite || !m.width || !m.height) return { erreur: "Ton Mini-moi n’a pas pu être relu." };
    const [tx, ty, tw, th] = calques.tete.boite;
    const r: Cadrage = { boite, tetePx: [Math.round(tx * boite[2]), Math.round(ty * boite[3]), Math.max(1, Math.round(tw * boite[2])), Math.max(1, Math.round(th * boite[3]))], taille: [m.width, m.height] };
    // (🧍 debout, sans fauteuil : son image de référence « debout » si elle existe — faite à « C'est moi ! » —, sinon le moteur)
    const deboutP = etat.debout
      ? Promise.resolve<{ src?: string; erreur?: string }>({ src: etat.debout })
      : (async (): Promise<{ src?: string; erreur?: string }> => {
          try {
            let png = await d.lire(NOMS.debout(k)).catch(() => null);
            if (!png) {
              const { fiche } = await lireFichePerso(supabase, h).catch(() => ({ fiche: null }));
              const ref = fiche?.references?.debout?.chemin;
              png = ref ? await telecharger(supabase, ref).catch(() => null) : null;
              if (!png) {
                if (!cle()) return { erreur: "Le moteur d’image n’est pas branché ici." };
                const img = await demanderUneImage({ images: [figurine], consigne: consigneMemeFigurine("debout"), transparent: true, fidelite: "high", avant: o.avant, cle: cle(), base: base(), qualite: "medium" });
                if ("erreur" in img) return { erreur: img.erreur };
                png = img.png;
              }
              // (rognée au plus près : la figurine, sans le vide autour)
              png = await sharp(png).trim().png().toBuffer();
              await d.ecrire(NOMS.debout(k), png, "image/png");
            }
            const pub = await imageSalon(supabase, `${dossier(h)}/${NOMS.debout(k)}`, LARGEURS_CALQUES.corps);
            return pub ? { src: pub.src } : { erreur: "Son Mini-moi debout n’a pas pu être publié." };
          } catch {
            return { erreur: "Son Mini-moi debout n’a pas marché." };
          }
        })();
    const rendus = await Promise.all(
      manquent.map(async (p): Promise<{ p: PartieVisage; src?: string; erreur?: string }> => {
        try {
          let entiere = await d.lire(NOMS.entiere(k, p)).catch(() => null);
          if (!entiere) {
            if (!cle()) return { p, erreur: "Le moteur d’image n’est pas branché ici." };
            const img = await demanderUneImage({ images: [figurine], consigne: consigne(p), transparent: true, fidelite: "high", avant: o.avant, cle: cle(), base: base(), qualite: "medium" });
            if ("erreur" in img) return { p, erreur: img.erreur };
            entiere = await sharp(img.png).png().toBuffer();
            await d.ecrire(NOMS.entiere(k, p), entiere, "image/png");
          }
          await d.ecrire(NOMS.tete(k, p), await teteAuMemeEndroit(entiere, figurine, r), "image/png");
          const pub = await imageSalon(supabase, `${dossier(h)}/${NOMS.tete(k, p)}`, LARGEURS_CALQUES.tete);
          return pub ? { p, src: pub.src } : { p, erreur: "Sa tête n’a pas pu être publiée." };
        } catch {
          return { p, erreur: "Ça n’a pas marché." };
        }
      }),
    );
    for (const x of rendus) if (x.src) etat.tetes[x.p] = x.src;
    const debout = await deboutP;
    const rate = rendus.find((x) => x.erreur) ?? (debout.erreur ? debout : null);
    const fin: VisageAnime = { empreinte: k, tetes: etat.tetes, ...(debout.src ? { debout: debout.src } : {}), le: new Date().toISOString(), ...(rate?.erreur ? { erreur: rate.erreur } : {}) };
    await d.ecrire(NOMS.etat(k), Buffer.from(JSON.stringify(fin)), "application/json");
    return rate?.erreur ? { etat: fin, erreur: rate.erreur } : { etat: fin };
  } catch {
    return { erreur: "Ça n’a pas marché." };
  } finally {
    await rendre(verrou, qui);
  }
}
