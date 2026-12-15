/**
 * 📺 COMMENTER UN MOMENT D'UNE VIDÉO DU JOUR, CÔTÉ SERVEUR (lot R9 — `commentaires.ts`).
 *
 * Une fiche par personne et par vidéo : `decouvrir/commentaires/<maison>/<vidéo>/<q>.json` = { q, h, prenom, figurine,
 * sorte, texte, son, duree, gags, t, le, signale } ; sa voix à côté, `…/son/<q>-<le>.<ext>`, lue par une adresse signée.
 * La vidéo YouTube n'est jamais copiée. Les commentaires d'une vidéo sont relus au plus toutes les 30 s par serveur
 * (commenter, effacer ou signaler l'oublie sur ce serveur) : aucune relecture en boucle.
 *
 * FICHIER SERVEUR.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import type { Habitant } from "./habitant";
import { SEAU_FIGURINES, deposer, ecrireJson, lireJson, prochesDe, signer } from "./ma-figurine-serveur";
import { souvenu, oublier } from "./memoire-courte";
import { motInterdit } from "./mots-interdits";
import { sonDe, transcrireDuJour } from "./talkie-serveur";
import { jourAvant, jourParis } from "@/lib/jour-paris";
import { COMMENTAIRE, MOMENTS_COMMENTES, PHRASES_COMMENTAIRE, dureeDeLaVoix, reactionDuCommentaire, gagsDuCommentaire, secondeDuCommentaire, sorteCommentaire, texteDeCommentaire, type CommentaireVu, type MomentCommente, type SorteCommentaire } from "./commentaires";
import type { MaisonSalons } from "./salons-ouverts";
import { figurineVivante } from "./expressions-figurine-serveur";
import type { FigurineVivante } from "./expressions-figurine";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T = object> = T & { error?: string; statut?: number };
export type FicheCommentaire = { q?: string; h?: string; prenom?: string; figurine?: string | null; sorte?: string; texte?: string; son?: string; duree?: number; gags?: string[]; reaction?: string; t?: number; le?: number; signale?: string[] };

const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const ID_Q = /^[A-Za-z0-9_-]{4,16}$/;
const GARDES_MS = 30_000;
const dossier = (m: MaisonSalons, video: string) => `decouvrir/commentaires/${m}/${video}`;
const cleMemoire = (m: MaisonSalons, video: string) => `commentaires:${m}:${video}`;
/**
 * 🃏 (la carte du moment commenté, 9 décembre 2026) une copie de chaque commentaire (sans sa voix) rangée par jour :
 * `decouvrir/commentaires/<maison>/_jour/<jour>/<vidéo>.<q>.json` — le fil lit un dossier par jour (aujourd'hui et hier),
 * au lieu d'ouvrir celui de chaque vidéo. Effacer ou signaler le commentaire met sa copie à jour.
 */
const dossierDuJour = (m: MaisonSalons, jour: string) => `decouvrir/commentaires/${m}/_jour/${jour}`;
const copieDuJour = (m: MaisonSalons, video: string, q: string, le: number) => `${dossierDuJour(m, jourParis(new Date(le)))}/${video}.${q}.json`;
const cleMemoireJour = (m: MaisonSalons, jour: string) => `commentaires-jour:${m}:${jour}`;
const NOM_COPIE = /^([A-Za-z0-9_-]{6,20})\.([A-Za-z0-9_-]{4,16})\.json$/;
/** (😂 8 décembre 2026 : sa figurine vivante, pour sa vraie tête — gardée dix minutes par serveur) */
const vivanteDe = (supabase: Supabase, h: string): Promise<FigurineVivante | null> => (h ? souvenu(`vivante:${h}`, 10 * 60_000, () => figurineVivante(supabase, h)).catch(() => null) : Promise.resolve(null));

export async function fichesDeLaVideo(supabase: Supabase, m: MaisonSalons, video: string): Promise<FicheCommentaire[]> {
  return souvenu(cleMemoire(m, video), GARDES_MS, async () => {
    const { data } = await supabase.storage.from(SEAU_FIGURINES).list(dossier(m, video), { limit: 200, sortBy: { column: "name", order: "asc" } });
    const noms = ((Array.isArray(data) ? data : []) as { name?: string }[]).map((f) => s(f.name)).filter((n) => /^[A-Za-z0-9_-]{4,16}\.json$/.test(n));
    const fiches = await Promise.all(noms.map((n) => lireJson<FicheCommentaire>(supabase, `${dossier(m, video)}/${n}`).catch(() => ({}) as FicheCommentaire)));
    return fiches.filter((f) => s(f.q) && sorteCommentaire(f.sorte) && Number.isFinite(Number(f.t)));
  });
}

/** Les commentaires d'une vidéo, pour moi : sans ceux que je ne veux plus voir, ni ceux signalés (par moi, ou par trois). */
export async function commentairesDeLaVideo(supabase: Supabase, moi: Habitant, m: MaisonSalons, video: string, o: { q: string; caches: Set<string> }): Promise<CommentaireVu[]> {
  const fiches = (await fichesDeLaVideo(supabase, m, video))
    .filter((f) => !o.caches.has(s(f.q)))
    .filter((f) => {
      const sig = Array.isArray(f.signale) ? f.signale : [];
      return !sig.includes(o.q) && sig.length < COMMENTAIRE.seuilSignalements;
    })
    .sort((a, b) => Number(b.le) - Number(a.le))
    .slice(0, COMMENTAIRE.parVideo);
  if (!fiches.length) return [];
  const proches = fiches.some((f) => s(f.q) !== o.q) ? await prochesDe(supabase, moi.id).catch(() => new Set<string>()) : new Set<string>();
  const vus = await Promise.all(
    fiches.map(async (f): Promise<CommentaireVu> => {
      const sorte = sorteCommentaire(f.sorte) as SorteCommentaire;
      const [son, vivante] = await Promise.all([sorte === "voix" && s(f.son) ? signer(supabase, s(f.son)).catch(() => "") : Promise.resolve(""), vivanteDe(supabase, s(f.h))]);
      const reaction = reactionDuCommentaire(f.reaction);
      return {
        q: s(f.q),
        prenom: s(f.q) === o.q ? "Toi" : s(f.prenom) || "Quelqu’un",
        figurine: f.figurine ? s(f.figurine) : null,
        sorte,
        texte: s(f.texte),
        ...(son ? { son, duree: Number(f.duree) || COMMENTAIRE.voixMin } : {}),
        gags: gagsDuCommentaire(f.gags),
        t: Math.max(0, Number(f.t)),
        le: Number(f.le) || 0,
        moi: s(f.q) === o.q,
        proche: Boolean(f.h && proches.has(s(f.h))),
        ...(vivante ? { vivante } : {}),
        ...(reaction ? { reaction } : {}),
      };
    }),
  );
  // (une voix dont l'adresse ne se signe plus : sans voix, elle ne dirait rien)
  return vus.filter((c) => c.sorte !== "voix" || c.son).sort((a, b) => a.t - b.t || a.le - b.le);
}

/** 📺 Commenter ce moment de la vidéo (un par vidéo ; on efface le sien pour en faire un autre). */
export async function commenterLaVideo(
  supabase: Supabase,
  m: MaisonSalons,
  video: { id: string; duree: number },
  qui: { q: string; h: string; prenom: string; figurine: string | null },
  p: { sorte?: unknown; texte?: unknown; son?: unknown; duree?: unknown; gags?: unknown; reaction?: unknown; t?: unknown },
  maintenant = Date.now(),
): Promise<Resultat<{ commentaire?: CommentaireVu }>> {
  const sorte = sorteCommentaire(p.sorte);
  if (!sorte) return { error: "Pancarte, écrit ou ta voix ?", statut: 400 };
  const t = secondeDuCommentaire(p.t, video.duree);
  if (t === null) return { error: "À quel moment de la vidéo ?", statut: 400 };
  const chemin = `${dossier(m, video.id)}/${qui.q}.json`;
  const deja = await lireJson<FicheCommentaire>(supabase, chemin).catch(() => ({}) as FicheCommentaire);
  if (sorteCommentaire(deja.sorte)) return { error: PHRASES_COMMENTAIRE.dejaFait, statut: 409 };
  const gags = gagsDuCommentaire(p.gags);
  const reaction = reactionDuCommentaire(p.reaction);
  let fiche: FicheCommentaire;
  if (sorte === "reaction") {
    // (🎭 lot D4 : sa réaction seule, sans un mot)
    if (!reaction) return { error: "Quelle réaction ?", statut: 400 };
    fiche = { ...qui, sorte, texte: "", gags, reaction, t, le: maintenant, signale: [] };
  } else if (sorte === "voix") {
    const son = sonDe(p.son);
    const duree = dureeDeLaVoix(p.duree);
    if (!son || duree === null) return { error: `Ta voix n’a pas pu partir : refais-la (une à ${COMMENTAIRE.voixMax} secondes).`, statut: 400 };
    // (relue comme la voix d'un duel : sa transcription, quand elle est là ; sans transcription ce jour-là, elle part)
    const segments = await transcrireDuJour(supabase, qui.h, son, duree).catch(() => null);
    const sous = (segments ?? []).map((x) => s(x.text)).join(" ").replace(/\s+/g, " ").trim().slice(0, 600);
    if (sous && motInterdit(sous)) return { error: "Ta voix ne peut pas partir comme ça : refais-la, sans insulte.", statut: 400 };
    const fichierSon = `${dossier(m, video.id)}/son/${qui.q}-${maintenant}.${son.ext}`;
    if (!(await deposer(supabase, fichierSon, son.octets, son.type))) return { error: "Ta voix n’est pas partie. Réessaie dans un instant.", statut: 502 };
    fiche = { ...qui, sorte, texte: sous, son: fichierSon, duree, gags, ...(reaction ? { reaction } : {}), t, le: maintenant, signale: [] };
  } else {
    const x = texteDeCommentaire(sorte, p.texte);
    if ("refus" in x) return { error: `Pas possible : ${x.refus}.`, statut: 400 };
    fiche = { ...qui, sorte, texte: x.texte, gags, ...(reaction ? { reaction } : {}), t, le: maintenant, signale: [] };
  }
  if (!(await ecrireJson(supabase, chemin, fiche))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  oublier(cleMemoire(m, video.id));
  // (🃏 sa copie du jour, pour la carte du fil : sans elle, le commentaire reste dans la vidéo, rien ne casse)
  const { son: _son, ...copie } = fiche;
  void _son;
  await ecrireJson(supabase, copieDuJour(m, video.id, qui.q, maintenant), { ...copie, video: video.id }).catch(() => false);
  oublier(cleMemoireJour(m, jourParis(new Date(maintenant))));
  const son = fiche.son ? await signer(supabase, fiche.son).catch(() => "") : "";
  return {
    commentaire: { q: qui.q, prenom: "Toi", figurine: qui.figurine, sorte, texte: s(fiche.texte), ...(son ? { son, duree: fiche.duree } : {}), gags, ...(reaction ? { reaction } : {}), t, le: maintenant, moi: true, proche: false },
  };
}

/** 🗑️ Effacer mon commentaire (et sa voix) : il disparaît pour tout le monde. */
export async function effacerCommentaire(supabase: Supabase, m: MaisonSalons, video: string, q: string): Promise<Resultat<{ ok?: true }>> {
  const chemin = `${dossier(m, video)}/${q}.json`;
  const f = await lireJson<FicheCommentaire>(supabase, chemin).catch(() => ({}) as FicheCommentaire);
  const le = Number(f.le);
  const fichiers = [chemin, ...(s(f.son) ? [s(f.son)] : []), ...(le > 0 ? [copieDuJour(m, video, q, le)] : [])];
  await supabase.storage
    .from(SEAU_FIGURINES)
    .remove(fichiers)
    .then(
      () => undefined,
      () => undefined,
    );
  oublier(cleMemoire(m, video));
  if (le > 0) oublier(cleMemoireJour(m, jourParis(new Date(le))));
  return { ok: true };
}

/** 🚩 Signaler un commentaire : il ne passe plus chez moi ; à trois personnes, chez personne ; l'administrateur le voit. */
export async function signalerCommentaire(supabase: Supabase, m: MaisonSalons, video: string, auteur: { q: string; h: string }, de: unknown, maintenant = Date.now()): Promise<Resultat<{ ok?: true; cache?: boolean }>> {
  const q = s(de);
  if (!ID_Q.test(q) || q === auteur.q) return { error: "Quel commentaire ?", statut: 400 };
  const chemin = `${dossier(m, video)}/${q}.json`;
  const f = await lireJson<FicheCommentaire>(supabase, chemin).catch(() => ({}) as FicheCommentaire);
  if (!sorteCommentaire(f.sorte)) return { error: "Ce commentaire n’est plus là.", statut: 404 };
  const signale = [...new Set([...(Array.isArray(f.signale) ? f.signale : []), auteur.q])];
  await ecrireJson(supabase, chemin, { ...f, signale });
  // (🃏 sa copie du jour aussi : la carte du fil ne passe plus chez moi, ni chez personne à trois)
  const le = Number(f.le);
  if (le > 0) {
    const { son: _son, ...copie } = f;
    void _son;
    await ecrireJson(supabase, copieDuJour(m, video, q, le), { ...copie, video, signale }).catch(() => false);
    oublier(cleMemoireJour(m, jourParis(new Date(le))));
  }
  // (pour l'administrateur, avec ceux des salons : `/admin/humain/salons`)
  await ecrireJson(supabase, `decouvrir/signalements/${q}/${maintenant}-${auteur.q}.json`, {
    le: maintenant,
    motif: "commentaire",
    salon: `commentaire:${video}`,
    maison: m,
    q,
    h: s(f.h),
    prenom: s(f.prenom),
    auteur,
    texte: s(f.texte),
    ecrit: chemin,
  });
  oublier(cleMemoire(m, video));
  return { ok: true, cache: signale.length >= COMMENTAIRE.seuilSignalements };
}

/** (les copies d'un jour, relues au plus toutes les 30 s par serveur) */
async function copiesDuJour(supabase: Supabase, m: MaisonSalons, jour: string): Promise<(FicheCommentaire & { video: string })[]> {
  return souvenu(cleMemoireJour(m, jour), GARDES_MS, async () => {
    const { data } = await supabase.storage.from(SEAU_FIGURINES).list(dossierDuJour(m, jour), { limit: 200, sortBy: { column: "name", order: "asc" } });
    const noms = ((Array.isArray(data) ? data : []) as { name?: string }[]).map((f) => s(f.name)).filter((n) => NOM_COPIE.test(n));
    const fiches = await Promise.all(
      noms.map(async (n) => {
        const video = n.match(NOM_COPIE)?.[1] ?? "";
        const f = await lireJson<FicheCommentaire>(supabase, `${dossierDuJour(m, jour)}/${n}`).catch(() => ({}) as FicheCommentaire);
        return { ...f, video };
      }),
    );
    return fiches.filter((f) => f.video && s(f.q) && sorteCommentaire(f.sorte) && Number.isFinite(Number(f.t)));
  });
}

/**
 * 🃏 Les moments commentés des dernières 24 h de ma maison, pour les cartes du fil : le mien et ceux de mes proches
 * d'abord, puis les plus récents ; sans ceux que je ne veux plus voir, ni ceux signalés (par moi, ou par trois). Les
 * commentaires en voix y sont, sans leur voix (elle se joue dans la vidéo).
 */
export async function momentsCommentes(supabase: Supabase, moi: Habitant, m: MaisonSalons, o: { q: string; caches: Set<string> }, maintenant = Date.now()): Promise<MomentCommente[]> {
  const jour = jourParis(new Date(maintenant));
  const listes = await Promise.all([jour, jourAvant(jour, 1)].map((j) => copiesDuJour(supabase, m, j).catch(() => [] as (FicheCommentaire & { video: string })[])));
  const fiches = listes
    .flat()
    .filter((f) => maintenant - Number(f.le) < MOMENTS_COMMENTES.vitMs)
    .filter((f) => s(f.q) === o.q || !o.caches.has(s(f.q)))
    .filter((f) => {
      const sig = Array.isArray(f.signale) ? f.signale : [];
      return !sig.includes(o.q) && sig.length < COMMENTAIRE.seuilSignalements;
    });
  if (!fiches.length) return [];
  const proches = fiches.some((f) => s(f.q) !== o.q) ? await prochesDe(supabase, moi.id).catch(() => new Set<string>()) : new Set<string>();
  const rang = (f: FicheCommentaire) => (s(f.q) === o.q ? 0 : f.h && proches.has(s(f.h)) ? 1 : 2);
  const choisies = fiches.sort((a, b) => rang(a) - rang(b) || Number(b.le) - Number(a.le)).slice(0, MOMENTS_COMMENTES.auPlus);
  return Promise.all(
    choisies.map(async (f): Promise<MomentCommente> => {
      const sorte = sorteCommentaire(f.sorte) as SorteCommentaire;
      const reaction = reactionDuCommentaire(f.reaction);
      const vivante = await vivanteDe(supabase, s(f.h));
      return {
        video: f.video,
        q: s(f.q),
        prenom: s(f.q) === o.q ? "Toi" : s(f.prenom) || "Quelqu’un",
        figurine: f.figurine ? s(f.figurine) : null,
        sorte,
        texte: s(f.texte),
        ...(sorte === "voix" ? { duree: Number(f.duree) || COMMENTAIRE.voixMin } : {}),
        gags: gagsDuCommentaire(f.gags),
        t: Math.max(0, Number(f.t)),
        le: Number(f.le) || 0,
        moi: s(f.q) === o.q,
        proche: Boolean(f.h && proches.has(s(f.h))),
        ...(vivante ? { vivante } : {}),
        ...(reaction ? { reaction } : {}),
      };
    }),
  );
}
