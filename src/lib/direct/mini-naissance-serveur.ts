/**
 * 🐣 LE PREMIER MINI-MOI, SANS PASSER PAR UN COMMERÇANT (le propriétaire, 23 décembre 2026, `docs/univers/mini-clikme.md` § 3.8) :
 * qui arrive par clikme.fr le paie 2,99 €, comme un cadenas ; par l'avis chez un pro, il reste offert.
 *
 * Son petit ClikMe s'ouvre au moment de payer, sans aucun Mini-moi (`roles` vide). Payé, il se fabrique à partir du selfie,
 * qui est resté sur son téléphone jusque-là et qu'on ne garde pas. Raté, rien n'est perdu : il recommence.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { createHash } from "node:crypto";
import { ecrireJson, lireJson } from "./ma-figurine-serveur";
import { consigneSelfieRole, droitsDe, estRoleMini, prenomMini, tenueDuRole, villeValide, type Carnet } from "./mini-clikme";
import { ecrireCarnet, lireCarnet, nouveauLien, nouvelId } from "./mini-clikme-serveur";
import { rangerDetoure } from "./mini-places-serveur";
import { miniMoiDepuisSelfie, tenueClient } from "./serie-pro-mini-moi-serveur";
import { consigneDepuisSelfie } from "./serie-pro";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T> = T | { erreur: string; statut: number };
/** Petits ClikMe ouverts par une même adresse, par jour : au-delà, c'est une machine. */
const OUVERTS_PAR_JOUR = 20;
/** Fabrications pour un seul paiement : au-delà, on regarde ce qui ne va pas (≈ 0,05 $ chacune). */
const NAISSANCES_MAX = 6;

/** Il a choisi son rôle, fait son selfie, dit son prénom et sa ville : son petit ClikMe, encore vide. */
export async function ouvrirSansAvis(supabase: Supabase, o: { role: unknown; prenom: unknown; ville: unknown; ip: string }): Promise<Resultat<{ carnet: Carnet; jeton: string }>> {
  const [prenom, ville] = [prenomMini(o.prenom), villeValide(o.ville)];
  if (!estRoleMini(o.role)) return { erreur: "Tu veux être qui ?", statut: 400 };
  if (!prenom) return { erreur: "Ton prénom ?", statut: 400 };
  if (!ville) return { erreur: "Ta ville ?", statut: 400 };
  const jour = new Date().toISOString().slice(0, 10);
  const compteur = `mini/_ip/${jour}-${createHash("sha256").update(`clikme-mini-ip:${o.ip}`).digest("hex").slice(0, 24)}.json`;
  const n = Number((await lireJson<{ n: number }>(supabase, compteur).catch(() => ({ n: 0 }))).n) || 0;
  if (n >= OUVERTS_PAR_JOUR) return { erreur: "C’est beaucoup pour aujourd’hui. Reviens demain.", statut: 429 };
  await ecrireJson(supabase, compteur, { n: n + 1 });
  const carnet: Carnet = { version: 1, id: nouvelId(12), cree: new Date().toISOString(), prenom, tel: "", ville, role: o.role, roles: {}, figurant: null, commerces: [], souvenirs: [] };
  await ecrireCarnet(supabase, carnet);
  return { carnet, jeton: await nouveauLien(supabase, carnet.id) };
}

/** 🐣 Payé : son selfie devient son Mini-moi (une image). */
export async function naitre(supabase: Supabase, c: Carnet, selfie: Buffer | null): Promise<Resultat<{ carnet: Carnet }>> {
  if (Object.keys(c.roles).length) return { carnet: c };
  const role = droitsDe(c)[0];
  if (!role) return { erreur: "Il n’est pas encore payé.", statut: 402 };
  if (!selfie) return { erreur: "Il manque ton selfie.", statut: 400 };
  if (c.enCours && Date.now() - Date.parse(c.enCours.le) < 4 * 60_000) return { erreur: "Il se prépare déjà. Une minute !", statut: 409 };
  if ((c.naissances ?? 0) >= NAISSANCES_MAX) return { erreur: c.achats?.some((a) => a.centimes) ? "Il ne veut pas sortir. Réponds à l’e-mail de ton achat, on s’en occupe." : "Il ne veut pas sortir. Préviens la personne qui t’a donné ton code.", statut: 429 };
  await ecrireCarnet(supabase, { ...c, naissances: (c.naissances ?? 0) + 1, enCours: { role, le: new Date().toISOString() } });
  const im = await (role === "normal" ? miniMoiDepuisSelfie(selfie, tenueClient(), consigneDepuisSelfie({ metierCommerce: "", metier: "" })) : miniMoiDepuisSelfie(selfie, tenueDuRole(role), consigneSelfieRole(role))).catch(() => ({ erreur: "moteur" }));
  const frais = (await lireCarnet(supabase, c.id)) ?? c;
  if ("erreur" in im) {
    console.warn("[mini] naissance ratée", im.erreur);
    await ecrireCarnet(supabase, { ...frais, enCours: null });
    return { erreur: "Il n’est pas sorti cette fois. Reprends ton selfie, rien n’est perdu.", statut: 502 };
  }
  await rangerDetoure(supabase, c.id, role, im);
  const carnet: Carnet = { ...frais, enCours: null, role, roles: { [role]: { le: new Date().toISOString(), par: "achat" } } };
  await ecrireCarnet(supabase, carnet);
  return { carnet };
}
