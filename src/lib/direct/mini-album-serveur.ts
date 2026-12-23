/**
 * 📒 L'ALBUM DE « MOI », CÔTÉ SERVEUR (lot AL1, `docs/univers/album.md` § 5) : coller une histoire, la changer, la jeter, dire
 * « Pas envie » à une question de son Mini-moi. La forme : `mini-album.ts`.
 *
 * Rangé à part du carnet (`mini/<id>/album.json`), pour qu'une histoire et une scène gardées en même temps ne s'effacent pas.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, depotDans } from "./ma-figurine-serveur";
import { HISTOIRES_MAX, HISTOIRE_MAX, PUBLICS_HISTOIRE, albumAllume, demandeDuJour, ditOuLeTrouver, estIcone, iconeDe, questionMini, type Album, type AlbumPublic, type Histoire } from "./mini-album";
import type { Carnet } from "./mini-clikme";
import { dossier, ecrireCarnet, nouvelId } from "./mini-clikme-serveur";
import { motInterdit } from "./mots-interdits";
import { joindreAilleurs } from "./salons-ouverts";
import { court } from "./serie-pro-semaine";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat = { id: string } | { erreur: string; statut: number };

async function lireAlbum(supabase: Supabase, id: string): Promise<Album> {
  const b = await depotDans(supabase, dossier(id)).lire("album.json").catch(() => null);
  if (!b) {
    // (il est là mais ne se lit pas, ou le stockage ne répond pas : on s'arrête, plutôt que d'écrire un album vide par-dessus)
    const { data, error } = await supabase.storage.from(SEAU_FIGURINES).list(dossier(id), { limit: 100, search: "album.json" });
    if (error || data?.some((f) => f.name === "album.json")) throw new Error("album illisible");
    return { version: 1, histoires: [], passees: [] };
  }
  return JSON.parse(b.toString("utf8")) as Album;
}
async function ecrireAlbum(supabase: Supabase, id: string, a: Album): Promise<void> {
  if (!(await depotDans(supabase, dossier(id)).ecrire("album.json", Buffer.from(JSON.stringify(a)), "application/json"))) throw new Error("album refusé par le stockage");
}

/** Ce qu'il voit dans Moi : ses histoires, la plus récente d'abord. */
export async function albumPublic(supabase: Supabase, c: Carnet): Promise<AlbumPublic | null> {
  if (!albumAllume(c)) return null;
  const a = await lireAlbum(supabase, c.id);
  return { histoires: [...a.histoires].reverse(), demande: demandeDuJour(a) };
}
/** 🔑 `/m/<jeton>?album=1` : l'album s'ouvre pour lui seul, avant tout le monde. */
export async function essayerAlbum(supabase: Supabase, c: Carnet): Promise<Carnet> {
  if (c.essaiAlbum) return c;
  const carnet = { ...c, essaiAlbum: true };
  await ecrireCarnet(supabase, carnet);
  return carnet;
}

/** ✨ « Coller dans mon album » : une réponse à son Mini-moi, une histoire à lui, ou une histoire changée (`id`). */
export async function coller(supabase: Supabase, c: Carnet, o: { id: unknown; question: unknown; texte: unknown; icone: unknown; public: unknown }): Promise<Resultat> {
  if (!albumAllume(c)) return { erreur: "Pas encore ouvert.", statut: 409 };
  const texte = court(o.texte, HISTOIRE_MAX);
  if (!texte) return { erreur: "Raconte-lui quelque chose.", statut: 400 };
  if (motInterdit(texte)) return { erreur: "Pas ce mot-là. Trouve mieux !", statut: 400 };
  if (joindreAilleurs(texte)) return { erreur: "Ni numéro, ni adresse, ni réseau social : ton Mini-moi le répéterait.", statut: 400 };
  if (ditOuLeTrouver(texte)) return { erreur: "On saurait où te trouver. Raconte-le sans l’adresse ni le nom de l’école.", statut: 400 };
  const qui = PUBLICS_HISTOIRE.find((p) => p.cle === o.public)?.cle ?? "amis";
  const a = await lireAlbum(supabase, c.id);
  const avant = o.id ? a.histoires.find((h) => h.id === o.id) : undefined;
  if (o.id && !avant) return { erreur: "Cette histoire n’est plus là.", statut: 404 };
  if (avant) {
    const h: Histoire = { ...avant, texte, public: qui, icone: estIcone(o.icone) ? o.icone : avant.icone };
    await ecrireAlbum(supabase, c.id, { ...a, histoires: a.histoires.map((x) => (x === avant ? h : x)) });
    return { id: h.id };
  }
  if (a.histoires.length >= HISTOIRES_MAX) return { erreur: "Ton album est plein. Jette une histoire.", statut: 409 };
  const q = questionMini(o.question);
  // (un double toucher : la même réponse, pas deux fois)
  const deja = q && a.histoires.find((h) => h.mini === q.cle);
  if (deja) return { id: deja.id };
  const devine = iconeDe(texte, q?.texte);
  const h: Histoire = { id: nouvelId(10), le: new Date().toISOString(), question: q?.texte ?? "", ...(q ? { mini: q.cle } : {}), texte, icone: estIcone(o.icone) ? o.icone : devine === "bulle" && q ? q.icone : devine, public: qui };
  await ecrireAlbum(supabase, c.id, { ...a, histoires: [...a.histoires, h] });
  return { id: h.id };
}
/** 🙅 « Pas envie » : son Mini-moi ne la repose plus. */
export async function pasEnvie(supabase: Supabase, c: Carnet, question: unknown): Promise<Resultat> {
  const q = questionMini(question);
  if (!albumAllume(c) || !q) return { erreur: "Question inconnue.", statut: 400 };
  const a = await lireAlbum(supabase, c.id);
  if (!a.passees.some((x) => x.cle === q.cle)) await ecrireAlbum(supabase, c.id, { ...a, passees: [...a.passees, { cle: q.cle, le: new Date().toISOString() }] });
  return { id: "" };
}
/** 🗑️ Une histoire jetée : elle disparaît tout de suite (et son Mini-moi ne redemande pas). */
export async function jeter(supabase: Supabase, c: Carnet, id: unknown): Promise<Resultat> {
  const a = await lireAlbum(supabase, c.id);
  const h = a.histoires.find((x) => x.id === id);
  if (!h) return { id: "" };
  await ecrireAlbum(supabase, c.id, { ...a, histoires: a.histoires.filter((x) => x !== h), passees: h.mini ? [...a.passees, { cle: h.mini, le: h.le }] : a.passees });
  return { id: "" };
}
