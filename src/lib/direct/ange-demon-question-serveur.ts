/**
 * 😇😈 TEAM ANGE OU TEAM DÉMON, CÔTÉ SERVEUR (lot V1 ; `ange-demon-question.ts`).
 *
 * - Quand l'ange et le démon ont répondu (`ange-demon-photo-serveur.ts`), la photo, la question et leurs deux répliques
 *   sont gardées en brouillon chez la personne (`<h>/ange-demon/brouillon.*`) : c'est ce brouillon, et rien d'autre, que
 *   « Demander à mes amis » publie (le téléphone n'envoie ni le texte ni la photo une seconde fois).
 * - Publiée, la question vit dans `ange-demon-questions/<id>.json` (+ `.jpg`) ; les votes dans `<id>-votes.json`.
 * - On vote sans compte : un prénom et un jeton sur le téléphone (cookie), un seul vote par téléphone et par question,
 *   jamais de changement de camp. Le vote se ferme 24 h après la publication.
 * - Pas chez les 15-17 ans : le lien part hors de leurs proches (comme la scène du jour).
 */
import { randomBytes } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import type { Habitant } from "./habitant";
import { deposer, ecrireJson, lireJson, signer, telecharger } from "./ma-figurine-serveur";
import { sesDixHuitAns } from "./majorite-serveur";
import { motInterdit } from "./mots-interdits";
import { PRENOM_MAX, VOTE_OUVERT_H, campValide, idQuestionValide, type Camp, type QuestionVue, type QuiFigurines } from "./ange-demon-question";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();

const brouillonJson = (h: string) => `${h}/ange-demon/brouillon.json`;
const brouillonPhoto = (h: string) => `${h}/ange-demon/brouillon.jpg`;
const questionJson = (id: string) => `ange-demon-questions/${id}.json`;
const questionPhoto = (id: string) => `ange-demon-questions/${id}.jpg`;
const votesJson = (id: string) => `ange-demon-questions/${id}-votes.json`;
/** (les questions publiées par personne et par jour) */
const PUBLICATIONS_PAR_JOUR = 10;

type Brouillon = { question: string; ange: string; demon: string; le: string };
type Fiche = { h: string; prenom: string; question: string; ange: string; demon: string; qui: QuiFigurines; cree: string; fin: string };
type Vote = { c: Camp; j: string; p: string; le: string };

/** Garde la dernière réponse de l'ange et du démon, prête à être publiée. */
export async function garderBrouillon(supabase: Supabase, h: string, photo: Buffer, question: string, r: { ange: string; demon: string }): Promise<void> {
  await deposer(supabase, brouillonPhoto(h), photo, "image/jpeg");
  await ecrireJson(supabase, brouillonJson(h), { question, ange: r.ange, demon: r.demon, le: new Date().toISOString() } satisfies Brouillon);
}

const nouvelId = () => {
  const a = "abcdefghijklmnopqrstuvwxyz0123456789";
  return [...randomBytes(12)].map((x) => a[x % a.length]).join("");
};

export async function publierQuestion(supabase: Supabase, moi: Habitant, qui: unknown): Promise<{ id?: string; error?: string; statut?: number }> {
  const adulte = await sesDixHuitAns(supabase, moi.id).catch(() => null);
  if (adulte === false) return { error: "Chez les 15-17 ans, l'ange et le démon restent entre proches.", statut: 403 };
  const b = await lireJson<Brouillon>(supabase, brouillonJson(moi.id));
  if (!s(b.ange) || !s(b.demon)) return { error: "Pose d'abord ta question.", statut: 400 };
  if (motInterdit(`${s(b.question)} ${s(b.ange)} ${s(b.demon)}`)) return { error: "Cette question ne peut pas partir.", statut: 400 };
  // (le compteur du jour, rangé avec le brouillon)
  const jour = new Date().toISOString().slice(0, 10);
  const c = await lireJson<{ jour?: string; n?: number }>(supabase, `${moi.id}/ange-demon/publications.json`);
  const n = c.jour === jour ? Number(c.n) || 0 : 0;
  if (n >= PUBLICATIONS_PAR_JOUR) return { error: "Assez de questions pour aujourd'hui. Reviens demain.", statut: 429 };
  const photo = await telecharger(supabase, brouillonPhoto(moi.id));
  if (!photo) return { error: "La photo n'est plus là. Repose ta question.", statut: 400 };
  const id = nouvelId();
  const maintenant = new Date();
  const fiche: Fiche = {
    h: moi.id,
    prenom: s(moi.prenom).slice(0, PRENOM_MAX),
    question: s(b.question),
    ange: s(b.ange),
    demon: s(b.demon),
    qui: qui === "elodie" ? "elodie" : "kilian",
    cree: maintenant.toISOString(),
    fin: new Date(maintenant.getTime() + VOTE_OUVERT_H * 3600_000).toISOString(),
  };
  if (!(await deposer(supabase, questionPhoto(id), photo, "image/jpeg"))) return { error: "Le lien n'est pas prêt. Réessaie.", statut: 502 };
  if (!(await ecrireJson(supabase, questionJson(id), fiche))) return { error: "Le lien n'est pas prêt. Réessaie.", statut: 502 };
  await ecrireJson(supabase, `${moi.id}/ange-demon/publications.json`, { jour, n: n + 1 });
  return { id };
}

async function lireFiche(supabase: Supabase, id: string): Promise<Fiche | null> {
  const f = await lireJson<Fiche>(supabase, questionJson(id));
  return s(f.h) && s(f.ange) && s(f.demon) ? (f as Fiche) : null;
}

async function lireVotes(supabase: Supabase, id: string): Promise<Vote[]> {
  const v = await lireJson<{ v?: Vote[] }>(supabase, votesJson(id));
  return Array.isArray(v.v) ? v.v.filter((x) => campValide(x?.c) && s(x?.j)) : [];
}

function vue(id: string, f: Fiche, votes: Vote[], photo: string, jeton: string | null): QuestionVue {
  const mien = jeton ? votes.find((x) => x.j === jeton) : undefined;
  return {
    id,
    prenom: f.prenom,
    question: f.question,
    repliques: { ange: f.ange, demon: f.demon },
    qui: f.qui,
    photo,
    score: { ange: votes.filter((x) => x.c === "ange").length, demon: votes.filter((x) => x.c === "demon").length },
    monVote: mien?.c ?? null,
    fin: f.fin,
    ferme: Date.now() >= Date.parse(f.fin),
  };
}

/** Ce que voit celui qui ouvre le lien. `jeton` : celui de son téléphone, s'il en a un. */
export async function questionVue(supabase: Supabase, id: unknown, jeton: string | null): Promise<QuestionVue | null> {
  const i = idQuestionValide(id);
  if (!i) return null;
  const f = await lireFiche(supabase, i);
  if (!f) return null;
  const [votes, photo] = await Promise.all([lireVotes(supabase, i), signer(supabase, questionPhoto(i), 6 * 3600)]);
  return vue(i, f, votes, photo, jeton);
}

/** Voter : un seul vote par téléphone et par question, jamais de changement de camp, rien après la fermeture. */
export async function voter(supabase: Supabase, id: unknown, jeton: string, camp: unknown, prenom: unknown): Promise<{ vue?: QuestionVue; error?: string; statut?: number }> {
  const i = idQuestionValide(id);
  const c = campValide(camp);
  if (!i || !c) return { error: "Vote illisible.", statut: 400 };
  const f = await lireFiche(supabase, i);
  if (!f) return { error: "Ce lien n'existe pas, ou plus.", statut: 404 };
  const p = s(prenom).replace(/\s+/g, " ").slice(0, PRENOM_MAX);
  if (p && motInterdit(p)) return { error: "Choisis un autre prénom.", statut: 400 };
  const votes = await lireVotes(supabase, i);
  const photo = await signer(supabase, questionPhoto(i), 6 * 3600);
  if (votes.some((x) => x.j === jeton)) return { vue: vue(i, f, votes, photo, jeton) };
  if (Date.now() >= Date.parse(f.fin)) return { error: "Le vote est fermé.", statut: 409 };
  votes.push({ c, j: jeton, p, le: new Date().toISOString() });
  if (!(await ecrireJson(supabase, votesJson(i), { v: votes }))) return { error: "Le vote n'est pas passé. Réessaie.", statut: 502 };
  return { vue: vue(i, f, votes, photo, jeton) };
}
