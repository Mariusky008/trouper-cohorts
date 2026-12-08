/**
 * 🤖 LA BANDE DES POTES IA — LE SERVEUR DU LOT P2 (`docs/univers/potes-ia.md`, sections 4, 6 et 8).
 *
 * Tant que sa vraie bande n'est pas formée, chacun a quatre potes IA dans Mes groupes, s'il les a acceptés (« 4 potes IA
 * pour démarrer »). Ils répondent quand on leur écrit (un, ou deux si Bavards), à propos de la vidéo du jour de ses
 * passions dont ils ont la fiche ; 40 messages de potes IA par jour au plus ; ⏸️ En pause : personne ne répond.
 *
 * LE SEAU : `potes-ia/habitants/<habitant>.json` = `EtatBandeIA` (ses choix, ses réglages, les 60 derniers messages, le
 * compte du jour) ; il part avec le compte (le balayage d’un compte supprimé efface les fichiers qui le nomment). Les réponses signalées :
 * `potes-ia/signales.json` (les 200 dernières), relues par l'administrateur.
 *
 * Les potes IA ne comptent nulle part : rien de ce qui se passe ici ne touche la frise, les camps, le vote ni le baromètre.
 *
 * FICHIER SERVEUR.
 */
import { randomBytes } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import type { Habitant } from "./habitant";
import { jourParis } from "@/lib/jour-paris";
import { enSilence, signaler } from "@/lib/signaler";
import { SEAU_FIGURINES, ecrireJson, lireJson } from "./ma-figurine-serveur";
import { maBandeId, mesLiens } from "./bande-serveur";
import { qui8 } from "./talkie-serveur";
import { TROIS_BANDES } from "./mes-bandes";
import { maisonDeMoi, mesCaches } from "./salons-ouverts-serveur";
import { figurineDesSalles } from "./ma-maison-serveur";
import { lirePassions } from "./passions-serveur";
import { lireSelection } from "./selection-serveur";
import { THEMES_DECOUVRIR, themeDe, type IdTheme } from "./decouvrir";
import { motInterdit } from "./mots-interdits";
import { lireFiche, reponseDUnPote, tourDuelDUnPote } from "./potes-ia-serveur";
import {
  POTES_IA,
  DUEL_ENTRAINEMENT,
  MESURE_POTES_IA,
  POTES_IA_REGLES,
  PHRASES_DERRIERE,
  PHRASES_DUEL_IA,
  ajouterJours,
  campsDuDuel,
  messageDuJour,
  mesurePotesIA,
  motDeFin,
  monTourValide,
  salleDuDuel,
  nettoyerReponse,
  parlesAvec,
  placerDerriere,
  quiAnnonce,
  vueDerriere,
  potePourCle,
  quiRepondSelon,
  reglageValide,
  versConversation,
  type ClePoteIA,
  type ArmeEntrainement,
  type CleModelePote,
  type DerriereVue,
  type DuelEntrainement,
  type MesurePotesIA,
  type ResumeMesure,
  type MessagePoteIA,
  type ReglagePotes,
  type VideoBandeIA,
  type VueBandeIA,
} from "./potes-ia";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
type Resultat<T> = T & { error?: string; statut?: number };

export const cheminEtatBandeIA = (h: string) => `potes-ia/habitants/${h}.json`;
const CHEMIN_SIGNALES = "potes-ia/signales.json";
const MESSAGES_GARDES = 60;
const ID_YOUTUBE = /^[A-Za-z0-9_-]{11}$/;

type EtatBandeIA = {
  choix?: "oui" | "non";
  reglage?: ReglagePotes;
  retires?: ClePoteIA[];
  messages?: MessagePoteIA[];
  /** le compte des messages de potes IA du jour */
  jour?: string;
  n?: number;
  /** 👀 (lot P3) derrière quel pote chaque vrai lien grandit (clé du baromètre → pote) : la place ne saute pas */
  derriere?: Record<string, ClePoteIA>;
  /** les tailles vues : `t` celles d'avant aujourd'hui (pour « Quelqu'un se rapproche »), `d` les dernières */
  vus?: { jour: string; t: Record<string, number>; d: Record<string, number> };
  /** ceux pour qui un pote IA a déjà dit « Je lui laisse ma place » */
  adieux?: string[];
  /** ⚔️ (lot P4) le dernier duel d'entraînement, le compte du jour, les armes déjà essayées */
  duel?: DuelEntrainement;
  duels?: { jour: string; n: number };
  armes?: ArmeEntrainement[];
  /** 📊 (lot P5) la mesure : les jours de visite (30 au plus), le premier, mes messages par jour (14 jours), les duels */
  visites?: string[];
  debut?: string;
  ecrits?: Record<string, number>;
  duelsTotal?: number;
  premierDuel?: number;
  /** 📺 le jour du dernier message d'eux-mêmes */
  spontane?: string;
};

const nouvelId = () => randomBytes(6).toString("hex");
const modeleDesPotes = (): CleModelePote => (s(process.env.POTES_IA_MODELE) === "gpt" ? "gpt" : "haiku");
const lireEtat = (supabase: Supabase, h: string) => lireJson<EtatBandeIA>(supabase, cheminEtatBandeIA(h)).catch(() => ({}) as Partial<EtatBandeIA>);
const potesLa = (e: Partial<EtatBandeIA>, cedes: readonly ClePoteIA[] = []) => POTES_IA.filter((p) => !(e.retires ?? []).includes(p.k) && !cedes.includes(p.k));
const duelsDuJour = (e: Partial<EtatBandeIA>, jour: string) => (e.duels?.jour === jour ? Number(e.duels.n) || 0 : 0);
const reposDuJour = (e: Partial<EtatBandeIA>, jour: string) => e.jour === jour && (Number(e.n) || 0) >= POTES_IA_REGLES.plafondJour;

/** La vidéo dont la bande parle : la première vidéo du jour de ses passions qui a sa fiche (sinon la première de ses passions). */
async function laVideoDuJour(supabase: Supabase, passions: readonly IdTheme[], jeunes: boolean, demandee?: string): Promise<VideoBandeIA | null> {
  const jour = jourParis();
  const themes = (passions.length ? passions : THEMES_DECOUVRIR.slice(0, 3).map((t) => t.id)).filter((t) => !(jeunes && themeDe(t)?.adultes));
  const candidates: { id: string; titre: string; theme: IdTheme }[] = [];
  for (const t of themes) {
    const sel = await lireSelection(supabase, jour, t, jeunes).catch(() => null);
    for (const v of (sel?.videos ?? []).slice(0, 6)) if (ID_YOUTUBE.test(s(v.id))) candidates.push({ id: v.id, titre: s(v.titre), theme: t });
  }
  if (!candidates.length) return null;
  const voulue = demandee ? candidates.find((c) => c.id === demandee) : undefined;
  if (voulue) return { ...voulue, fiche: Boolean(await lireFiche(supabase, voulue.id)) };
  for (const c of candidates.slice(0, 12)) {
    if (await lireFiche(supabase, c.id)) return { ...c, fiche: true };
  }
  return { ...candidates[0], fiche: false };
}


/**
 * 👀 Les vrais potes qui grandissent derrière (lot P3) : les liens du baromètre (`mesLiens`), placés derrière un pote IA.
 * Rend ce que l'écran voit, et l'état à garder (la place de chacun, les tailles vues, l'adieu du pote IA qui laisse sa
 * place, écrit une fois dans la bande). Ne lit rien de nouveau : la chaleur est celle du baromètre.
 */
async function suivreDerriere(supabase: Supabase, moi: Habitant, e: Partial<EtatBandeIA>, maintenant: number): Promise<{ derriere: DerriereVue[]; etat: Partial<EtatBandeIA> | null }> {
  const q = qui8(moi.id);
  const caches = await mesCaches(supabase, moi.id).catch(() => [] as string[]);
  const { liens } = await mesLiens(supabase, q, new Set(caches), maintenant);
  const places = placerDerriere(
    liens.map((l) => ({ cle: l.q, chaleur: l.chaleur, niveau: l.niveau, prenom: l.prenom, figurine: l.figurine })),
    e.derriere ?? {},
    parlesAvec(e.messages ?? []),
  );
  const jour = jourParis(new Date(maintenant));
  const vus = e.vus && e.vus.jour === jour ? e.vus : { jour, t: { ...(e.vus?.d ?? {}) }, d: { ...(e.vus?.d ?? {}) } };
  const derriere = places.map(({ lien, pote }) => vueDerriere(lien, pote, vus.t[lien.cle]));
  // (l'adieu : le pote IA encore là dit au revoir, une fois par vrai pote)
  const adieux = new Set(e.adieux ?? []);
  const nouveaux: MessagePoteIA[] = [];
  for (const { lien, pote } of places) {
    if (lien.niveau !== 3 || adieux.has(lien.cle)) continue;
    adieux.add(lien.cle);
    if (!(e.retires ?? []).includes(pote)) nouveaux.push({ id: nouvelId(), de: pote, texte: PHRASES_DERRIERE.adieu, le: maintenant });
  }
  const memoire = Object.fromEntries(places.map(({ lien, pote }) => [lien.cle, pote]));
  const d = Object.fromEntries(places.map(({ lien }, i) => [lien.cle, derriere[i].taille]));
  const change =
    nouveaux.length > 0 ||
    JSON.stringify(memoire) !== JSON.stringify(e.derriere ?? {}) ||
    JSON.stringify({ jour: vus.jour, t: vus.t, d }) !== JSON.stringify(e.vus ?? null) ||
    adieux.size !== (e.adieux ?? []).length;
  if (!change) return { derriere, etat: null };
  return {
    derriere,
    etat: { ...e, derriere: memoire, vus: { jour: vus.jour, t: vus.t, d }, adieux: [...adieux].slice(-40), messages: [...(e.messages ?? []), ...nouveaux].slice(-MESSAGES_GARDES) },
  };
}

/** Ma bande des potes IA, telle que l'écran la montre. */
export async function maBandeIA(supabase: Supabase, moi: Habitant, o: { video?: string; maintenant?: number } = {}): Promise<VueBandeIA> {
  const maintenant = o.maintenant ?? Date.now();
  const [lu, bandeId, maison, passions, figurine] = await Promise.all([
    lireEtat(supabase, moi.id),
    maBandeId(supabase, qui8(moi.id)).catch(enSilence("potes IA · ma bande", null)),
    maisonDeMoi(supabase, moi.id).catch(() => null),
    lirePassions(supabase, moi.id).catch(() => null),
    figurineDesSalles(supabase, moi.id).catch(() => null),
  ]);
  let e = lu;
  let change = false;
  const jour = jourParis(new Date(maintenant));
  const jeunes = maison === "jeunes";
  const mesPassions = (passions?.passions ?? []) as IdTheme[];
  const choix = e.choix === "oui" || e.choix === "non" ? e.choix : null;
  // (👀 lot P3 : tant que la vraie bande n'est pas formée, les vrais potes grandissent derrière)
  let derriere: DerriereVue[] = [];
  // (🪑 trois bandes distinctes, 8 décembre 2026 : plus personne ne grandit derrière les potes IA — tes futurs potes ont
  // leur propre carte ; `TROIS_BANDES` éteint remet la règle du lot P3)
  if (choix === "oui" && !bandeId && !TROIS_BANDES) {
    const suivi = await suivreDerriere(supabase, moi, e, maintenant).catch(enSilence("potes IA · derrière", null));
    if (suivi) {
      derriere = suivi.derriere;
      if (suivi.etat) {
        e = suivi.etat;
        change = true;
      }
    }
  }
  const cedes = derriere.filter((x) => x.niveau === 3).map((x) => x.pote);
  const video = choix === "oui" ? await laVideoDuJour(supabase, mesPassions, jeunes, o.video).catch(enSilence("potes IA · la vidéo du jour", null)) : null;
  // (📺 lot P5 : au plus un message par jour d'eux-mêmes, une nouvelle vidéo de mes passions ; jamais en pause, jamais de
  // notification, jamais après le plafond)
  const potesIci = potesLa(e, cedes).map((p) => p.k);
  if (choix === "oui" && (!bandeId || TROIS_BANDES) && video?.fiche && e.spontane !== jour && (reglageValide(e.reglage) ?? "discrets") !== "pause" && !reposDuJour(e, jour)) {
    const qui = quiAnnonce(potesIci, jour);
    const fiche = qui ? await lireFiche(supabase, video.id).catch(() => null) : null;
    if (qui && fiche) {
      const t = themeDe(video.theme ?? "");
      const mot = messageDuJour(video, t ? { e: t.e, nom: t.nom } : null, fiche);
      const m: MessagePoteIA = { id: nouvelId(), de: qui, texte: mot.texte, le: maintenant, video: video.id, ...(mot.instants ? { instants: mot.instants } : {}) };
      const n = e.jour === jour ? Number(e.n) || 0 : 0;
      e = { ...e, spontane: jour, messages: [...(e.messages ?? []), m].slice(-MESSAGES_GARDES), jour, n: n + 1 };
      change = true;
    }
  }
  // (📊 la mesure : le jour de la visite, une fois par jour)
  // (pas pour qui a déjà sa vraie bande sans avoir jamais vu la proposition)
  if (!(e.visites ?? []).includes(jour) && !(bandeId && choix === null)) {
    e = { ...e, debut: e.debut ?? jour, visites: [...(e.visites ?? []), jour].slice(-MESURE_POTES_IA.visitesGardees) };
    change = true;
  }
  if (change) await ecrireJson(supabase, cheminEtatBandeIA(moi.id), e).catch(enSilence("potes IA · garder", null));
  return {
    choix,
    reglage: reglageValide(e.reglage) ?? "discrets",
    potes: potesLa(e, cedes).map((p) => p.k),
    messages: (e.messages ?? []).slice(-MESSAGES_GARDES),
    video,
    repos: reposDuJour(e, jour),
    jeunes,
    vraieBande: Boolean(bandeId),
    passions: mesPassions.map((t) => themeDe(t)?.nom ?? t),
    figurine: figurine?.src ?? null,
    derriere,
    vraie100: cedes.length >= POTES_IA.length,
    duel: e.duel ?? null,
    armes: e.armes ?? [],
    duelsRestants: Math.max(0, DUEL_ENTRAINEMENT.parJour - duelsDuJour(e, jour)),
  };
}

/** « Dire bonjour à ma bande » (oui) ou « Sans potes IA, merci » (non) ; « Reprendre mes potes IA » (oui). */
export async function choisirBandeIA(supabase: Supabase, moi: Habitant, choix: unknown): Promise<Resultat<{ bande?: VueBandeIA }>> {
  if (choix !== "oui" && choix !== "non") return { error: "Oui ou non ?", statut: 400 };
  const e = await lireEtat(supabase, moi.id);
  await ecrireJson(supabase, cheminEtatBandeIA(moi.id), { ...e, choix, ...(choix === "oui" ? { retires: [] } : {}) });
  return { bande: await maBandeIA(supabase, moi) };
}

/** Le réglage (Bavards, Discrets, En pause), ou retirer un pote. */
export async function reglerBandeIA(supabase: Supabase, moi: Habitant, p: Record<string, unknown>): Promise<Resultat<{ bande?: VueBandeIA }>> {
  const e = await lireEtat(supabase, moi.id);
  const reglage = reglageValide(p.reglage);
  const retirer = potePourCle(p.retirer);
  if (!reglage && !retirer) return { error: "Quel réglage ?", statut: 400 };
  const retires = retirer ? [...new Set([...(e.retires ?? []), retirer.k])] : e.retires ?? [];
  await ecrireJson(supabase, cheminEtatBandeIA(moi.id), { ...e, ...(reglage ? { reglage } : {}), retires, ...(retires.length >= POTES_IA.length ? { choix: "non" } : {}) });
  return { bande: await maBandeIA(supabase, moi) };
}

/**
 * J'écris à ma bande : mon message est gardé, puis un pote (ou deux) répond, l'un après l'autre (le second lit le premier).
 * Le plafond du jour atteint, ou ⏸️ En pause : mon message reste, personne ne répond.
 */
export async function ecrireABandeIA(supabase: Supabase, moi: Habitant, p: Record<string, unknown>, maintenant = Date.now()): Promise<Resultat<{ bande?: VueBandeIA; nouveaux?: MessagePoteIA[] }>> {
  const texte = s(p.texte).replace(/\s+/g, " ").slice(0, POTES_IA_REGLES.messageMax);
  if (!texte) return { error: "Écris quelque chose 🙂", statut: 400 };
  if (motInterdit(texte)) return { error: "Ce message ne passe pas. Écris autre chose 🙂", statut: 400 };
  // (la vue d'abord : elle peut garder l'adieu d'un pote IA ; l'état se relit ensuite. Une fois la vraie bande formée,
  // les potes IA restent là pour s'entraîner)
  const vue = await maBandeIA(supabase, moi, { video: s(p.video) || undefined, maintenant });
  if (vue.choix !== "oui") return { error: "Tes potes IA ne sont pas là.", statut: 409 };
  const e = await lireEtat(supabase, moi.id);
  const jour = jourParis(new Date(maintenant));
  const mien: MessagePoteIA = { id: nouvelId(), de: "moi", texte, le: maintenant, ...(vue.video ? { video: vue.video.id } : {}) };
  let messages = [...(e.messages ?? []), mien];
  let n = e.jour === jour ? Number(e.n) || 0 : 0;
  const nouveaux: MessagePoteIA[] = [mien];
  const reglage = reglageValide(e.reglage) ?? "discrets";
  const potes = vue.potes.map((k) => potePourCle(k)).filter((x): x is NonNullable<typeof x> => Boolean(x));
  if (n < POTES_IA_REGLES.plafondJour && reglage !== "pause" && potes.length) {
    const dernier = [...messages].reverse().find((m) => m.de !== "moi")?.de as ClePoteIA | undefined;
    const qui = quiRepondSelon(reglage, texte, dernier ?? null, randomBytes(2).readUInt16BE(0) / 65536, potes).slice(0, POTES_IA_REGLES.plafondJour - n);
    const fiche = vue.video?.fiche ? await lireFiche(supabase, vue.video.id) : null;
    for (const pote of qui) {
      const r = await reponseDUnPote(modeleDesPotes(), pote, fiche, versConversation(messages.slice(-POTES_IA_REGLES.historique)), {
        prenom: s(moi.prenom) || undefined,
        passions: vue.passions,
        jeunes: vue.jeunes,
      });
      if (r.erreur) signaler("potes IA · réponse", new Error(r.erreur));
      if (!r.texte) continue;
      const net = nettoyerReponse(r.texte, pote, fiche);
      const m: MessagePoteIA = { id: nouvelId(), de: pote.k, texte: net?.texte ?? r.texte, le: Date.now(), ...(net?.instants.length ? { instants: net.instants } : {}), ...(vue.video ? { video: vue.video.id } : {}) };
      messages = [...messages, m];
      nouveaux.push(m);
      n++;
    }
  }
  const ecrits = Object.fromEntries(Object.entries({ ...(e.ecrits ?? {}), [jour]: (e.ecrits?.[jour] ?? 0) + 1 }).filter(([j]) => j >= ajouterJours(jour, -13)));
  await ecrireJson(supabase, cheminEtatBandeIA(moi.id), { ...e, messages: messages.slice(-MESSAGES_GARDES), jour, n, ecrits });
  return { bande: { ...vue, messages: messages.slice(-MESSAGES_GARDES), repos: n >= POTES_IA_REGLES.plafondJour }, nouveaux };
}

/** 🚩 Une réponse d'un pote IA est signalée : elle disparaît de ma bande, et part à la relecture. */
export async function signalerReponseIA(supabase: Supabase, moi: Habitant, id: unknown): Promise<Resultat<{ bande?: VueBandeIA }>> {
  const e = await lireEtat(supabase, moi.id);
  const m = (e.messages ?? []).find((x) => x.id === s(id) && x.de !== "moi");
  if (!m) return { error: "Ce message n’est plus là.", statut: 404 };
  const avant = (e.messages ?? []).filter((x) => x.le <= m.le).slice(-4, -1);
  const sig = await lireJson<{ l?: unknown[] }>(supabase, CHEMIN_SIGNALES).catch(() => ({}) as { l?: unknown[] });
  await Promise.all([
    ecrireJson(supabase, cheminEtatBandeIA(moi.id), { ...e, messages: (e.messages ?? []).filter((x) => x.id !== m.id) }),
    ecrireJson(supabase, CHEMIN_SIGNALES, { l: [...(Array.isArray(sig.l) ? sig.l : []), { h: moi.id, message: m, avant, le: Date.now() }].slice(-200) }),
  ]);
  return { bande: await maBandeIA(supabase, moi) };
}

// ═══ ⚔️ LE DUEL D'ENTRAÎNEMENT (lot P4) ═══
// Tout reste dans `potes-ia/habitants/<h>.json` : aucun duel éclair n'est créé, rien n'est publié (ni épisode, ni partage,
// ni vote à 21 h, ni mention), rien ne touche le baromètre, la frise ou les camps.

/** « ⚔️ Défier Gus » : mon camp, puis le pote IA joue son seul tour (sa pancarte, sa preuve prise dans la fiche). */
export async function lancerDuelIA(supabase: Supabase, moi: Habitant, p: Record<string, unknown>, maintenant = Date.now()): Promise<Resultat<{ bande?: VueBandeIA }>> {
  const vue = await maBandeIA(supabase, moi, { video: s(p.video) || undefined, maintenant });
  if (vue.choix !== "oui") return { error: "Tes potes IA ne sont pas là.", statut: 409 };
  const pote = potePourCle(p.pote);
  if (!pote || !vue.potes.includes(pote.k)) return { error: "Ce pote n’est pas dans ta bande.", statut: 400 };
  const camp = p.camp === 1 || p.camp === 2 ? p.camp : null;
  if (!camp) return { error: "Choisis ton camp.", statut: 400 };
  const fiche = vue.video?.fiche ? await lireFiche(supabase, vue.video.id) : null;
  if (!vue.video || !fiche) return { error: PHRASES_DUEL_IA.sansFiche, statut: 409 };
  if (vue.duelsRestants <= 0) return { error: PHRASES_DUEL_IA.limite, statut: 429 };
  const { question, camps } = campsDuDuel(vue.video.theme);
  const sonCamp = camp === 1 ? camps[1] : camps[0];
  const monCamp = camps[camp - 1];
  const r = await tourDuelDUnPote(modeleDesPotes(), pote, fiche, question, sonCamp, monCamp, { prenom: s(moi.prenom) || undefined, jeunes: vue.jeunes });
  if (r.erreur) signaler("potes IA · tour de duel", new Error(r.erreur));
  const duel: DuelEntrainement = {
    id: nouvelId(),
    pote: pote.k,
    video: vue.video.id,
    titre: vue.video.titre,
    question,
    camps,
    moi: camp,
    moments: fiche.moments.slice(0, POTES_IA_REGLES.momentsMax),
    duree: fiche.duree,
    tourPote: r.tour,
    le: maintenant,
  };
  const e = await lireEtat(supabase, moi.id);
  const jour = jourParis(new Date(maintenant));
  await ecrireJson(supabase, cheminEtatBandeIA(moi.id), { ...e, duel, duels: { jour, n: duelsDuJour(e, jour) + 1 }, duelsTotal: (Number(e.duelsTotal) || 0) + 1, premierDuel: e.premierDuel ?? maintenant });
  return { bande: { ...vue, duel, duelsRestants: Math.max(0, vue.duelsRestants - 1) } };
}

/** Mon tour (🎙 la voix reste sur le téléphone : seule sa durée arrive) ; les trois autres traversent ; le mot de la fin. */
export async function jouerDuelIA(supabase: Supabase, moi: Habitant, p: Record<string, unknown>, maintenant = Date.now()): Promise<Resultat<{ bande?: VueBandeIA }>> {
  const e = await lireEtat(supabase, moi.id);
  const duel = e.duel;
  if (!duel || duel.id !== s(p.id)) return { error: "Ce duel n’est plus là.", statut: 404 };
  if (duel.monTour) return { bande: await maBandeIA(supabase, moi, { video: duel.video, maintenant }) };
  const tour = monTourValide(p, duel.duree);
  if ("erreur" in tour) return { error: tour.erreur, statut: 400 };
  const { salle, gagne } = salleDuDuel(duel.pote, duel.moi, randomBytes(2).readUInt16BE(0) / 65536);
  const mot = motDeFin(duel.pote, gagne);
  const fini: DuelEntrainement = { ...duel, monTour: tour, salle, gagne, mot };
  const m: MessagePoteIA = { id: nouvelId(), de: duel.pote, texte: `⚔️ ${mot}`, le: maintenant, video: duel.video };
  await ecrireJson(supabase, cheminEtatBandeIA(moi.id), {
    ...e,
    duel: fini,
    armes: [...new Set([...(e.armes ?? []), tour.arme])],
    messages: [...(e.messages ?? []), m].slice(-MESSAGES_GARDES),
  });
  return { bande: await maBandeIA(supabase, moi, { video: duel.video, maintenant }) };
}

// ═══ 📊 LA MESURE ET LES RÉPONSES SIGNALÉES (lot P5, l'administrateur) ═══

export type ReponseSignalee = { h: string; message: MessagePoteIA; avant: MessagePoteIA[]; le: number };

/** Les réponses signalées, les plus récentes d'abord (l'administrateur ; `h` reste au serveur, coupé à l'écran). */
export async function reponsesSignalees(supabase: Supabase): Promise<{ l: (Omit<ReponseSignalee, "h"> & { qui: string })[]; total: number }> {
  const sig = await lireJson<{ l?: ReponseSignalee[] }>(supabase, CHEMIN_SIGNALES).catch(() => ({}) as { l?: ReponseSignalee[] });
  const l = (Array.isArray(sig.l) ? sig.l : []).filter((x) => x && x.message);
  return { l: [...l].reverse().map(({ h, ...x }) => ({ ...x, qui: s(h).slice(0, 6) })), total: l.length };
}

/** La mesure de la section 9 : les fichiers de chacun (5 000 au plus), puis, pour ceux qui se sont entraînés, leurs vrais duels. */
export async function mesureDesPotesIA(supabase: Supabase, maintenant = Date.now()): Promise<MesurePotesIA & { signalees: number; lus: number }> {
  const noms: string[] = [];
  for (let offset = 0; offset < 5000; offset += 1000) {
    const { data } = await supabase.storage.from(SEAU_FIGURINES).list("potes-ia/habitants", { limit: 1000, offset, sortBy: { column: "name", order: "asc" } });
    const lot = ((Array.isArray(data) ? data : []) as { name?: string }[]).map((f) => s(f.name)).filter((n) => n.endsWith(".json"));
    noms.push(...lot);
    if (lot.length < 1000) break;
  }
  const resumes: ResumeMesure[] = [];
  for (let i = 0; i < noms.length; i += 25) {
    const lus = await Promise.all(
      noms.slice(i, i + 25).map(async (nom) => {
        const h = nom.replace(/\.json$/, "");
        const e = await lireEtat(supabase, h);
        let vraiDuelApres = false;
        if ((Number(e.duelsTotal) || 0) > 0 && e.premierDuel) {
          const mes = await lireJson<{ l?: { le?: number }[] }>(supabase, `${h}/duels.json`).catch(() => ({}) as { l?: { le?: number }[] });
          vraiDuelApres = (Array.isArray(mes.l) ? mes.l : []).some((d) => Number(d.le) > Number(e.premierDuel));
        }
        const r: ResumeMesure = {
          choix: e.choix === "oui" || e.choix === "non" ? e.choix : null,
          ...(e.debut ? { debut: e.debut } : {}),
          visites: Array.isArray(e.visites) ? e.visites : [],
          ecrits: e.ecrits && typeof e.ecrits === "object" ? e.ecrits : {},
          duelsTotal: Number(e.duelsTotal) || 0,
          vraiDuelApres,
        };
        return r;
      }),
    );
    resumes.push(...lus);
  }
  const sig = await lireJson<{ l?: unknown[] }>(supabase, CHEMIN_SIGNALES).catch(() => ({}) as { l?: unknown[] });
  return { ...mesurePotesIA(resumes, jourParis(new Date(maintenant))), signalees: Array.isArray(sig.l) ? sig.l.length : 0, lus: noms.length };
}
