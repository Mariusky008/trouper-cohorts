/**
 * 🥇 LES 50 PREMIERS (le propriétaire, 29 décembre 2026, `docs/accueil.md`) : par clikme.fr, les cinquante premières inscriptions ont
 * leur trio sans payer, et une place à donner à un ami. Ensuite, tout redevient payant tout seul.
 *
 * Une place se prend comme celle d'un code à plusieurs (`mini-codes-serveur.ts`) : un numéro posé sans jamais écraser, donc jamais une de
 * trop. Le compteur montré est ce qui reste vraiment. La place de l'ami est un code à une personne, en plus des cinquante.
 * `CLIKME_PREMIERS` change leur nombre ; `0` arrête l'offre.
 */
import { createHash } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import { ecrireJson, lireJson } from "./ma-figurine-serveur";
import { TRIO, type Carnet } from "./mini-clikme";
import { ecrireCarnet, lireCarnet } from "./mini-clikme-serveur";
import { LES_PREMIERS, PLACES_CODE_MAX, codePourUnAmi, effacerCode, numerosPris, prendrePlace, rendrePlace } from "./mini-codes-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
type Refus = { erreur: string; statut: number };
export type OffrePremiers = { total: number; reste: number };

const COMBIEN = 50;
/** Une même connexion, par jour : au-delà, une seule personne viderait l'offre (une famille y tient). */
const PAR_CONNEXION = 3;
const combien = () => {
  const n = Number.parseInt(process.env.CLIKME_PREMIERS ?? "", 10);
  return Math.min(PLACES_CODE_MAX, Number.isFinite(n) ? Math.max(0, n) : COMBIEN);
};

export async function offrePremiers(supabase: Supabase): Promise<OffrePremiers> {
  const total = combien();
  return { total, reste: total ? Math.max(0, total - (await numerosPris(supabase, LES_PREMIERS)).length) : 0 };
}

const compteur = (ip: string) => `mini/_ip/${new Date().toISOString().slice(0, 10)}-premiers-${createHash("sha256").update(`clikme-mini-ip:${ip}`).digest("hex").slice(0, 24)}.json`;
const COMPLET: Refus = { erreur: "Toutes les places offertes sont prises.", statut: 409 };
/** Peut-il encore en prendre une ? (avant d'ouvrir quoi que ce soit) */
export async function placeOfferte(supabase: Supabase, ip: string): Promise<Refus | null> {
  if (!(await offrePremiers(supabase)).reste) return COMPLET;
  const n = Number((await lireJson<{ n: number }>(supabase, compteur(ip))).n) || 0;
  return n >= PAR_CONNEXION ? { erreur: `Cette connexion a déjà pris ${PAR_CONNEXION} places offertes aujourd’hui.`, statut: 429 } : null;
}

/** 🥇 Il prend sa place : son trio est à lui, comme s'il l'avait payé, et une place attend son ami. */
export async function prendrePlaceOfferte(supabase: Supabase, c: Carnet, ip: string): Promise<{ carnet: Carnet } | Refus> {
  // (seulement un premier trio : ni celui d'un avis chez un pro, ni un trio déjà payé ou offert)
  if (Object.keys(c.roles).length || c.achats?.length || c.billet?.dort) return { erreur: "Il est déjà à toi.", statut: 409 };
  const refus = await placeOfferte(supabase, ip);
  if (refus) return refus;
  const le = new Date().toISOString();
  const place = await prendrePlace(supabase, LES_PREMIERS, combien(), { le, carnet: c.id });
  if (!place) return COMPLET;
  const numero = Number.parseInt(place, 10);
  let ami = "";
  try {
    ami = await codePourUnAmi(supabase, c.id);
    const carnet: Carnet = { ...c, premier: { place: numero, ami }, achats: [{ commande: `premiers-${numero}`, roles: [...TRIO], centimes: 0, le }] };
    await ecrireCarnet(supabase, carnet);
    const ici = compteur(ip);
    await ecrireJson(supabase, ici, { n: (Number((await lireJson<{ n: number }>(supabase, ici)).n) || 0) + 1 });
    return { carnet };
  } catch (e) {
    // (rien n'est noté chez lui : la place revient à quelqu'un d'autre)
    if (!(await lireCarnet(supabase, c.id).catch(() => null))?.premier) await Promise.all([rendrePlace(supabase, LES_PREMIERS, place), ami ? effacerCode(supabase, ami) : null]);
    throw e;
  }
}

/** Qui a pris une place, pour l'admin (`prenom` vide : il a tout effacé depuis). */
export async function lesPremiers(supabase: Supabase): Promise<{ total: number; pris: { place: number; prenom: string; ville: string; le: string; ami: string }[] }> {
  const pris = await Promise.all(
    (await numerosPris(supabase, LES_PREMIERS)).map(async (nom) => {
      const x = await lireJson<{ le: string; carnet: string }>(supabase, `mini/_codes-places/${LES_PREMIERS}/${nom}`);
      const c = x.carnet ? await lireCarnet(supabase, x.carnet) : null;
      return { place: Number.parseInt(nom, 10), prenom: c?.prenom ?? "", ville: c?.ville ?? "", le: x.le ?? "", ami: c?.premier?.ami ?? "" };
    }),
  );
  return { total: combien(), pris: pris.sort((a, b) => a.place - b.place) };
}
