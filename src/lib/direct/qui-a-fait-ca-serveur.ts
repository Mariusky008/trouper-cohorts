/**
 * 🕵️ « QUI A FAIT ÇA ? » côté serveur (lot FJ4, `qui-a-fait-ca.ts`). Seulement dans sa bande de potes (Mes bandes) :
 *
 *   · `bande/affaires/<bande>/<jour>/roles/<q>.json` = { role, le } : son rôle du jour (avant 21 h, il peut en changer) ;
 *   · `bande/affaires/<bande>/<jour>/votes/<q>.json` = { pour, le } : son vote (après 21 h, il peut en changer).
 *
 * Avant 21 h, les autres voient seulement qu'il a choisi (la surprise est pour l'interrogatoire). À 21 h, les rôles et
 * les rushes sortent, et la bande vote. Rien sur le serveur ne tourne en boucle : tout se calcule à la lecture.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { jourParis } from "@/lib/jour-paris";
import type { Habitant } from "./habitant";
import { ecrireJson, lireJson } from "./ma-figurine-serveur";
import { qui8 } from "./talkie-serveur";
import { figurineDesSalles } from "./ma-maison-serveur";
import { prevenirUneFoisParJour } from "./appli-collection-serveur";
import { ficheDeMaBandeAmis, type FicheBandeAmis } from "./bande-amis-serveur";
import { rushVu } from "./rushes-serveur";
import { apresLeClip } from "./scene-du-jour";
import { heureDuClip } from "./scene-du-jour-serveur";
import { PHRASES_AFFAIRE, affaireDuJour, roleDe, roleValide, type AffaireVue, type CleRoleAffaire, type SuspectVu } from "./qui-a-fait-ca";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const dossier = (bande: string, jour: string) => `bande/affaires/${bande}/${jour}`;
const cheminRole = (bande: string, jour: string, q: string) => `${dossier(bande, jour)}/roles/${q}.json`;
const cheminVote = (bande: string, jour: string, q: string) => `${dossier(bande, jour)}/votes/${q}.json`;
const soirMaintenant = () => apresLeClip(new Date(), heureDuClip());
const ADRESSE_ONGLET = "/collection#figurines";

async function laVue(supabase: Supabase, f: FicheBandeAmis, moi: string, jour: string): Promise<AffaireVue> {
  const soir = soirMaintenant();
  const a = affaireDuJour(f.id, jour);
  const membres = f.membres.slice(0, 5);
  const lus = await Promise.all(
    membres.map(async (q) => {
      const h = f.qui[q]?.h ?? "";
      const [r, v, fig] = await Promise.all([
        lireJson<{ role?: unknown }>(supabase, cheminRole(f.id, jour, q)).catch(() => ({}) as { role?: unknown }),
        soir ? lireJson<{ pour?: unknown }>(supabase, cheminVote(f.id, jour, q)).catch(() => ({}) as { pour?: unknown }) : Promise.resolve({} as { pour?: unknown }),
        h ? figurineDesSalles(supabase, h).catch(() => null) : Promise.resolve(null),
      ]);
      const role = roleValide(r.role);
      const pour = s(v.pour);
      // (son rush pour ce rôle : le sien tout de suite, celui des autres à 21 h)
      const rush = role && h && (soir || q === moi) ? await rushVu(supabase, h, roleDe(role)?.rush ?? "").catch(() => null) : null;
      return { q, h, role, pour: membres.includes(pour) && pour !== q ? pour : "", image: fig?.src ?? null, rush };
    }),
  );
  const joueurs = new Set(lus.filter((x) => x.role).map((x) => x.q));
  const suspects: SuspectVu[] = lus.map((x) => {
    const voit = soir || x.q === moi;
    const accuse = soir ? lus.filter((y) => y.pour === x.q && joueurs.has(x.q)).map((y) => y.q) : [];
    return {
      q: x.q,
      prenom: x.q === moi ? "Toi" : f.qui[x.q]?.prenom || "Quelqu’un",
      image: x.image,
      ...(x.q === moi ? { moi: true as const } : {}),
      ...(x.role ? { pret: true as const } : {}),
      ...(x.role && voit ? { role: x.role } : {}),
      ...(x.rush && voit ? { rush: x.rush } : {}),
      ...(accuse.length ? { accuse } : {}),
    };
  });
  const moiLu = lus.find((x) => x.q === moi);
  const max = Math.max(0, ...suspects.map((x) => x.accuse?.length ?? 0));
  const coupables = max > 0 ? suspects.filter((x) => (x.accuse?.length ?? 0) === max).map((x) => x.q) : [];
  return {
    jour,
    affaire: { cle: a.cle, e: a.e, titre: a.titre },
    soir,
    suspects,
    ...(moiLu?.role ? { monRole: moiLu.role } : {}),
    ...(moiLu?.pour ? { monVote: moiLu.pour } : {}),
    ...(coupables.length ? { coupables } : {}),
  };
}

/** 🕵️ L'affaire du jour de sa bande de potes ; `null` : pas de bande, ou il y est seul. */
export async function monAffaire(supabase: Supabase, habitant: Habitant): Promise<AffaireVue | null> {
  const q = qui8(habitant.id);
  const f = await ficheDeMaBandeAmis(supabase, q);
  if (!f || f.membres.length < 2) return null;
  return laVue(supabase, f, q, jourParis());
}

/** Son rôle en un toucher (avant 21 h). La première fois du jour, sa bande est prévenue (une fois par jour et par personne). */
export async function choisirSonRole(supabase: Supabase, habitant: Habitant, role: unknown): Promise<{ affaire?: AffaireVue; error?: string; statut?: number; prevenir?: () => Promise<unknown> }> {
  const r = roleValide(role);
  if (!r) return { error: "Choisis un rôle.", statut: 400 };
  const q = qui8(habitant.id);
  const f = await ficheDeMaBandeAmis(supabase, q);
  if (!f || f.membres.length < 2) return { error: "Ajoute d’abord tes proches à ta table.", statut: 404 };
  if (soirMaintenant()) return { error: "L’interrogatoire est sorti : les rôles sont fermés jusqu’à demain.", statut: 409 };
  const jour = jourParis();
  const avant = roleValide((await lireJson<{ role?: unknown }>(supabase, cheminRole(f.id, jour, q)).catch(() => ({}) as { role?: unknown })).role);
  if (!(await ecrireJson(supabase, cheminRole(f.id, jour, q), { role: r satisfies CleRoleAffaire, le: new Date().toISOString() }))) return { error: "Ton rôle n’est pas parti. Réessaie.", statut: 502 };
  const affaire = await laVue(supabase, f, q, jour);
  if (avant) return { affaire };
  const prenom = f.qui[q]?.prenom || "Ton pote";
  const n = PHRASES_AFFAIRE.notif(prenom, affaire.affaire.titre);
  const autres = f.membres.filter((x) => x !== q).map((x) => f.qui[x]?.h).filter((h): h is string => Boolean(h));
  return { affaire, prevenir: () => Promise.all(autres.map((h) => prevenirUneFoisParJour(supabase, h, "affaire-bande", { ...n, url: ADRESSE_ONGLET, tag: `affaire-${jour}` }).catch(() => "rien"))) };
}

/** Son vote (après 21 h) : un de la table qui a joué un rôle, jamais lui-même. */
export async function voterAffaire(supabase: Supabase, habitant: Habitant, pour: unknown): Promise<{ affaire?: AffaireVue; error?: string; statut?: number }> {
  const q = qui8(habitant.id);
  const f = await ficheDeMaBandeAmis(supabase, q);
  if (!f || f.membres.length < 2) return { error: "Ajoute d’abord tes proches à ta table.", statut: 404 };
  if (!soirMaintenant()) return { error: "On vote à 21 h, après l’interrogatoire.", statut: 409 };
  const jour = jourParis();
  const p = s(pour);
  if (!f.membres.includes(p) || p === q) return { error: "Choisis un suspect.", statut: 400 };
  const joue = roleValide((await lireJson<{ role?: unknown }>(supabase, cheminRole(f.id, jour, p)).catch(() => ({}) as { role?: unknown })).role);
  if (!joue) return { error: "Il n’a pas joué dans l’affaire du jour.", statut: 400 };
  if (!(await ecrireJson(supabase, cheminVote(f.id, jour, q), { pour: p, le: new Date().toISOString() }))) return { error: "Ton vote n’est pas parti. Réessaie.", statut: 502 };
  return { affaire: await laVue(supabase, f, q, jour) };
}
