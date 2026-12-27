/**
 * 🌷 LES ATTENTIONS À VIVRE, CÔTÉ SERVEUR (`docs/univers/album.md` § 36). La forme : `mini-attentions.ts`. Une attention est un message de
 * leur conversation (`mini-amis-serveur.ts`) ; celle qui attend le réveil, la pluie ou un mot de l'autre est rangée à côté (`attend`),
 * et l'autre n'en sait rien jusque-là. Rien ne tourne en fond : on regarde si c'est le moment quand il ouvre ClikMe.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { PLUS_LA, baseDesPieces, dire, droitsEntre, ecrireFil, filPublic, lireFil, roleMontre, type Resultat, type SansDate, type UneAttention } from "./mini-amis-serveur";
import { attentionDe, pourTousLesAges, quandsDe, traitRecu } from "./mini-attentions";
import { estRoleMini, type Carnet, type FilPublic, type RoleMini } from "./mini-clikme";
import { lireCarnet, nouvelId } from "./mini-clikme-serveur";
import { recevoirPiece } from "./mini-pieces-serveur";
import { motInterdit } from "./mots-interdits";
import { court } from "./serie-pro-semaine";
import { villeSlug } from "./ville";

type Supabase = ReturnType<typeof createAdminClient>;
/** (chacun, dans une même conversation) */
const PAR_JOUR = 40;
const QUI_ATTENDENT = 5;

/** 🌷 Il l'a préparée, elle part (ou elle attend son moment). `films` : ceux qui marchent, à filmer si ce n'est pas déjà fait. */
export async function envoyerAttention(supabase: Supabase, c: Carnet, ami: unknown, recu: unknown): Promise<Resultat<{ fil: FilPublic; films: { carnet: Carnet; role: RoleMini }[] }>> {
  const a = c.amis?.find((x) => x.id === ami);
  const x = a && (await lireCarnet(supabase, a.id));
  if (!a || !x) return PLUS_LA;
  const p = (recu && typeof recu === "object" ? recu : {}) as Record<string, unknown>;
  const quoi = attentionDe(p.attention);
  if (!quoi) return { erreur: "Quelle attention ?", statut: 400 };
  const droit = droitsEntre(c, x);
  if (!pourTousLesAges(quoi.cle) && droit !== "oui") return { erreur: droit === "age" ? "Ta date de naissance d’abord." : "Ici, seulement pour faire plaisir.", statut: 403 };
  const mot = quoi.mot ? court(p.mot, quoi.mot.max) : "";
  if (quoi.mot && !mot) return { erreur: "Écris-lui un mot.", statut: 400 };
  if (mot && motInterdit(mot)) return { erreur: "Pas ce mot-là. Trouve mieux !", statut: 400 };
  const trait = traitRecu(p.trait);
  if (quoi.dessine && !trait.length) return { erreur: "Trace-la du bout du doigt.", statut: 400 };
  const f = await lireFil(supabase, c.id, a.id);
  const jour = new Date().toISOString().slice(0, 10);
  const miennes = (f.attend ?? []).filter((m) => m.de === c.id);
  if ([...f.messages, ...miennes].filter((m) => m.quoi === "attention" && m.de === c.id && m.le.startsWith(jour)).length >= PAR_JOUR) return { erreur: "Vous avez beaucoup partagé ! La suite demain.", statut: 429 };
  const quand = quandsDe(quoi.cle, Boolean(villeSlug(x.ville))).find((q) => q === p.quand);
  if (quand && miennes.length >= QUI_ATTENDENT) return { erreur: `Cinq attentions attendent déjà ${a.prenom}.`, statut: 429 };
  const role = estRoleMini(p.role) && c.roles[p.role] ? p.role : (roleMontre(f, c) ?? c.role);
  const m: SansDate<UneAttention> = { quoi: "attention", attention: quoi.cle, role, ...(mot ? { mot } : {}), ...(trait.length ? { trait } : {}) };
  if (quoi.voix) {
    // (🎙️ les règles d'un message vocal)
    const v = await recevoirPiece(supabase, { base: baseDesPieces(c.id, a.id), piece: { quoi: "vocal", donnees: p.donnees }, carnet: c, fichiers: droit, mots: () => "" });
    if ("erreur" in v) return v;
    if (v.piece.quoi === "vocal") m.voix = { fichier: v.piece.fichier, duree: v.piece.duree };
  }
  const films: { carnet: Carnet; role: RoleMini }[] = [];
  if (quoi.cle === "balade") {
    // (celui que l'autre montre déjà ici ; il n'en montre aucun : on marche seul)
    m.cible = roleMontre(f, x) ?? undefined;
    if (c.roles[role]) films.push({ carnet: c, role });
    if (m.cible) films.push({ carnet: x, role: m.cible });
  }
  if (quand) await ecrireFil(supabase, c.id, a.id, { ...f, attend: [...(f.attend ?? []), { id: nouvelId(10), de: c.id, le: new Date().toISOString(), ...m, quand }] });
  else await dire(supabase, c.id, a.id, m);
  const r = await filPublic(supabase, c, a.id);
  return "erreur" in r ? r : { fil: r.fil, films };
}

/** 🫴 Il l'a vécue, une seule fois ; à une invitation, il répond : l'autre est prévenu. */
export async function vivreAttention(supabase: Supabase, c: Carnet, ami: unknown, message: unknown, oui: unknown): Promise<Resultat<{ fil: FilPublic }>> {
  const a = c.amis?.find((x) => x.id === ami);
  if (!a) return PLUS_LA;
  const f = await lireFil(supabase, c.id, a.id);
  const m = f.messages.find((x): x is UneAttention => x.quoi === "attention" && x.id === message && x.de === a.id);
  if (!m) return { erreur: "Elle n’est plus là.", statut: 404 };
  if (m.vecue) return filPublic(supabase, c, a.id);
  const invite = Boolean(attentionDe(m.attention)?.invite);
  if (invite && typeof oui !== "boolean") return { erreur: "Oui ou non ?", statut: 400 };
  if (!pourTousLesAges(m.attention) && droitsEntre(c, await lireCarnet(supabase, a.id)) !== "oui") return { erreur: "Ici, seulement pour faire plaisir.", statut: 403 };
  const vecue: UneAttention = { ...m, vecue: new Date().toISOString(), ...(invite ? { oui: oui === true } : {}) };
  await ecrireFil(supabase, c.id, a.id, { ...f, messages: f.messages.map((x) => (x === m ? vecue : x)) });
  if (invite) await dire(supabase, c.id, a.id, { quoi: "reponse", attention: m.attention, oui: oui === true, mot: m.mot ?? "" });
  return filPublic(supabase, c, a.id);
}
