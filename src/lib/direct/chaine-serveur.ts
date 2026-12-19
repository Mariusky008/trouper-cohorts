/**
 * 🔗 LA RÉPLIQUE EN CHAÎNE, CÔTÉ SERVEUR (FJ2 ; la règle : `chaine.ts` ; `docs/univers/mini-serie.md` § 6).
 *
 * Rangé chez celui qui la lance : `<h>/chaines/<id>.json` = { id, le, repliques: [{ de, plan, phrase, son?, le }] } ; les
 * voix dans `<h>/chaines/<id>-voix/<n>-<le>.<ext>`. L'identifiant commence par l'heure (base 36) : le fil ne relit que
 * les chaînes récentes. La voient : lui et ses amis des deux côtés (ceux de la scène du jour). Rien n'est généré : les
 * plans sont ses rushes, tournés une fois par la fabrique.
 */
import { randomBytes } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import type { Habitant } from "./habitant";
import { deposer, ecrireJson, lireJson, SEAU_FIGURINES, signer } from "./ma-figurine-serveur";
import { figurineVue, hDeCle, poserProfil, sonDe } from "./talkie-serveur";
import { prevenirUneFoisParJour, prevenirUnHabitantAppli } from "./appli-collection-serveur";
import { sesDixHuitAns } from "./majorite-serveur";
import { motInterdit } from "./mots-interdits";
import { amisDe } from "./scene-du-jour-serveur";
import { rushesFaits, rushVu } from "./rushes-serveur";
import {
  CHAINE,
  PHRASES_CHAINE,
  PHRASES_LANCER,
  PHRASES_REPONDRE,
  PLANS_CHAINE,
  phraseChaineLue,
  planValide,
  type ChaineVue,
  type ChainesVues,
  type ClePlanChaine,
  type RepliqueVue,
} from "./chaine";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();

type VoixBrute = { chemin: string; type: string; duree: number };
type RepliqueBrute = { de: string; plan: ClePlanChaine; phrase: string; voix?: VoixBrute; le: string };
type FicheChaine = { id: string; le: string; repliques: RepliqueBrute[] };

const ID = /^[0-9a-z]{6,10}-[0-9a-f]{8}$/;
const dossier = (h: string) => `${h}/chaines`;
const cheminChaine = (h: string, id: string) => `${dossier(h)}/${id}.json`;
const dossierVoix = (h: string, id: string) => `${dossier(h)}/${id}-voix`;
const nouvelId = () => `${Date.now().toString(36)}-${randomBytes(4).toString("hex")}`;
/** L'heure de la chaîne, lue dans son identifiant. */
const heureDe = (id: string) => parseInt(id.split("-")[0], 36) || 0;
const ADRESSE_ONGLET = "/collection#figurines";

function ficheLue(x: Partial<FicheChaine>, h: string, id: string): FicheChaine | null {
  if (s(x.id) !== id || !Array.isArray(x.repliques)) return null;
  const repliques = x.repliques
    .map((r): RepliqueBrute | null => {
      const plan = planValide(r?.plan);
      // (sa voix : seulement dans le dossier des voix de cette chaîne)
      const voix = r?.voix && s(r.voix.chemin).startsWith(`${dossierVoix(h, id)}/`) ? r.voix : null;
      return plan && s(r?.de) ? { de: s(r.de), plan, phrase: phraseChaineLue(r.phrase), le: s(r.le), ...(voix ? { voix: { chemin: s(voix.chemin), type: s(voix.type), duree: Number(voix.duree) || 0 } } : {}) } : null;
    })
    .filter((r): r is RepliqueBrute => Boolean(r));
  return repliques.length ? { id, le: s(x.le), repliques } : null;
}
const lireChaine = async (supabase: Supabase, h: string, id: string) => (ID.test(id) ? ficheLue(await lireJson<FicheChaine>(supabase, cheminChaine(h, id)).catch(() => ({})), h, id) : null);

/** Les identifiants de ses chaînes encore vivantes (les plus récentes d'abord). */
async function sesChainesRecentes(supabase: Supabase, h: string): Promise<string[]> {
  const { data } = await supabase.storage.from(SEAU_FIGURINES).list(dossier(h), { limit: 100 });
  const ids = ((Array.isArray(data) ? data : []) as { name?: string }[]).map((f) => /^(.+)\.json$/.exec(s(f.name))?.[1] ?? "").filter((id) => ID.test(id));
  // (une chaîne vit deux jours après sa dernière réplique : on relit celles lancées depuis moins d'une semaine)
  return ids.filter((id) => Date.now() - heureDe(id) < 7 * 24 * 3600 * 1000).sort((a, b) => heureDe(b) - heureDe(a)).slice(0, 6);
}

type Qui = { cle: string; prenom: string; image: string };
function quiEst(supabase: Supabase, h: string, cache: Map<string, Promise<Qui | null>>): Promise<Qui | null> {
  let p = cache.get(h);
  if (!p) {
    p = Promise.all([figurineVue(supabase, h, false), poserProfil(supabase, h)])
      .then(([f, cle]) => (f ? { cle, prenom: f.prenom || "Ton ami", image: f.neutre } : null))
      .catch(() => null);
    cache.set(h, p);
  }
  return p;
}

async function vue(supabase: Supabase, h: string, f: FicheChaine, moi: string, cache: Map<string, Promise<Qui | null>>): Promise<ChaineVue | null> {
  const de = await quiEst(supabase, h, cache);
  if (!de) return null;
  const repliques = (
    await Promise.all(
      f.repliques.map(async (r): Promise<RepliqueVue | null> => {
        const [q, plan, voix] = await Promise.all([quiEst(supabase, r.de, cache), rushVu(supabase, r.de, r.plan).catch(() => null), r.voix ? signer(supabase, r.voix.chemin, 86_400).catch(() => "") : Promise.resolve("")]);
        if (!q || !plan) return null;
        return { de: q, plan: r.plan, ...plan, phrase: r.phrase, ...(voix && r.voix ? { voix: { src: voix, duree: r.voix.duree } } : {}), le: r.le, ...(r.de === moi ? { moi: true as const } : {}) };
      }),
    )
  ).filter((r): r is RepliqueVue => Boolean(r));
  if (!repliques.length) return null;
  return {
    id: f.id,
    de,
    le: f.le,
    repliques,
    ...(f.repliques.length >= CHAINE.repliquesMax ? { fermee: true as const } : {}),
    ...(h === moi ? { moi: true as const } : {}),
    ...(f.repliques.some((r) => r.de === moi) ? { dedans: true as const } : {}),
  };
}

/** 🗞️ Le fil : ses chaînes et celles de ses amis, vivantes (deux jours après leur dernière réplique), les plus récentes d'abord. */
export async function mesChaines(supabase: Supabase, moi: Habitant): Promise<ChainesVues> {
  const [amis, plans, adulte] = await Promise.all([amisDe(supabase, moi.id), rushesFaits(supabase, moi.id, PLANS_CHAINE.map((p) => p.cle)).catch(() => [] as string[]), sesDixHuitAns(supabase, moi.id).catch(() => null)]);
  const cache = new Map<string, Promise<Qui | null>>();
  const parGens = await Promise.all(
    [moi.id, ...amis].map(async (h) => {
      const ids = await sesChainesRecentes(supabase, h).catch(() => [] as string[]);
      const fiches = await Promise.all(ids.map((id) => lireChaine(supabase, h, id)));
      return fiches.filter((f): f is FicheChaine => Boolean(f)).map((f) => ({ h, f }));
    }),
  );
  const derniere = (f: FicheChaine) => Date.parse(f.repliques[f.repliques.length - 1]?.le || f.le) || 0;
  const vivantes = parGens
    .flat()
    .filter(({ f }) => Date.now() - derniere(f) < CHAINE.vieMs)
    .sort((a, b) => derniere(b.f) - derniere(a.f))
    .slice(0, CHAINE.fil);
  const vues = (await Promise.all(vivantes.map(({ h, f }) => vue(supabase, h, f, moi.id, cache)))).filter((v): v is ChaineVue => Boolean(v));
  return { chaines: vues, mesPlans: plans.map(planValide).filter((p): p is ClePlanChaine => Boolean(p)), ...(adulte === true ? {} : { proposeesSeulement: true as const }) };
}

/** Sa réplique : son plan (tourné), sa phrase (les proposées seulement chez les 15-17 ans), sa voix (facultative). */
async function repliqueDe(
  supabase: Supabase,
  moi: Habitant,
  ou: { h: string; id: string; n: number },
  o: { plan: unknown; phrase: unknown; son?: unknown; duree?: unknown },
  proposees: readonly string[],
): Promise<{ r?: RepliqueBrute; error?: string; statut?: number }> {
  const plan = planValide(o.plan);
  if (!plan) return { error: "Choisis ton plan.", statut: 400 };
  const phrase = phraseChaineLue(o.phrase);
  if (!phrase) return { error: "Choisis ta phrase.", statut: 400 };
  if (motInterdit(phrase)) return { error: "Cette phrase ne peut pas partir.", statut: 400 };
  const [rush, adulte] = await Promise.all([rushVu(supabase, moi.id, plan).catch(() => null), sesDixHuitAns(supabase, moi.id).catch(() => null)]);
  if (!rush) return { error: "Ce plan de ton Mini-moi n’est pas encore tourné.", statut: 409 };
  if (adulte !== true && !proposees.includes(phrase)) return { error: "Choisis une des phrases proposées.", statut: 400 };
  const le = new Date().toISOString();
  let voix: VoixBrute | undefined;
  if (o.son) {
    const v = sonDe(o.son);
    const d = Number(o.duree);
    if (!v || !Number.isFinite(d) || d < CHAINE.voixMin || d > CHAINE.voixMax + 1) return { error: "Ta voix n’a pas pu partir : refais-la (3 secondes).", statut: 400 };
    const chemin = `${dossierVoix(ou.h, ou.id)}/${ou.n}-${Date.now()}.${v.ext}`;
    if (!(await deposer(supabase, chemin, v.octets, v.type))) return { error: "Ta voix n’est pas partie. Réessaie.", statut: 502 };
    voix = { chemin, type: v.type, duree: Math.round(Math.min(CHAINE.voixMax, d) * 100) / 100 };
  }
  return { r: { de: moi.id, plan, phrase, le, ...(voix ? { voix } : {}) } };
}

/** 🔗 IL LANCE UNE CHAÎNE : sa première réplique. Ses amis sont prévenus (une fois par jour). */
export async function lancerUneChaine(supabase: Supabase, moi: Habitant, o: { plan: unknown; phrase: unknown; son?: unknown; duree?: unknown }): Promise<{ chaine?: ChaineVue; error?: string; statut?: number; prevenir?: () => Promise<unknown> }> {
  const moiFig = await figurineVue(supabase, moi.id, false);
  if (!moiFig) return { error: "Crée d’abord ton Mini-moi.", statut: 403 };
  const id = nouvelId();
  const r = await repliqueDe(supabase, moi, { h: moi.id, id, n: 0 }, o, PHRASES_LANCER);
  if (!r.r) return { error: r.error, statut: r.statut };
  const f: FicheChaine = { id, le: r.r.le, repliques: [r.r] };
  if (!(await ecrireJson(supabase, cheminChaine(moi.id, id), f))) return { error: "Ta chaîne n’est pas partie. Réessaie.", statut: 502 };
  const chaine = await vue(supabase, moi.id, f, moi.id, new Map());
  const n = PHRASES_CHAINE.notifLancee(moiFig.prenom || "Ton ami");
  return {
    ...(chaine ? { chaine } : {}),
    prevenir: async () => {
      const amis = await amisDe(supabase, moi.id);
      await Promise.all(amis.map((a) => prevenirUneFoisParJour(supabase, a, "chaine-amis", { ...n, url: ADRESSE_ONGLET, tag: `chaine-${id}` }).catch(() => "rien")));
    },
  };
}

/** 🔗 IL RÉPOND DANS LA CHAÎNE D'UN AMI (ou dans la sienne). Celui qui l'a lancée est prévenu. */
export async function repondreDansLaChaine(
  supabase: Supabase,
  moi: Habitant,
  cle: unknown,
  id: unknown,
  o: { plan: unknown; phrase: unknown; son?: unknown; duree?: unknown },
): Promise<{ chaine?: ChaineVue; error?: string; statut?: number; prevenir?: () => Promise<unknown> }> {
  const h = cle === undefined || cle === null || cle === "moi" ? moi.id : await hDeCle(supabase, cle);
  const i = s(id);
  if (!h || !ID.test(i)) return { error: "Cette chaîne n’existe pas.", statut: 404 };
  const [f, amis, moiFig] = await Promise.all([lireChaine(supabase, h, i), h === moi.id ? Promise.resolve([] as string[]) : amisDe(supabase, h), figurineVue(supabase, moi.id, false)]);
  if (!moiFig) return { error: "Crée d’abord ton Mini-moi.", statut: 403 };
  if (!f || (h !== moi.id && !amis.includes(moi.id))) return { error: "Cette chaîne n’existe pas.", statut: 404 };
  if (f.repliques.length >= CHAINE.repliquesMax) return { error: PHRASES_CHAINE.fermee, statut: 409 };
  const r = await repliqueDe(supabase, moi, { h, id: i, n: f.repliques.length }, o, [...PHRASES_REPONDRE, ...PHRASES_LANCER]);
  if (!r.r) return { error: r.error, statut: r.statut };
  // (relue juste avant d'écrire : une réplique arrivée entre-temps reste)
  const avant = (await lireChaine(supabase, h, i)) ?? f;
  if (avant.repliques.length >= CHAINE.repliquesMax) return { error: PHRASES_CHAINE.fermee, statut: 409 };
  const suite: FicheChaine = { ...avant, repliques: [...avant.repliques, r.r] };
  if (!(await ecrireJson(supabase, cheminChaine(h, i), suite))) return { error: "Ta réplique n’est pas partie. Réessaie.", statut: 502 };
  const chaine = await vue(supabase, h, suite, moi.id, new Map());
  if (h === moi.id) return chaine ? { chaine } : {};
  const n = PHRASES_CHAINE.notifReponse(moiFig.prenom || "Ton ami");
  return { ...(chaine ? { chaine } : {}), prevenir: () => prevenirUnHabitantAppli(supabase, h, { ...n, url: ADRESSE_ONGLET, tag: `chaine-${i}` }, "proches") };
}
