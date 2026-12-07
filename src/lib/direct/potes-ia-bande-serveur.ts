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
import { ecrireJson, lireJson } from "./ma-figurine-serveur";
import { maBandeId } from "./bande-serveur";
import { qui8 } from "./talkie-serveur";
import { maisonDeMoi } from "./salons-ouverts-serveur";
import { figurineDesSalles } from "./ma-maison-serveur";
import { lirePassions } from "./passions-serveur";
import { lireSelection } from "./selection-serveur";
import { THEMES_DECOUVRIR, themeDe, type IdTheme } from "./decouvrir";
import { motInterdit } from "./mots-interdits";
import { lireFiche, reponseDUnPote } from "./potes-ia-serveur";
import {
  POTES_IA,
  POTES_IA_REGLES,
  nettoyerReponse,
  potePourCle,
  quiRepondSelon,
  reglageValide,
  versConversation,
  type ClePoteIA,
  type CleModelePote,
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
};

const modeleDesPotes = (): CleModelePote => (s(process.env.POTES_IA_MODELE) === "gpt" ? "gpt" : "haiku");
const lireEtat = (supabase: Supabase, h: string) => lireJson<EtatBandeIA>(supabase, cheminEtatBandeIA(h)).catch(() => ({}) as Partial<EtatBandeIA>);
const potesLa = (e: Partial<EtatBandeIA>) => POTES_IA.filter((p) => !(e.retires ?? []).includes(p.k));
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

/** Ma bande des potes IA, telle que l'écran la montre. */
export async function maBandeIA(supabase: Supabase, moi: Habitant, o: { video?: string } = {}): Promise<VueBandeIA> {
  const [e, bandeId, maison, passions, figurine] = await Promise.all([
    lireEtat(supabase, moi.id),
    maBandeId(supabase, qui8(moi.id)).catch(enSilence("potes IA · ma bande", null)),
    maisonDeMoi(supabase, moi.id).catch(() => null),
    lirePassions(supabase, moi.id).catch(() => null),
    figurineDesSalles(supabase, moi.id).catch(() => null),
  ]);
  const jeunes = maison === "jeunes";
  const mesPassions = (passions?.passions ?? []) as IdTheme[];
  const choix = e.choix === "oui" || e.choix === "non" ? e.choix : null;
  const video = choix === "oui" && !bandeId ? await laVideoDuJour(supabase, mesPassions, jeunes, o.video).catch(enSilence("potes IA · la vidéo du jour", null)) : null;
  return {
    choix,
    reglage: reglageValide(e.reglage) ?? "discrets",
    potes: potesLa(e).map((p) => p.k),
    messages: (e.messages ?? []).slice(-MESSAGES_GARDES),
    video,
    repos: reposDuJour(e, jourParis()),
    jeunes,
    vraieBande: Boolean(bandeId),
    passions: mesPassions.map((t) => themeDe(t)?.nom ?? t),
    figurine: figurine?.src ?? null,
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

const nouvelId = () => randomBytes(6).toString("hex");

/**
 * J'écris à ma bande : mon message est gardé, puis un pote (ou deux) répond, l'un après l'autre (le second lit le premier).
 * Le plafond du jour atteint, ou ⏸️ En pause : mon message reste, personne ne répond.
 */
export async function ecrireABandeIA(supabase: Supabase, moi: Habitant, p: Record<string, unknown>, maintenant = Date.now()): Promise<Resultat<{ bande?: VueBandeIA; nouveaux?: MessagePoteIA[] }>> {
  const texte = s(p.texte).replace(/\s+/g, " ").slice(0, POTES_IA_REGLES.messageMax);
  if (!texte) return { error: "Écris quelque chose 🙂", statut: 400 };
  if (motInterdit(texte)) return { error: "Ce message ne passe pas. Écris autre chose 🙂", statut: 400 };
  const e = await lireEtat(supabase, moi.id);
  if (e.choix !== "oui") return { error: "Tes potes IA ne sont pas là.", statut: 409 };
  const vue = await maBandeIA(supabase, moi, { video: s(p.video) || undefined });
  if (vue.vraieBande) return { error: "Ta vraie bande est là 🔥", statut: 409 };
  const jour = jourParis(new Date(maintenant));
  const mien: MessagePoteIA = { id: nouvelId(), de: "moi", texte, le: maintenant, ...(vue.video ? { video: vue.video.id } : {}) };
  let messages = [...(e.messages ?? []), mien];
  let n = e.jour === jour ? Number(e.n) || 0 : 0;
  const nouveaux: MessagePoteIA[] = [mien];
  const reglage = reglageValide(e.reglage) ?? "discrets";
  const potes = potesLa(e);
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
  await ecrireJson(supabase, cheminEtatBandeIA(moi.id), { ...e, messages: messages.slice(-MESSAGES_GARDES), jour, n });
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
