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
import { after } from "next/server";
import type { createAdminClient } from "@/lib/supabase/admin";
import type { Habitant } from "./habitant";
import { deposer, ecrireJson, lireJson, signer, telecharger } from "./ma-figurine-serveur";
import { sesDixHuitAns } from "./majorite-serveur";
import { motInterdit } from "./mots-interdits";
import { PRENOM_MAX, VOTE_OUVERT_H, campValide, idQuestionValide, type Camp, type Equipier, type QuestionDuFil, type QuestionVue, type QuiFigurines, PHRASES_VERDICT, gagnantDu } from "./ange-demon-question";
import { prevenirUnHabitant } from "./push-salons";
import { amisDe, cacheQui, quiEst } from "./scene-du-jour-serveur";
import { rushVu } from "./rushes-serveur";
import { reactionRushValide } from "./scene-du-jour";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();

const brouillonJson = (h: string) => `${h}/ange-demon/brouillon.json`;
const brouillonPhoto = (h: string) => `${h}/ange-demon/brouillon.jpg`;
const questionJson = (id: string) => `ange-demon-questions/${id}.json`;
const questionPhoto = (id: string) => `ange-demon-questions/${id}.jpg`;
const votesJson = (id: string) => `ange-demon-questions/${id}-votes.json`;
/** (lot V3) quand l'auteur a été prévenu : le dernier score, et le verdict */
const notifJson = (id: string) => `ange-demon-questions/${id}-notif.json`;
/** (lot V3) au plus une notification de score toutes les dix minutes, par question */
const NOTIF_ECART_MS = 10 * 60_000;
/** (les questions publiées par personne et par jour) */
const PUBLICATIONS_PAR_JOUR = 10;

type Brouillon = { question: string; ange: string; demon: string; le: string };
type Fiche = { h: string; prenom: string; question: string; ange: string; demon: string; qui: QuiFigurines; cree: string; fin: string };
/** `h`, `r` : (lot V2) voté depuis l'appli, sa figurine et sa réaction (un rush de réaction). */
type Vote = { c: Camp; j: string; p: string; le: string; h?: string; r?: string };
/** (lot V2) les questions de chacun, pour le fil de ses amis */
const sesQuestions = (h: string) => `${h}/ange-demon/questions.json`;
/** (un vote depuis l'appli : le jeton, c'est lui) */
const jetonDe = (h: string) => `h:${h}`;
/** (le fil montre les questions des deux derniers jours : ouvertes, puis fermées) */
const FIL_JOURS = 2;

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
  // (🎭 lot V2 : rangée chez lui, pour le fil de ses amis ; les plus récentes, vingt au plus)
  const l = await lireJson<{ q?: { id: string; cree: string }[] }>(supabase, sesQuestions(moi.id));
  await ecrireJson(supabase, sesQuestions(moi.id), { q: [{ id, cree: fiche.cree }, ...(Array.isArray(l.q) ? l.q : [])].slice(0, 20) });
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
  const score = { ange: votes.filter((x) => x.c === "ange").length, demon: votes.filter((x) => x.c === "demon").length };
  const ferme = Date.now() >= Date.parse(f.fin);
  return {
    id,
    prenom: f.prenom,
    question: f.question,
    repliques: { ange: f.ange, demon: f.demon },
    qui: f.qui,
    photo,
    score,
    monVote: mien?.c ?? null,
    fin: f.fin,
    ferme,
    gagnant: ferme ? gagnantDu(score) : null,
  };
}

/** Ce que voit celui qui ouvre le lien. `jeton` : celui de son téléphone, s'il en a un. */
export async function questionVue(supabase: Supabase, id: unknown, jeton: string | null): Promise<QuestionVue | null> {
  const i = idQuestionValide(id);
  if (!i) return null;
  const f = await lireFiche(supabase, i);
  if (!f) return null;
  const [votes, photo] = await Promise.all([lireVotes(supabase, i), signer(supabase, questionPhoto(i), 6 * 3600)]);
  const v = vue(i, f, votes, photo, jeton);
  if (v.ferme) plusTard(() => prevenirDuVerdict(supabase, i, f, v));
  return v;
}

/** Voter : un seul vote par téléphone et par question, jamais de changement de camp, rien après la fermeture. */
export async function voter(supabase: Supabase, id: unknown, jeton: string, camp: unknown, prenom: unknown, depuisAppli?: { h: string; r?: string }): Promise<{ vue?: QuestionVue; error?: string; statut?: number }> {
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
  if (depuisAppli?.h === f.h) return { error: "C'est ta question : ce sont tes amis qui votent.", statut: 400 };
  votes.push({ c, j: jeton, p, le: new Date().toISOString(), ...(depuisAppli ? { h: depuisAppli.h, ...(depuisAppli.r ? { r: depuisAppli.r } : {}) } : {}) });
  if (!(await ecrireJson(supabase, votesJson(i), { v: votes }))) return { error: "Le vote n'est pas passé. Réessaie.", statut: 502 };
  const v = vue(i, f, votes, photo, jeton);
  plusTard(() => prevenirDuScore(supabase, i, f, v));
  return { vue: v };
}

// ─── 🎭 LOT V2 : DANS LE FIL FIGURINES ────────────────────────────────────────────────────────────────────────────
/**
 * Les questions de ses amis (et les siennes) des deux derniers jours, avec les deux équipes. Seuls ses amis des deux
 * côtés les voient (comme la scène du jour) ; le lien WhatsApp, lui, s'ouvre pour tous.
 */
export async function questionsDuFil(supabase: Supabase, moi: Habitant): Promise<QuestionDuFil[]> {
  const amis = await amisDe(supabase, moi.id).catch(() => [] as string[]);
  const depuis = Date.now() - FIL_JOURS * 86_400_000;
  const listes = await Promise.all(
    [moi.id, ...amis].map(async (h) => {
      const l = await lireJson<{ q?: { id: string; cree: string }[] }>(supabase, sesQuestions(h));
      return (Array.isArray(l.q) ? l.q : []).filter((x) => idQuestionValide(x?.id) && Date.parse(x.cree) >= depuis);
    }),
  );
  const ids = listes.flat().sort((a, b) => b.cree.localeCompare(a.cree)).slice(0, 12);
  const cache = cacheQui();
  const vues = await Promise.all(
    ids.map(async ({ id }): Promise<QuestionDuFil | null> => {
      const f = await lireFiche(supabase, id);
      if (!f) return null;
      const [votes, photo] = await Promise.all([lireVotes(supabase, id), signer(supabase, questionPhoto(id), 6 * 3600)]);
      const equipiers = await Promise.all(
        votes.slice(-40).map(async (v): Promise<{ c: Camp; e: Equipier }> => {
          const r = v.h ? reactionRushValide(v.r) : null;
          const [q, rush] = await Promise.all([v.h ? quiEst(supabase, v.h, cache) : Promise.resolve(null), v.h && r ? rushVu(supabase, v.h, r).catch(() => null) : Promise.resolve(null)]);
          return {
            c: v.c,
            e: { prenom: q?.prenom || v.p || "?", ...(q ? { image: q.image } : {}), ...(rush && r ? { rush: { cle: r, ...rush } } : {}), ...(v.h === moi.id ? { moi: true as const } : {}) },
          };
        }),
      );
      const v = vue(id, f, votes, photo, jetonDe(moi.id));
      if (v.ferme) plusTard(() => prevenirDuVerdict(supabase, id, f, v));
      return {
        ...v,
        equipes: { ange: equipiers.filter((x) => x.c === "ange").map((x) => x.e), demon: equipiers.filter((x) => x.c === "demon").map((x) => x.e) },
        mienne: f.h === moi.id,
        cree: f.cree,
      };
    }),
  );
  return vues.filter((x): x is QuestionDuFil => Boolean(x));
}

/** Voter depuis l'appli, avec la réaction de sa figurine (un de ses rushes de réaction déjà tournés, ou aucune). */
export async function voterAvecSaFigurine(supabase: Supabase, moi: Habitant, id: unknown, camp: unknown, rush: unknown): Promise<{ question?: QuestionDuFil; error?: string; statut?: number }> {
  const i = idQuestionValide(id);
  if (!i) return { error: "Vote illisible.", statut: 400 };
  const f = await lireFiche(supabase, i);
  if (!f) return { error: "Cette question n'existe plus.", statut: 404 };
  if (f.h !== moi.id && !(await amisDe(supabase, f.h).catch(() => [] as string[])).includes(moi.id)) return { error: "Seuls ses amis votent ici.", statut: 403 };
  const r = reactionRushValide(rush);
  if (r && !(await rushVu(supabase, moi.id, r).catch(() => null))) return { error: "Ce plan de ton Mini-moi n'est pas encore tourné.", statut: 409 };
  const v = await voter(supabase, i, jetonDe(moi.id), camp, moi.prenom, { h: moi.id, ...(r ? { r } : {}) });
  if (!v.vue) return { error: v.error, statut: v.statut };
  const q = (await questionsDuFil(supabase, moi)).find((x) => x.id === i);
  return q ? { question: q } : { error: "Le vote est passé. Recharge.", statut: 202 };
}

// ─── 🔔⚖️ LOT V3 : LA NOTIFICATION À L'AUTEUR, ET LE VERDICT ──────────────────────────────────────────────────────────
/**
 * Après la réponse, sans la retarder (`after`) ; hors d'une requête (essais), tout de suite. Une erreur n'empêche rien.
 */
function plusTard(f: () => Promise<unknown>) {
  const sur = () => f().catch(() => undefined);
  try {
    after(sur);
  } catch {
    void sur();
  }
}

type Notif = { score?: string; verdict?: string };

/**
 * « Ton démon mène 10 à 4 » : groupée, une toutes les dix minutes au plus par question (les votes entre deux sont dans la
 * suivante), et elle remplace la précédente sur le téléphone (même `tag`). Jamais après la fermeture : le verdict suit.
 */
async function prevenirDuScore(supabase: Supabase, id: string, f: Fiche, v: QuestionVue): Promise<void> {
  if (v.ferme) return;
  const n = await lireJson<Notif>(supabase, notifJson(id));
  if (n.score && Date.now() - Date.parse(n.score) < NOTIF_ECART_MS) return;
  await ecrireJson(supabase, notifJson(id), { ...n, score: new Date().toISOString() } satisfies Notif);
  await prevenirUnHabitant(supabase, f.h, {
    titre: PHRASES_VERDICT.titreNotif,
    corps: `${PHRASES_VERDICT.mene(v.score)}${f.question ? ` · « ${f.question.slice(0, 70)} »` : ""}`,
    url: `/ange-ou-demon/${id}`,
    tag: `ange-demon-${id}`,
  });
}

/**
 * Le verdict, une seule fois : à la première lecture de la question après la fermeture (sa page, son aperçu, ou le fil
 * d'un ami). Pas de tâche planifiée : elle coûterait du calcul pour rien. Personne n'a voté : rien ne sonne.
 */
async function prevenirDuVerdict(supabase: Supabase, id: string, f: Fiche, v: QuestionVue): Promise<void> {
  if (!v.gagnant || v.gagnant === "personne") return;
  const n = await lireJson<Notif>(supabase, notifJson(id));
  if (n.verdict) return;
  await ecrireJson(supabase, notifJson(id), { ...n, verdict: new Date().toISOString() } satisfies Notif);
  await prevenirUnHabitant(supabase, f.h, {
    titre: PHRASES_VERDICT.notifVerdict,
    corps: `${PHRASES_VERDICT.titre(v.gagnant)} : ${PHRASES_VERDICT.score(v.score)}`,
    url: `/ange-ou-demon/${id}`,
    tag: `ange-demon-${id}`,
  });
}
