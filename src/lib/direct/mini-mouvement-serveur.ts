/**
 * 🚶 LE PETIT CLIKME — SES MOUVEMENTS (lot MC7, `docs/univers/mini-clikme.md` § 3.3) : devant toi, à reculons, il court vers
 * toi. Un cadenas s'ouvre comme pour un rôle ; alors son Mini-moi qui joue est mis debout (une image, une fois par rôle),
 * puis filmé trois secondes sur fond vert (≈ 0,14 $ en tout). « À reculons » est « il court vers toi » joué à l'envers :
 * une seule vidéo pour les deux. Raté : le cadenas (ou l'achat) lui revient tout seul.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { depotDans, signer } from "./ma-figurine-serveur";
import { MOUVEMENTS_MINI, droitsMouvement, mouvementMini, type Carnet, type MouvementMini, type MouvementPublic } from "./mini-clikme";
import { dossier, ecrireCarnet, lireCarnet } from "./mini-clikme-serveur";
import { clesDe, placesDuCarnet } from "./mini-places-serveur";
import { commanderUneVideoGoogle, suivreChezGoogle } from "./pieces-vivantes-serveur";
import { STYLE_VERT, VERT_UNI, baseAuLoin, imageDeBase } from "./rushes-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T> = T | { erreur: string; statut: number };
/** Combien de fois on peut lancer une fabrication en tout : un moteur qui rate en boucle ne coûte pas sans fin. */
const ESSAIS_MAX = 8;
const TOURNAGE_MAX = 15 * 60_000;

const DEBOUT = `The same collectible caricature figurine from the reference image (big head, small body, glossy 3D vinyl toy render), now STANDING on its small legs, full body visible from head to shoes (with its wings, horns, halo, tail, cape or accessory if it has any), facing the camera, relaxed, arms by its sides. No furniture, no floor, no room. ${VERT_UNI} The figurine fills two thirds of the frame height, centered. Keep the figurine EXACTLY as in the image: same face, hair, skin, clothes, proportions. Vertical 9:16 picture.`;
const ACTIONS = {
  dos: "Camera static, never moves. The figurine turns around and jogs lightly away from the camera, seen from behind, with a relaxed natural jog, bouncy steps, arms swinging, getting smaller as it goes away; its feet really move over the ground.",
  loin: "Camera static, never moves. The figurine jogs lightly toward the camera with a relaxed natural jog, bouncy steps, smiling, getting a little bigger as it comes closer, and it stays fully inside the frame.",
} as const;
const tournage = (m: MouvementMini) => (m === "dos" ? "dos" : "loin");
const dossierRush = (c: Carnet, m: MouvementMini, role: string) => `${dossier(c.id)}/roles/${role}/${tournage(m)}`;
/** Tous les fichiers des mouvements d'un rôle (pour tout effacer). */
export const FICHIERS_MOUVEMENTS = ["debout.png", "dos/video.json", "dos/video.mp4", "loin/video.json", "loin/video.mp4"];

export async function mouvementsPublics(supabase: Supabase, c: Carnet): Promise<MouvementPublic[]> {
  return Promise.all(
    MOUVEMENTS_MINI.filter((m) => c.mouvements?.[m.cle]).map(async (m) => {
      const x = c.mouvements![m.cle]!;
      return { cle: m.cle, role: x.role, pret: x.pret, video: x.pret ? await signer(supabase, `${dossierRush(c, m.cle, x.role)}/video.mp4`, 86_400).catch(() => "") : "" };
    }),
  );
}

/** 🔓 Un cadenas gagné, ou payé : son Mini-moi qui joue apprend ce mouvement. */
export async function ouvrirMouvement(supabase: Supabase, c: Carnet, cle: unknown): Promise<Resultat<{ carnet: Carnet }>> {
  const m = mouvementMini(cle)?.cle;
  if (!m) return { erreur: "Quel mouvement ?", statut: 400 };
  if (c.mouvements?.[m]) return { carnet: c };
  const paye = droitsMouvement(c).includes(m);
  const { cles, de } = clesDe(c, await placesDuCarnet(supabase, c));
  if (c.billet?.dort || (!paye && cles < 1)) return { erreur: "Il est encore fermé.", statut: 402 };
  if (c.enCours && Date.now() - Date.parse(c.enCours.le) < 4 * 60_000) return { erreur: "Il se prépare déjà. Une minute !", statut: 409 };
  if ((c.tournages ?? 0) >= ESSAIS_MAX) return { erreur: "Il n’y arrive pas. Écris-nous, on s’en occupe.", statut: 429 };
  const role = c.role;
  const debut = new Date().toISOString();
  await ecrireCarnet(supabase, { ...c, enCours: { role, le: debut }, tournages: (c.tournages ?? 0) + 1 });
  const chez = depotDans(supabase, `${dossier(c.id)}/roles/${role}`);
  const rush = depotDans(supabase, dossierRush(c, m, role));
  const fini = async (pret: boolean | null): Promise<Carnet> => {
    // (une minute a passé : le carnet a pu changer entre-temps)
    const frais = (await lireCarnet(supabase, c.id)) ?? c;
    const carnet: Carnet = { ...frais, enCours: null, ...(pret === null ? {} : { mouvements: { ...frais.mouvements, [m]: { le: new Date().toISOString(), par: paye ? "achat" : de, role, pret } } }) };
    await ecrireCarnet(supabase, carnet);
    return carnet;
  };
  const rate = async (pourquoi: string) => {
    console.warn("[mini] mouvement raté", pourquoi);
    await fini(null);
    return { erreur: "Il a trébuché. Ton cadenas est toujours là : réessaie.", statut: 502 };
  };
  try {
    // (l'autre sens de la même vidéo : déjà tourné)
    if (await rush.lire("video.mp4").catch(() => null)) return { carnet: await fini(true) };
    let debout = await chez.lire("debout.png").catch(() => null);
    if (!debout) {
      const base = await chez.lire("base.png").catch(() => null);
      if (!base) return rate("sans image");
      const im = await imageDeBase(base, DEBOUT);
      if ("erreur" in im) return rate(im.erreur);
      debout = im;
      await chez.ecrire("debout.png", debout, "image/png");
    }
    const t = tournage(m);
    const v = await commanderUneVideoGoogle(`${STYLE_VERT}\nAction: ${ACTIONS[t]}`, t === "loin" ? await baseAuLoin(debout) : debout, { resolution: "360p", secondes: 3, boucle: false });
    if ("erreur" in v) return rate(v.erreur);
    await rush.ecrire("video.json", Buffer.from(JSON.stringify({ id: v.id, le: new Date().toISOString() })), "application/json");
    return { carnet: await fini(false) };
  } catch (e) {
    return rate(e instanceof Error ? e.message : String(e));
  }
}

/** ⏳ Le tournage avance-t-il ? (Son téléphone repasse toutes les quelques secondes.) */
export async function suivreMouvements(supabase: Supabase, c: Carnet): Promise<Carnet> {
  let carnet = c;
  for (const { cle } of MOUVEMENTS_MINI) {
    const x = c.mouvements?.[cle];
    if (!x || x.pret) continue;
    const d = depotDans(supabase, dossierRush(c, cle, x.role));
    const commande = await d
      .lire("video.json")
      .then((b) => JSON.parse(b?.toString("utf8") || "null") as { id?: string; le?: string } | null)
      .catch(() => null);
    const vieux = Date.now() - Date.parse(x.le) > TOURNAGE_MAX;
    const suite = commande?.id ? await suivreChezGoogle(d, commande.id, commande.le ?? x.le) : (await d.lire("video.mp4").catch(() => null)) ? { fait: true as const } : { erreur: "commande perdue" };
    if ("progres" in suite && !vieux) continue;
    // (une panne d'un instant chez Google : on repassera ; la commande n'est effacée que s'il dit que c'est raté)
    if ("erreur" in suite && !vieux && (await d.lire("video.json").catch(() => null))) continue;
    await d.effacer("video.json").catch(() => undefined);
    const frais = (await lireCarnet(supabase, c.id)) ?? carnet;
    const mouvements = { ...frais.mouvements };
    if ("fait" in suite) mouvements[cle] = { ...x, pret: true };
    else delete mouvements[cle];
    carnet = { ...frais, mouvements };
    await ecrireCarnet(supabase, carnet);
  }
  return carnet;
}
