/**
 * 🎬 (lot P5, 11 décembre 2026) LES PASSAGES DANS UNE VIDÉO ＋ Créer (`docs/univers/scene-du-jour.md` § 8) : un ami
 * entre dans la vidéo d'un ami, à la seconde qu'il choisit, avec une action, ce que dit sa figurine et sa vraie voix ;
 * l'auteur lui répond (sa figurine le dit à la fin). Les règles côté navigateur : `videos-figurines.ts`.
 *
 * Rangés chez l'auteur : `<h>/videos-passages/<id vidéo>/<ami>.json` ({ passage, seconde, dit, voix, jour, le, reponse }).
 * La voix est celle déposée par `action: "voix"` de la scène du jour (`<ami>/scene/<jour>/voix-….m4a`).
 * Seuls les amis des deux côtés passent (comme dans la scène) ; tous ceux qui voient la vidéo voient les passages.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { jourParis } from "@/lib/jour-paris";
import type { Habitant } from "./habitant";
import { depotDans, ecrireJson, lireJson, prochesDe, signer } from "./ma-figurine-serveur";
import { figurineVue } from "./talkie-serveur";
import { prevenirUnHabitantAppli } from "./appli-collection-serveur";
import { motInterdit } from "./mots-interdits";
import { rushVu } from "./rushes-serveur";
import { maisonDeMoi } from "./salons-ouverts-serveur";
import { cacheQui, cheminIci, quiEst, reponsesDe } from "./scene-du-jour-serveur";
import { motSceneLu, passageDe, passageValide, PHRASES_SCENE, voixLue, type RushScene } from "./scene-du-jour";
import { uneLigne, type Ligne } from "./videos-figurines-serveur";
import type { PassagesVideo, PassageVideoVue } from "./videos-figurines";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T = object> = T & { error?: string; statut?: number };
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const dossier = (h: string, id: string) => `${h}/videos-passages/${id}`;
const chemin = (h: string, id: string, ami: string) => `${dossier(h, id)}/${ami}.json`;
type Brut = { passage?: unknown; seconde?: unknown; dit?: unknown; voix?: unknown; jour?: unknown; le?: unknown; reponse?: unknown };

/** La vidéo, si elle est de sa maison. */
async function laVideo(supabase: Supabase, moi: Habitant, id: unknown): Promise<Ligne | null> {
  const [l, maison] = await Promise.all([uneLigne(supabase, id), maisonDeMoi(supabase, moi.id)]);
  return l && maison && l.maison === maison ? l : null;
}
/** Amis des deux côtés. */
async function amisTousLesDeux(supabase: Supabase, a: string, b: string): Promise<boolean> {
  const [pa, pb] = await Promise.all([prochesDe(supabase, a), prochesDe(supabase, b)]);
  return pa.has(b) && pb.has(a);
}

async function vue(supabase: Supabase, l: Ligne, moi: string): Promise<PassagesVideo> {
  const noms = await depotDans(supabase, dossier(l.h, l.id)).lister().catch(() => [] as string[]);
  const ids = noms.map((n) => /^([0-9a-f-]{36})\.json$/.exec(n)?.[1] ?? "").filter(Boolean);
  const cache = cacheQui();
  const duree = Number(l.duree) || 0;
  const passages = (
    await Promise.all(
      ids.map(async (de): Promise<PassageVideoVue | null> => {
        const f = await lireJson<Brut>(supabase, chemin(l.h, l.id, de));
        const action = passageDe(passageValide(f.passage));
        if (!action) return null;
        const voix = voixLue(f.voix);
        const jour = s(f.jour);
        const [q, r, url] = await Promise.all([
          quiEst(supabase, de, cache),
          rushVu(supabase, de, action.ami).catch(() => null),
          voix && /^\d{4}-\d{2}-\d{2}$/.test(jour) ? signer(supabase, cheminIci(de, jour, voix.nom), 86_400).catch(() => "") : Promise.resolve(""),
        ]);
        if (!q) return null;
        const rush: RushScene | null = r?.vert ? { cle: action.ami, ...r } : null;
        const dit = motSceneLu(f.dit);
        const reponse = motSceneLu(f.reponse);
        return {
          de: q,
          passage: action.cle,
          seconde: Math.min(Math.max(0, Number(f.seconde) || 0), Math.max(0, duree - 0.5)),
          le: s(f.le),
          ...(dit ? { dit } : {}),
          ...(url && voix ? { voix: { url, duree: voix.duree } } : {}),
          ...(rush ? { rush } : {}),
          ...(reponse ? { reponse } : {}),
          ...(de === moi ? { moi: true as const } : {}),
        };
      }),
    )
  )
    .filter((p): p is PassageVideoVue => Boolean(p))
    .sort((a, b) => a.seconde - b.seconde);
  const [reponses, peut] = await Promise.all([
    passages.length ? reponsesDe(supabase, l.h).catch(() => ({}) as Record<string, RushScene>) : Promise.resolve({} as Record<string, RushScene>),
    l.h === moi ? Promise.resolve(false) : amisTousLesDeux(supabase, l.h, moi).catch(() => false),
  ]);
  return { passages, ...(Object.keys(reponses).length ? { reponses } : {}), ...(peut ? { peutPasser: true as const } : {}) };
}

/** Les passages d'une vidéo (pour le fil des figurines). */
export async function passagesDeLaVideo(supabase: Supabase, moi: Habitant, id: unknown): Promise<Resultat<{ passages?: PassagesVideo }>> {
  const l = await laVideo(supabase, moi, id);
  if (!l) return { error: "Cette vidéo n’existe plus.", statut: 404 };
  return { passages: await vue(supabase, l, moi.id) };
}

/** 🎬 IL PASSE DANS LA VIDÉO D'UN AMI : une seconde, une action, sa phrase, sa voix déjà déposée. */
export async function passerDansLaVideo(supabase: Supabase, moi: Habitant, p: { id?: unknown; seconde?: unknown; passage?: unknown; dit?: unknown; voix?: unknown }): Promise<Resultat<{ passages?: PassagesVideo }>> {
  const action = passageDe(passageValide(p.passage));
  if (!action) return { error: PHRASES_SCENE.passageChoisis, statut: 400 };
  const dit = motSceneLu(p.dit);
  if (dit && motInterdit(dit)) return { error: "Cette phrase ne peut pas partir.", statut: 400 };
  const l = await laVideo(supabase, moi, p.id);
  if (!l) return { error: "Cette vidéo n’existe plus.", statut: 404 };
  if (l.h === moi.id) return { error: "C’est ta vidéo : réponds à ceux qui y passent.", statut: 400 };
  const [amis, moiFig] = await Promise.all([amisTousLesDeux(supabase, l.h, moi.id).catch(() => false), figurineVue(supabase, moi.id, false)]);
  if (!moiFig) return { error: "Crée d’abord ton Mini-moi.", statut: 403 };
  if (!amis) return { error: "Tu pourras passer dans ses vidéos quand vous vous serez ajoutés tous les deux.", statut: 403 };
  const seconde = Math.round(Math.min(Math.max(0, Number(p.seconde) || 0), Math.max(0, (Number(l.duree) || 0) - 0.5)) * 10) / 10;
  const jour = jourParis();
  const v = voixLue(p.voix);
  const voix = v && (await depotDans(supabase, `${moi.id}/scene/${jour}`).lister().catch(() => [] as string[])).includes(v.nom) ? v : null;
  const avant = await lireJson<Brut>(supabase, chemin(l.h, l.id, moi.id));
  const deja = Boolean(passageValide(avant.passage));
  if (!(await ecrireJson(supabase, chemin(l.h, l.id, moi.id), { passage: action.cle, seconde, le: new Date().toISOString(), jour, ...(dit ? { dit } : {}), ...(voix ? { voix } : {}) })))
    return { error: "Ton passage n’est pas parti. Réessaie.", statut: 502 };
  if (!deja)
    await prevenirUnHabitantAppli(
      supabase,
      l.h,
      { titre: `${action.e} ${moiFig.prenom || "Ton ami"} est passé dans ta vidéo`, corps: dit ? `« ${dit} »` : "Touche pour voir son Mini-moi dedans.", url: "/collection#figurines", tag: `video-passage-${l.id}-${moi.id.slice(0, 8)}` },
      "proches",
    ).catch(() => "rien");
  return { passages: await vue(supabase, l, moi.id) };
}

/** ↩ L'AUTEUR RÉPOND À UN PASSAGE : sa figurine le dit à la fin de la vidéo (un texte vide l'efface). */
export async function repondreAUnPassageVideo(supabase: Supabase, moi: Habitant, p: { id?: unknown; ami?: unknown; texte?: unknown }): Promise<Resultat<{ passages?: PassagesVideo }>> {
  const t = motSceneLu(p.texte);
  if (t && motInterdit(t)) return { error: "Cette phrase ne peut pas partir.", statut: 400 };
  const l = await laVideo(supabase, moi, p.id);
  if (!l || l.h !== moi.id) return { error: "Cette vidéo n’existe plus.", statut: 404 };
  const cache = cacheQui();
  const noms = await depotDans(supabase, dossier(l.h, l.id)).lister().catch(() => [] as string[]);
  // (l'ami, par sa clé de profil)
  let ami = "";
  for (const n of noms) {
    const de = /^([0-9a-f-]{36})\.json$/.exec(n)?.[1];
    if (de && (await quiEst(supabase, de, cache))?.cle === s(p.ami)) ami = de;
  }
  if (!ami) return { error: "Ce passage n’existe pas.", statut: 404 };
  const f = await lireJson<Brut>(supabase, chemin(l.h, l.id, ami));
  if (!passageValide(f.passage)) return { error: "Ce passage n’existe pas.", statut: 404 };
  const { reponse: _ancienne, ...reste } = f;
  void _ancienne;
  if (!(await ecrireJson(supabase, chemin(l.h, l.id, ami), { ...reste, ...(t ? { reponse: t } : {}) }))) return { error: "Ce n’est pas parti. Réessaie.", statut: 502 };
  return { passages: await vue(supabase, l, moi.id) };
}
