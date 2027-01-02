/**
 * 🧪 UN FAUX SUPABASE, EN MÉMOIRE — pour essayer les salons sans base réelle.
 *
 * Il répond comme PostgREST (`/rest/v1/<table>`) et comme le stockage
 * (`/storage/v1/object/…`) à ce dont l'application se sert : filtres eq, neq,
 * in, is, not, gte, lt, lte, gt, ilike ; order ; limit ; offset (pagination) ; select de colonnes ; count ;
 * insert / update / delete ; envoi d'un fichier ; adresse signée (lecture et
 * envoi) ; seaux (lire, créer) ; adresse publique — REFUSÉE pour un seau
 * privé, comme le vrai.
 *
 * CE N'EST PAS UNE BASE : pas de transactions, pas de jointures, des clés
 * primaires seulement là où les salons en ont besoin. Les essais faits avec
 * lui disent que les règles sont bien appliquées par la route ; ils ne
 * remplacent pas un essai sur la vraie base.
 *
 *   node scripts/faux-supabase.mjs [port]          (54321 par défaut)
 *
 * puis lancer l'application avec
 *   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_SERVICE_ROLE_KEY=faux NEXT_PUBLIC_SUPABASE_ANON_KEY=faux
 */
import fs from "node:fs";
import http from "node:http";
import { createHash, randomBytes, randomUUID } from "node:crypto";

const PORT = Number(process.argv[2] || 54321);
const SEAUX_PRIVES = new Set(["salons-prives", "maison-privee", "figurines-clients"]);

const tables = new Map();
const fichiers = new Map(); // `${seau}/${chemin}` → { type, octets }
const signes = new Map(); // jeton → { cle, expire } (les adresses d'envoi)
/**
 * Les adresses signées de LECTURE : vérifiables sans mémoire, comme les vraies (un jeton signé) — le serveur de l'appli
 * garde ses adresses d'un essai à l'autre (`signer`, `ma-figurine-serveur.ts`), alors que ce faux repart à neuf.
 */
const SECRET_SIGNE = "faux-supabase-signature";
const jetonSigne = (cle, expire) => {
  const charge = Buffer.from(JSON.stringify({ cle, expire })).toString("base64url");
  return `${charge}.${createHash("sha256").update(`${SECRET_SIGNE}.${charge}`).digest("base64url").slice(0, 22)}`;
};
const lireJetonSigne = (jeton) => {
  const [charge, sceau] = String(jeton).split(".");
  if (!charge || !sceau) return null;
  if (createHash("sha256").update(`${SECRET_SIGNE}.${charge}`).digest("base64url").slice(0, 22) !== sceau) return null;
  try {
    return JSON.parse(Buffer.from(charge, "base64url").toString());
  } catch {
    return null;
  }
};
let suite = 1;
const maintenant = () => new Date().toISOString();
const hex = (n) => randomBytes(n).toString("hex");

const DEFAUTS = {
  human_habitants: () => ({
    id: randomUUID(),
    device_token: hex(16),
    email: null,
    prenom: "",
    ville_slug: "",
    quartier: "",
    rayon_m: 2000,
    categories: [],
    recoit_resume: true,
    recoit_alertes: true,
    recoit_suivis: true,
    recoit_ville_infos: false,
    silence_avant: 9,
    silence_apres: 20,
    confirmed_at: null,
    unsub_token: hex(8),
    telephone: null,
    look: null,
    prenom_vitrine: true,
  }),
  human_conversations: () => ({ cree_le: maintenant(), activite: maintenant(), prive: true, supprime_le: null, createur: null }),
  // ✨ « Mon vœu » (migration `20261111090000_clik_voeu.sql`)
  clik_voeu: () => ({ statut: "en_route", ville_slug: "", adulte: true, a_distance: false, cree_le: maintenant(), modifie_le: null, pause_le: null, jours_pause: 0, fini_le: null, aide_par: null, historique: [], signale_le: null }),
  clik_voeu_vue: () => ({ id: suite++, montre_le: maintenant(), geste: null, tete: null, texte: null, son: null, geste_le: null, vu_le: null, signale_le: null }),
  clik_voeu_serie: () => ({ jours: 0, dernier_jour: null, record: 0 }),
  human_conversation_gestes: () => ({ id: suite++, cree_le: maintenant(), masque_le: null }),
  human_conversation_membres: () => ({ role: "membre", qui: "", sourdine: false, entre_le: maintenant(), quitte_le: null, exclu_le: null }),
  human_conversation_invitations: () => ({ statut: "attente", cree_le: maintenant(), expire_le: null, pour: null, par_qui: "" }),
  human_conversation_demandes: () => ({ statut: "attente", cree_le: maintenant(), decide_le: null, invitation: null, qui: "" }),
  human_conversation_signalements: () => ({ id: suite++, cree_le: maintenant(), traite_le: null, geste: null }),
  human_habitant_blocages: () => ({ cree_le: maintenant() }),
  human_maisons_privees: () => ({ memoire: {}, maj_le: maintenant() }),
  // 🎬 « Créer ma série » (pro.clikme.fr) : la vraie table donne son `id` et sa date.
  human_vitrine_sites: () => ({ id: randomUUID(), created_at: maintenant() }),
  human_maison_elements: () => ({ id: randomUUID(), sorte: "", donnees: {}, photo: null, cree_le: maintenant(), maj_le: maintenant() }),
  human_habitant_codes: () => ({ id: suite++, ville_slug: "", essais: 0, utilise_le: null, cree_le: maintenant() }),
  // LA VILLE PARTAGÉE — voir `20261006120000_ville_partagee.sql`.
  human_ville_publications: () => ({ cree_le: maintenant(), retire_le: null, masque: false, verdict: null, persistant: false }),
  human_ville_gestes: () => ({ id: suite++, cree_le: maintenant() }),
  human_ville_signalements: () => ({ cree_le: maintenant(), motif: null }),
  // LE FIL DES COMMERÇANTS : la vraie table donne son `id` (uuid) et sa date.
  human_publications: () => ({ id: randomUUID(), publie_le: maintenant(), retire_le: null }),
  // L'ÉCHANGE ENTRE COMMERÇANTS — `…_echanges_commercants.sql` et `…_echanges_reseau.sql`.
  human_echanges_offres: () => ({ du_jour: false, photo: null, metier: "", branche: "", ville: "", ville_slug: "", actif: true, equipe: 1, cadeau_titre: null, cadeau_prix: null, cadeau_par_mois: null, regles_acceptees_le: maintenant(), cree_le: maintenant(), maj_le: maintenant(), paiement: "les_deux" }),
  // SES 2e ET 3e OFFRES — `…_echanges_offres.sql`.
  human_echanges_offres_autres: () => ({ id: randomUUID(), photo: null, paiement: "les_deux", actif: true, cree_le: maintenant(), maj_le: maintenant() }),
  human_echanges_cadeaux: () => ({ id: randomUUID(), photo: null, occasion: "", cree_le: maintenant() }),
  human_echanges_bons: () => nouveauBon({}),
  human_echanges_membres: () => ({ id: randomUUID(), cree_le: maintenant(), active_le: null, retire_le: null }),
  // LA FACTURE D'ÉCHANGE — `…_echanges_factures.sql`.
  human_echanges_facturation: () => ({ capital: null, immatriculation: null, tva_intra: null, franchise: false, taux: null, nature: "biens", maj_le: maintenant() }),
  // « SIGNALER » UN BON NON HONORÉ — `…_echanges_signalements.sql`.
  human_echanges_signalements: () => ({ id: randomUUID(), detail: null, statut: "ouvert", cree_le: maintenant(), traite_le: null }),
  human_echanges_pauses: () => ({ depuis: maintenant(), offre_active_avant: true, levee_le: null }),
  // LES CAGES ET LE CARNET — `…_clik_cages.sql` et `…_clik_visites.sql` : la vraie table donne son `id`.
  clik_cage: () => ({ id: randomUUID(), prenom: "", look: "", created_at: maintenant(), updated_at: maintenant() }),
  clik_contact: () => ({ id: randomUUID(), whatsapp: null, accord_le: null, stop_le: null, created_at: maintenant(), updated_at: maintenant() }),
  clik_visite: () => ({ id: randomUUID(), created_at: maintenant() }),
  clik_message: () => ({ id: randomUUID(), plus: "", envoye_le: maintenant() }),
  clik_ardoise: () => ({ ecrite_le: maintenant() }),
  clik_mot: () => ({ id: randomUUID(), liste: false, coeur_le: null, cadeau: "", cadeau_le: null, epingle_le: null, created_at: maintenant() }),
  // LA FOULE DU JOUR — `…_clik_famille.sql`.
  clik_presence: () => ({ amene_par: null, created_at: maintenant() }),
  // LES BONS PLANS ET « JE TE GÂTE » — `…_clik_bons_plans.sql`.
  clik_bon_plan: () => ({ id: randomUUID(), publie_le: maintenant(), retire_le: null, created_at: maintenant() }),
  clik_gate: () => ({ updated_at: maintenant() }),
  // LA SURPRISE DU CHEF — `…_clik_surprises.sql`.
  clik_surprise: () => ({ id: randomUUID(), pris: 0, retire_le: null, created_at: maintenant() }),
  clik_surprise_tirage: () => ({ pris_le: null, laisse_le: null, code: null, servie_le: null, created_at: maintenant() }),
  // SON ACCORD POUR LES VIDÉOS — `…_clik_accord_video.sql`.
  clik_accord: () => ({ video: false, updated_at: maintenant() }),
  // SA PROPRE FIGURINE — `…_clik_ma_figurine.sql`.
  clik_ma_figurine: () => ({ prenom: "", photo: null, accord_le: null, demande_le: maintenant(), refus: null, neutre: null, parle: null, prete_le: null, updated_at: maintenant() }),
  clik_figurine_message: () => ({ duree: null, commerces: [], sentiment: null, ecoutes: 0, signale_le: null, retire_le: null, created_at: maintenant() }),
};
const CLES = {
  human_conversations: ["id"],
  human_conversation_invitations: ["id"],
  human_conversation_membres: ["conversation", "habitant"],
  human_conversation_demandes: ["conversation", "habitant"],
  human_habitant_blocages: ["habitant", "bloque"],
  human_habitants: ["id"],
  human_maisons_privees: ["habitant"],
  human_ville_publications: ["id"],
  human_echanges_offres: ["site_id"],
  human_echanges_offres_autres: ["id"],
  human_echanges_bons: ["id"],
  human_echanges_cadeaux: ["id"],
  human_echanges_membres: ["id"],
  human_echanges_facturation: ["site_id"],
  human_echanges_signalements: ["id"],
  human_echanges_pauses: ["site_id"],
  clik_cage: ["habitant_id", "site_id", "film"],
  clik_contact: ["habitant_id", "site_id"],
  clik_visite: ["site_id", "habitant_id", "jour"],
  clik_ardoise: ["site_id"],
  clik_mot: ["site_id", "habitant_id", "jour"],
  clik_presence: ["site_id", "habitant_id", "jour"],
  clik_bon_plan: ["id"],
  clik_ma_figurine: ["habitant_id"],
  clik_figurine_message: ["id"],
  clik_gate: ["site_id", "mois"],
  clik_surprise: ["id"],
  clik_surprise_tirage: ["site_id", "jour", "habitant_id"],
  clik_accord: ["site_id", "habitant_id"],
  clik_voeu: ["id"],
  clik_voeu_vue: ["voeu_id", "destinataire_id"],
  clik_voeu_serie: ["habitant_id"],
};

/** Le déclencheur `echanges_pause_garde` : en pause après deux signalements, une offre ne se remet pas en ligne. */
function gardePause(table) {
  if (table !== "human_echanges_offres") return;
  const enPause = new Set(lignes("human_echanges_pauses").filter((z) => !z.levee_le).map((z) => z.site_id));
  for (const o of lignes(table)) if (o.actif && enPause.has(o.site_id)) o.actif = false;
}

/** Un bon d'échange neuf, comme la table le remplit (30 jours de validité). */
function nouveauBon(champs) {
  return {
    id: randomUUID(),
    statut: "reserve",
    annule_par: null,
    cree_le: maintenant(),
    utilise_le: null,
    annule_le: null,
    pour: "moi",
    cadeau_id: null,
    donne_le: null,
    venus: null,
    du_jour: false,
    photo: null,
    expire_le: new Date(Date.now() + 30 * 86400000).toISOString(),
    membre_id: null,
    valide_par: null,
    mode: "credits",
    offre_id: null,
    ...champs,
  };
}
/** Les colonnes calculées (`20261024120000_echanges_moitie_simple.sql`) : à moitié prix, la moitié en euros, et aucun crédit. */
const avecMoitie = (b) => ({ ...b, credits: b.mode === "moitie" ? 0 : b.prix, a_regler: b.mode === "moitie" ? Math.round(b.prix * 50) / 100 : 0 });

const lignes = (t) => {
  if (!tables.has(t)) tables.set(t, []);
  return tables.get(t);
};

function valeur(brut) {
  const v = decodeURIComponent(brut);
  return v.startsWith('"') && v.endsWith('"') ? v.slice(1, -1) : v;
}
function filtre(param, brut) {
  const i = brut.indexOf(".");
  const op = brut.slice(0, i);
  const reste = brut.slice(i + 1);
  return (r) => {
    // « metadata->>cle » : un champ d'une colonne JSON, lu comme du texte (comme Postgres)
    const [col, cle] = param.split("->>");
    const x = cle === undefined ? r[param] : r[col] && typeof r[col] === "object" && r[col][cle] !== undefined && r[col][cle] !== null ? String(r[col][cle]) : null;
    switch (op) {
      case "eq":
        return x !== null && x !== undefined && String(x) === valeur(reste);
      case "neq":
        return String(x) !== valeur(reste);
      case "not":
        return !filtre(param, reste)(r);
      case "is":
        return reste === "null" ? x === null || x === undefined : reste === "true" ? x === true : x === false;
      case "in": {
        const liste = reste.replace(/^\(|\)$/g, "").split(",").map(valeur);
        return x !== null && x !== undefined && liste.includes(String(x));
      }
      case "gte":
        return x !== null && x !== undefined && String(x) >= valeur(reste);
      case "gt":
        return x !== null && x !== undefined && String(x) > valeur(reste);
      case "lte":
        return x !== null && x !== undefined && String(x) <= valeur(reste);
      case "lt":
        return x !== null && x !== undefined && String(x) < valeur(reste);
      case "like": {
        const brut = reste.startsWith('"') && reste.endsWith('"') ? reste.slice(1, -1) : reste;
        const motif = brut.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".");
        return x !== null && x !== undefined && new RegExp(`^${motif}$`, "s").test(String(x));
      }
      case "ilike": {
        // « %annecy% » : % pour n'importe quoi, _ pour un caractère, sans tenir compte de la casse
        // (pas `valeur` : l'adresse est déjà décodée, et un « % » nu ne se décode pas)
        const brut = reste.startsWith('"') && reste.endsWith('"') ? reste.slice(1, -1) : reste;
        const motif = brut.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".");
        return x !== null && x !== undefined && new RegExp(`^${motif}$`, "is").test(String(x));
      }
      default:
        return true;
    }
  };
}
function filtres(url) {
  const f = [];
  for (const [k, v] of url.searchParams) if (!["select", "order", "limit", "offset", "on_conflict", "columns"].includes(k)) f.push(filtre(k, v));
  return (r) => f.every((g) => g(r));
}
function projeter(r, select) {
  if (!select || select.trim() === "*") return { ...r };
  const out = {};
  for (const c of select.split(",").map((x) => x.trim()).filter(Boolean)) out[c] = r[c] ?? null;
  return out;
}
function trier(rs, order) {
  if (!order) return rs;
  const [col, sens] = order.split(".");
  return [...rs].sort((a, b) => {
    const x = a[col];
    const y = b[col];
    const c = typeof x === "number" && typeof y === "number" ? x - y : String(x ?? "").localeCompare(String(y ?? ""));
    return sens === "desc" ? -c : c;
  });
}
const corps = (req) =>
  new Promise((ok) => {
    const morceaux = [];
    req.on("data", (m) => morceaux.push(m));
    req.on("end", () => ok(Buffer.concat(morceaux)));
  });
/** L'administrateur des tests : voir la session « faux-admin » plus bas. */
const ADMIN_TEST = "00000000-0000-4000-8000-0000000ad001";

function repondre(res, statut, donnees, entetes = {}) {
  res.writeHead(statut, { "content-type": "application/json", ...entetes });
  res.end(donnees === undefined ? "" : JSON.stringify(donnees));
}

async function rest(req, res, url, table) {
  const objet = (req.headers.accept || "").includes("vnd.pgrst.object");
  const prefer = req.headers.prefer || "";
  const select = url.searchParams.get("select");
  const garder = filtres(url);
  if (req.method === "GET" || req.method === "HEAD") {
    let rs = trier(lignes(table).filter(garder), url.searchParams.get("order"));
    const total = rs.length;
    const lim = Number(url.searchParams.get("limit"));
    const off = Number(url.searchParams.get("offset")) || 0;
    if (lim || off) rs = rs.slice(off, lim ? off + lim : undefined);
    const entetes = /count=/.test(prefer) ? { "content-range": `0-${Math.max(0, rs.length - 1)}/${total}` } : {};
    if (req.method === "HEAD") return repondre(res, 200, undefined, entetes);
    const sortie = rs.map((r) => projeter(r, select));
    if (objet) return sortie.length === 1 ? repondre(res, 200, sortie[0], entetes) : repondre(res, 406, { message: "JSON object requested, multiple (or no) rows returned" });
    return repondre(res, 200, sortie, entetes);
  }
  const brut = (await corps(req)).toString();
  const donnees = brut ? JSON.parse(brut) : null;
  const representation = /return=representation/.test(prefer);
  if (req.method === "POST") {
    const recues = Array.isArray(donnees) ? donnees : [donnees];
    const cles = url.searchParams.get("on_conflict")?.split(",") ?? CLES[table];
    // UPSERT (`resolution=merge-duplicates`) : la ligne qui existe déjà prend les champs envoyés.
    if (/resolution=merge-duplicates/.test(prefer) && cles) {
      const sortie = [];
      for (const d of recues) {
        const deja = lignes(table).find((r) => cles.every((k) => String(r[k]) === String(d[k])));
        if (deja) Object.assign(deja, d);
        else lignes(table).push({ ...(DEFAUTS[table]?.() ?? {}), ...d });
        sortie.push(deja ?? lignes(table)[lignes(table).length - 1]);
      }
      gardePause(table);
      if (!representation) return repondre(res, 201, undefined);
      return repondre(res, 201, sortie.map((r) => projeter(r, select)));
    }
    // (`resolution=ignore-duplicates` : la ligne qui existe déjà reste telle quelle, la nouvelle n'entre pas — la frise, P2)
    if (/resolution=ignore-duplicates/.test(prefer) && cles) {
      const neuves = recues.filter((d) => !lignes(table).some((r) => cles.every((k) => String(r[k]) === String(d[k])))).map((d) => ({ ...(DEFAUTS[table]?.() ?? {}), ...d }));
      lignes(table).push(...neuves);
      gardePause(table);
      if (!representation) return repondre(res, 201, undefined);
      return repondre(res, 201, neuves.map((r) => projeter(r, select)));
    }
    const neuves = recues.map((d) => ({ ...(DEFAUTS[table]?.() ?? {}), ...d }));
    for (const n of neuves)
      if (cles && lignes(table).some((r) => cles.every((k) => String(r[k]) === String(n[k]))))
        return repondre(res, 409, { code: "23505", message: "duplicate key value violates unique constraint" });
    lignes(table).push(...neuves);
    gardePause(table);
    if (!representation) return repondre(res, 201, undefined);
    const sortie = neuves.map((r) => projeter(r, select));
    return repondre(res, 201, objet ? sortie[0] : sortie);
  }
  if (req.method === "PATCH") {
    const touchees = lignes(table).filter(garder);
    for (const r of touchees) Object.assign(r, donnees);
    gardePause(table);
    if (!representation) return repondre(res, 204, undefined);
    return repondre(res, 200, touchees.map((r) => projeter(r, select)));
  }
  if (req.method === "DELETE") {
    const partent = lignes(table).filter(garder);
    tables.set(
      table,
      lignes(table).filter((r) => !garder(r)),
    );
    // (`.delete().select()` : ce qui vient de partir)
    if (/return=representation/.test(req.headers.prefer ?? "")) return repondre(res, 200, partent);
    return repondre(res, 204, undefined);
  }
  return repondre(res, 405, { message: "méthode" });
}

/* ═══ L'ÉCHANGE ENTRE COMMERÇANTS — la copie des fonctions SQL ══════════════
   `ECHANGES_ABSENT=1` : comme une base où la seconde migration n'est pas appliquée. */
function echanges(nom, a) {
  if (process.env.ECHANGES_ABSENT === "1") return undefined;
  const bons = lignes("human_echanges_bons");
  const offre = (id) => lignes("human_echanges_offres").find((o) => o.site_id === id);
  const expirer = () => {
    let n = 0;
    for (const b of bons) if (b.statut === "reserve" && b.expire_le < maintenant()) (b.statut = "expire"), n++;
    return n;
  };
  const debut = (() => {
    const j = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit" }).format(new Date());
    return new Date(`${j}-01T00:00:00+01:00`).toISOString();
  })();
  // L'ÉQUIPE QUI COMPTE (`echanges_equipe`) : le responsable, et ceux qui ont ouvert leur lien sans être retirés.
  const equipe = (site) => Math.min(5, 1 + lignes("human_echanges_membres").filter((m) => m.site_id === site && m.active_le && !m.retire_le).length);
  const peut = (site, parPersonne) => {
    const gagne = bons.filter((b) => b.fournisseur_id === site && b.mode !== "moitie" && b.statut === "utilise").reduce((s, b) => s + b.prix, 0);
    const pris = bons.filter((b) => b.preneur_id === site && b.mode !== "moitie" && ["reserve", "utilise"].includes(b.statut)).reduce((s, b) => s + b.prix, 0);
    return equipe(site) * Math.max(0, parPersonne) + gagne - pris;
  };
  const ceMois = (site, pour) => bons.filter((b) => b.fournisseur_id === site && b.pour === pour && ["reserve", "utilise"].includes(b.statut) && b.cree_le >= debut).length;
  if (nom === "echanges_expirer") return expirer();
  if (nom === "echanges_prendre") {
    const mode = a.p_mode ?? "credits";
    if (!["credits", "moitie"].includes(mode)) return { ok: false, raison: "mode" };
    if (a.p_preneur === a.p_fournisseur) return { ok: false, raison: "soi" };
    expirer();
    const m = a.p_membre ? lignes("human_echanges_membres").find((x) => x.id === a.p_membre) : null;
    if (a.p_membre && (!m || m.site_id !== a.p_preneur || m.retire_le)) return { ok: false, raison: "membre" };
    const op = offre(a.p_preneur);
    if (!op || !op.actif) return { ok: false, raison: "sans_offre" };
    const premiere = offre(a.p_fournisseur);
    if (!premiere || !premiere.actif) return { ok: false, raison: "offre_retiree" };
    // L'OFFRE CHOISIE : sa première, ou sa 2e ou 3e (`p_offre`).
    const autre = a.p_offre ? lignes("human_echanges_offres_autres").find((x) => x.id === a.p_offre) : null;
    if (a.p_offre && (!autre || autre.site_id !== a.p_fournisseur || !autre.actif)) return { ok: false, raison: "offre_retiree" };
    const of = autre ? { ...autre, du_jour: false } : premiere;
    const paiement = of.paiement ?? "les_deux";
    if (paiement !== "les_deux" && paiement !== mode) return { ok: false, raison: "paiement", paiement };
    if (mode === "credits") {
      if (m) {
        const lui = bons.filter((b) => b.membre_id === m.id && b.mode !== "moitie" && ["reserve", "utilise"].includes(b.statut) && b.cree_le >= debut).reduce((t, b) => t + b.prix, 0);
        if (lui + of.prix > a.p_par_personne) return { ok: false, raison: "plafond_perso", reste: Math.max(a.p_par_personne - lui, 0) };
      }
      const v = peut(a.p_preneur, a.p_par_personne);
      if (v < of.prix) return { ok: false, raison: "solde", manque: of.prix - Math.max(v, 0) };
    }
    // LA LIMITE DE CETTE OFFRE : seuls ses bons à elle comptent.
    const ceMoisOffre = bons.filter((b) => b.fournisseur_id === a.p_fournisseur && b.pour === "moi" && (b.offre_id ?? null) === (a.p_offre ?? null) && ["reserve", "utilise"].includes(b.statut) && b.cree_le >= debut).length;
    if (ceMoisOffre >= of.par_mois) return { ok: false, raison: "complet" };
    if (bons.some((b) => b.code === a.p_code)) return { doublon: true };
    const bon = avecMoitie(
      nouveauBon({ code: a.p_code, preneur_id: a.p_preneur, fournisseur_id: a.p_fournisseur, titre: of.titre, prix: of.prix, photo: of.photo, du_jour: of.du_jour, membre_id: m?.id ?? null, mode, offre_id: a.p_offre ?? null }),
    );
    bons.push(bon);
    return { ok: true, bon };
  }
  if (nom === "echanges_offrir") {
    if (a.p_donneur === a.p_fournisseur) return { ok: false, raison: "soi" };
    const q = Number(a.p_quantite);
    if (!(q >= 1 && q <= 60) || (a.p_codes ?? []).length < q) return { ok: false, raison: "quantite" };
    expirer();
    const od = offre(a.p_donneur);
    if (!od || !od.actif) return { ok: false, raison: "sans_offre" };
    const of = offre(a.p_fournisseur);
    if (!of || !of.actif || !of.cadeau_titre) return { ok: false, raison: "offre_retiree" };
    const total = q * of.cadeau_prix;
    const v = peut(a.p_donneur, a.p_par_personne);
    if (v < total) return { ok: false, raison: "solde", manque: total - Math.max(v, 0) };
    const deja = ceMois(a.p_fournisseur, "client");
    if (deja + q > of.cadeau_par_mois) return { ok: false, raison: "complet", restant: Math.max(of.cadeau_par_mois - deja, 0) };
    if (a.p_codes.slice(0, q).some((c) => bons.some((b) => b.code === c))) return { doublon: true };
    const c = { id: randomUUID(), donneur_id: a.p_donneur, fournisseur_id: a.p_fournisseur, titre: of.cadeau_titre, prix: of.cadeau_prix, photo: of.photo, occasion: String(a.p_occasion ?? "").slice(0, 80), quantite: q, cree_le: maintenant() };
    lignes("human_echanges_cadeaux").push(c);
    for (const code of a.p_codes.slice(0, q))
      bons.push(nouveauBon({ code, preneur_id: a.p_donneur, fournisseur_id: a.p_fournisseur, titre: c.titre, prix: c.prix, photo: c.photo, pour: "client", cadeau_id: c.id }));
    return { ok: true, cadeau: c };
  }
  // LA FACTURE D'ÉCHANGE (`echanges_facturer`) : rien sans ses infos ; un bon validé chez lui, à son
  // prix, sans facture ; la série de l'année, sans trou, dans l'ordre des remises.
  if (nom === "echanges_facturer") {
    if (!lignes("human_echanges_facturation").some((f) => f.site_id === a.p_fournisseur)) return 0;
    const annee = Number(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric" }).format(new Date()));
    const factures = lignes("human_echanges_factures");
    const remise = (l) => bons.find((b) => b.id === l.bon)?.utilise_le ?? "";
    const ls = [...(a.p_lignes ?? [])].sort((x, y) => remise(x).localeCompare(remise(y)) || String(x.bon).localeCompare(String(y.bon)));
    let n = 0;
    for (const l of ls) {
      const b = bons.find((x) => x.id === l.bon);
      if (!b || b.fournisseur_id !== a.p_fournisseur || b.statut !== "utilise") continue;
      // À moitié prix, la facture est de la moitié payée (`a_regler`).
      const du = b.mode === "moitie" ? Math.round(b.prix * 50) / 100 : b.prix;
      if (Number(l.ttc) !== du) continue;
      if (factures.some((f) => f.bon_id === b.id)) continue;
      if (Math.round((Number(l.ht) + Number(l.tva)) * 100) !== Math.round(du * 100)) continue;
      const rang = 1 + factures.filter((f) => f.fournisseur_id === a.p_fournisseur && f.annee === annee).reduce((m, f) => Math.max(m, f.rang), 0);
      factures.push({
        id: randomUUID(),
        bon_id: b.id,
        fournisseur_id: a.p_fournisseur,
        preneur_id: b.preneur_id,
        annee,
        rang,
        numero: `ECH-${annee}-${String(rang).padStart(4, "0")}`,
        jeton: randomUUID().replace(/-/g, "") + randomUUID().replace(/-/g, ""),
        emise_le: maintenant(),
        livree_le: b.utilise_le ?? maintenant(),
        ttc: du,
        ht: Number(l.ht),
        tva: Number(l.tva),
        taux: l.taux ?? null,
        contenu: l.contenu ?? {},
      });
      n++;
    }
    return n;
  }
  // « SIGNALER » (`echanges_signaler`) : celui qui a pris le bon, une fois, dans les 60 jours ; un bon
  // réservé est annulé ; deux commerces différents depuis la dernière levée → pause.
  if (nom === "echanges_signaler") {
    if (!["refuse", "different", "ferme", "autre"].includes(a.p_motif)) return { ok: false, raison: "motif" };
    const b = bons.find((x) => x.id === a.p_bon);
    if (!b || b.preneur_id !== a.p_preneur) return { ok: false, raison: "bon" };
    const sig = lignes("human_echanges_signalements");
    if (sig.some((x) => x.bon_id === b.id)) return { ok: false, raison: "deja" };
    if (b.statut === "annule") return { ok: false, raison: "annule" };
    if (Date.now() - Date.parse(b.cree_le) > 60 * 86400000) return { ok: false, raison: "trop_tard" };
    const s = { ...DEFAUTS.human_echanges_signalements(), bon_id: b.id, signale_par: a.p_preneur, fournisseur_id: b.fournisseur_id, motif: a.p_motif, detail: a.p_detail || null };
    sig.push(s);
    let annule = false;
    if (b.statut === "reserve") Object.assign(b, { statut: "annule", annule_par: "preneur", annule_le: maintenant() }), (annule = true);
    const pauses = lignes("human_echanges_pauses");
    const z = pauses.find((x) => x.site_id === b.fournisseur_id);
    const depuisLevee = z?.levee_le ? Date.parse(z.levee_le) : -Infinity;
    const combien = new Set(sig.filter((x) => x.fournisseur_id === b.fournisseur_id && x.statut !== "rejete" && Date.parse(x.cree_le) > depuisLevee && Date.now() - Date.parse(x.cree_le) <= 90 * 86400000).map((x) => x.signale_par)).size;
    let pause = false;
    if (combien >= 2 && !(z && !z.levee_le)) {
      const o = lignes("human_echanges_offres").find((x) => x.site_id === b.fournisseur_id);
      const ligne = { site_id: b.fournisseur_id, depuis: maintenant(), offre_active_avant: o ? Boolean(o.actif) : true, levee_le: null };
      if (z) Object.assign(z, ligne);
      else pauses.push(ligne);
      if (o) Object.assign(o, { actif: false, maj_le: maintenant() });
      pause = true;
    }
    return { ok: true, signalement: s, annule, pause, signalements: combien };
  }
  if (nom === "echanges_lever_pause") {
    if (!["fonde", "rejete"].includes(a.p_decision)) return { ok: false, raison: "decision" };
    let traites = 0;
    for (const x of lignes("human_echanges_signalements")) if (x.fournisseur_id === a.p_site && x.statut === "ouvert") Object.assign(x, { statut: a.p_decision, traite_le: maintenant() }), traites++;
    const z = lignes("human_echanges_pauses").find((x) => x.site_id === a.p_site && !x.levee_le);
    if (!z) return { ok: true, levee: false, traites };
    z.levee_le = maintenant();
    const o = lignes("human_echanges_offres").find((x) => x.site_id === a.p_site);
    if (o) Object.assign(o, { actif: z.offre_active_avant, maj_le: maintenant() });
    return { ok: true, levee: true, traites };
  }
  return undefined;
}

/** Le fichier d'un envoi `multipart/form-data` (celui de `uploadToSignedUrl` avec un Blob). */
function partieFichier(octets, type) {
  const m = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(type || "");
  if (!m) return null;
  const borne = Buffer.from(`--${m[1] || m[2]}`);
  let i = octets.indexOf(borne);
  while (i >= 0) {
    const debut = i + borne.length + 2;
    const suivante = octets.indexOf(borne, debut);
    if (suivante < 0) break;
    const tete = octets.indexOf(Buffer.from("\r\n\r\n"), debut);
    const entetes = octets.subarray(debut, tete).toString();
    if (/filename=/i.test(entetes)) {
      const t = /content-type:\s*([^\r\n]+)/i.exec(entetes);
      return { type: t ? t[1].trim() : "application/octet-stream", octets: octets.subarray(tete + 4, suivante - 2) };
    }
    i = suivante;
  }
  return null;
}

/** Les seaux, comme `/storage/v1/bucket` : ceux qu'on crée, et les privés connus. */
const seaux = new Map([...SEAUX_PRIVES].map((id) => [id, { id, name: id, public: false }]));

async function seau(req, res, url) {
  const id = decodeURIComponent(url.pathname.replace(/^\/storage\/v1\/bucket\/?/, ""));
  if (req.method === "GET" && id) {
    return seaux.has(id) ? repondre(res, 200, seaux.get(id)) : repondre(res, 400, { statusCode: "404", error: "Bucket not found", message: "Bucket not found" });
  }
  if (req.method === "POST" && !id) {
    const b = JSON.parse((await corps(req)).toString() || "{}");
    if (seaux.has(b.id)) return repondre(res, 400, { statusCode: "409", error: "Duplicate", message: "The resource already exists" });
    seaux.set(b.id, { id: b.id, name: b.name || b.id, public: Boolean(b.public), file_size_limit: b.file_size_limit ?? null, allowed_mime_types: b.allowed_mime_types ?? null });
    return repondre(res, 200, { name: b.id });
  }
  return repondre(res, 405, { message: "méthode" });
}

async function stockage(req, res, url) {
  const p = decodeURIComponent(url.pathname.replace(/^\/storage\/v1\/object\//, ""));
  // L'ADRESSE SIGNÉE D'ENVOI (`createSignedUploadUrl`), puis l'envoi lui-même (`uploadToSignedUrl`).
  if (p.startsWith("upload/sign/")) {
    const cle = p.slice(12);
    if (req.method === "POST") {
      const jeton = hex(12);
      signes.set(jeton, { cle, expire: Date.now() + 7200 * 1000, envoi: true });
      return repondre(res, 200, { url: `/object/upload/sign/${cle}?token=${jeton}` });
    }
    if (req.method === "PUT") {
      const s = signes.get(url.searchParams.get("token") || "");
      if (!s || !s.envoi || s.cle !== cle || s.expire < Date.now()) return repondre(res, 400, { error: "InvalidJWT", message: "Signature invalide ou expirée" });
      const brut = await corps(req);
      const f = partieFichier(brut, req.headers["content-type"]) ?? { type: req.headers["content-type"] || "application/octet-stream", octets: brut };
      const regle = seaux.get(cle.split("/")[0]);
      if (regle?.allowed_mime_types?.length && !regle.allowed_mime_types.includes(f.type)) {
        return repondre(res, 400, { statusCode: "415", error: "invalid_mime_type", message: `mime type ${f.type} is not supported` });
      }
      fichiers.set(cle, { ...f, cree: maintenant() });
      signes.delete(url.searchParams.get("token") || "");
      return repondre(res, 200, { Key: cle });
    }
  }
  // DÉPLACER UN FICHIER (`move`, lot M3 : la vidéo contrôlée quitte son nom de dépôt)
  if (p === "move" && req.method === "POST") {
    const b = JSON.parse((await corps(req)).toString() || "{}");
    const de = `${b.bucketId}/${b.sourceKey}`;
    const vers = `${b.bucketId}/${b.destinationKey}`;
    if (!fichiers.has(de)) return repondre(res, 400, { statusCode: "404", error: "not_found", message: "Object not found" });
    fichiers.set(vers, { ...fichiers.get(de), cree: maintenant() });
    fichiers.delete(de);
    return repondre(res, 200, { message: "Successfully moved" });
  }
  // COPIER UN FICHIER (`copy`, 9 décembre 2026 : la vidéo de « ＋ Créer » posée chez chaque proche)
  if (p === "copy" && req.method === "POST") {
    const b = JSON.parse((await corps(req)).toString() || "{}");
    const de = `${b.bucketId}/${b.sourceKey}`;
    const vers = `${b.bucketId}/${b.destinationKey}`;
    if (!fichiers.has(de)) return repondre(res, 400, { statusCode: "404", error: "not_found", message: "Object not found" });
    fichiers.set(vers, { ...fichiers.get(de), cree: maintenant() });
    return repondre(res, 200, { Key: vers });
  }
  if (p.startsWith("sign/")) {
    const cle = p.slice(5);
    if (req.method === "POST") {
      if (!fichiers.has(cle)) return repondre(res, 400, { statusCode: "404", error: "not_found", message: "Object not found" });
      const { expiresIn = 60 } = JSON.parse((await corps(req)).toString() || "{}");
      return repondre(res, 200, { signedURL: `/object/sign/${cle}?token=${jetonSigne(cle, Date.now() + expiresIn * 1000)}` });
    }
    const s = lireJetonSigne(url.searchParams.get("token") || "");
    if (!s || s.cle !== cle || s.expire < Date.now()) return repondre(res, 400, { error: "InvalidJWT", message: "Signature invalide ou expirée" });
    const f = fichiers.get(cle);
    res.writeHead(200, { "content-type": f.type });
    return res.end(f.octets);
  }
  if (p.startsWith("public/")) {
    const cle = p.slice(7);
    const seau = cle.split("/")[0];
    // UN SEAU PRIVÉ N'A PAS D'ADRESSE PUBLIQUE.
    if (SEAUX_PRIVES.has(seau) || !fichiers.has(cle)) return repondre(res, 400, { statusCode: "404", error: "Bucket not found", message: "Bucket not found" });
    const f = fichiers.get(cle);
    res.writeHead(200, { "content-type": f.type });
    return res.end(f.octets);
  }
  // LE SERVEUR LIT UN FICHIER PRIVÉ (`download`, clé de service) : jamais le navigateur.
  if (req.method === "GET" && fichiers.has(p)) {
    const f = fichiers.get(p);
    res.writeHead(200, { "content-type": f.type });
    return res.end(f.octets);
  }
  // LA LISTE D'UN DOSSIER (`list`) : ses fichiers directs, les plus récents d'abord si on le demande.
  if (p.startsWith("list/") && req.method === "POST") {
    const seau = p.slice(5);
    const { prefix = "", limit = 100, offset = 0, sortBy, search = "" } = JSON.parse((await corps(req)).toString() || "{}");
    const debut = `${seau}/${prefix ? `${String(prefix).replace(/\/+$/, "")}/` : ""}`;
    // (`search` : comme la vraie, les noms qui le contiennent)
    const cherche = String(search).toLowerCase();
    let liste = [...fichiers]
      .filter(([cle]) => cle.startsWith(debut) && !cle.slice(debut.length).includes("/") && (!cherche || cle.slice(debut.length).toLowerCase().includes(cherche)))
      .map(([cle, f]) => ({ name: cle.slice(debut.length), id: cle, created_at: f.cree ?? null, updated_at: f.cree ?? null, metadata: { size: f.octets.length, mimetype: f.type } }));
    if (sortBy?.column === "created_at") liste.sort((x, y) => String(x.created_at).localeCompare(String(y.created_at)) * (sortBy.order === "desc" ? -1 : 1));
    else liste.sort((x, y) => x.name.localeCompare(y.name) * (sortBy?.column === "name" && sortBy.order === "desc" ? -1 : 1));
    // (comme la vraie : ses sous-dossiers aussi, sans `id`, après ses fichiers)
    const dossiers = [...new Set([...fichiers.keys()].filter((cle) => cle.startsWith(debut) && cle.slice(debut.length).includes("/")).map((cle) => cle.slice(debut.length).split("/")[0]))]
      .filter((n) => !cherche || n.toLowerCase().includes(cherche))
      .sort()
      .map((name) => ({ name, id: null, created_at: null, updated_at: null, metadata: null }));
    liste = [...liste, ...dossiers];
    return repondre(res, 200, liste.slice(offset, offset + limit));
  }
  if (req.method === "DELETE") {
    const { prefixes = [] } = JSON.parse((await corps(req)).toString() || "{}");
    for (const c of prefixes) fichiers.delete(`${p}/${c}`);
    return repondre(res, 200, prefixes.map((name) => ({ name })));
  }
  if (req.method === "POST" || req.method === "PUT") {
    // (comme le vrai : sans « upsert », un fichier déjà là n'est jamais écrasé)
    const octets = await corps(req);
    if (req.method === "POST" && req.headers["x-upsert"] === "false" && fichiers.has(p)) return repondre(res, 400, { statusCode: "409", error: "Duplicate", message: "The resource already exists" });
    fichiers.set(p, { type: req.headers["content-type"] || "application/octet-stream", octets, cree: maintenant() });
    return repondre(res, 200, { Key: p, Id: randomUUID() });
  }
  return repondre(res, 404, { message: "inconnu" });
}

/** Les e-mails « envoyés » par le faux Resend (les plus récents à la fin). */
const courriels = [];
// (🌧️ lot S7 : le faux Open-Meteo — le temps réglé par un essai, et combien de fois on l'a demandé)
const meteoReglee = { code: 53, t: 9.4, jour: 1 };
const meteoDemandes = { geo: 0, temps: 0 };
// 📺 (le lot D0 de Découvrir) ce que le faux YouTube a reçu : chaque recherche, avec son filtre
const youtubeDemandes = [];
// (📺 le lot D8 : les chaînes que le faux YouTube connaît, et les appels « chaînes » reçus — à part des recherches)
const chainesConnues = new Map();
const racinesDeChaines = new Map();
const youtubeChaines = [];
/** Les notifications « envoyées » au faux service (les plus récentes à la fin). */
const pushs = [];
const videosEssai = new Map();
// (🎥 le faux Omni : chaque interaction, sa vidéo rendue en ligne ou en fichier)
const interactionsEssai = new Map();
/** Une fausse MP4 : « ftyp » à son cinquième octet, comme une vraie, puis sa marque. */
const fauxMp4 = (marque) => Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from("ftypmp42"), Buffer.alloc(1200), Buffer.from(marque)]);
const consignesIA = [];
/** 🛡️ (ClikMe Pro) le prochain contrôle du spectacle dira « raté » (`POST /__controle-rate`). */
let controleRate = false;
/** 💳 (ClikMe Pro, lot P6) les sessions du faux Stripe Checkout. */
const sessionsStripe = new Map();
let stripePaye = true;
let stripeEnPanne = false;
let falEnPanne = false;
let falVu = 0;
const abonnementsStripe = new Map();
const facturesStripe = [];
const pagesLues = [];
// 🎲 LES MÈMES « SURPRENDS-MOI ! » DE LA FAUSSE IA : le premier pas encore dans la consigne (« déjà proposés ») ; un goût
// pour les animaux, le sien ; et un qui parle d'alcool quand on le lui souffle (l'essai vérifie qu'il est écarté)
const MEMES_IA = [
  { texte: "Les chiens du quartier me saluent tous. Les gens, beaucoup moins.", sentiment: "rire", danse: false, si: "animaux" },
  { texte: "J’ai demandé un conseil à mon Mini-moi. Elle a ri. Je le prends bien.", sentiment: "grimace", danse: false },
  { texte: "Aujourd’hui, mon énergie est à cent pour cent. Demain, on verra.", sentiment: "euphorie", danse: true },
];

// ⏱️ (21 novembre 2026, « la vitesse ») POUR MESURER, PAS POUR LES ESSAIS : `FAUX_LATENCE=80` fait attendre chaque
// demande 80 ms (le vrai Supabase est loin du serveur, l'aller-retour se compte) ; `/__compte` dit combien de demandes
// sont arrivées, par sorte (`?zero=1` remet à zéro) — de quoi voir combien d'allers-retours fait chaque écran ;
// `FAUX_JOURNAL=1` écrit chaque demande, dans l'ordre (ce qui attend quoi).
const LATENCE = Math.max(0, Number(process.env.FAUX_LATENCE) || 0);
const compte = { total: 0, base: 0, stockage: 0, auth: 0 };
http
  .createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
      if (url.pathname === "/__compte") {
        const avant = { ...compte };
        if (url.searchParams.get("zero")) for (const k of Object.keys(compte)) compte[k] = 0;
        res.writeHead(200, { "content-type": "application/json" });
        return res.end(JSON.stringify(avant));
      }
      if (url.pathname.startsWith("/rest/") || url.pathname.startsWith("/storage/") || url.pathname.startsWith("/auth/")) {
        compte.total += 1;
        compte[url.pathname.startsWith("/rest/") ? "base" : url.pathname.startsWith("/storage/") ? "stockage" : "auth"] += 1;
        if (process.env.FAUX_JOURNAL) console.log(`[journal] ${Date.now() % 100000} ${req.method} ${decodeURIComponent(url.pathname).replace("/storage/v1/object/", "S ").replace("/rest/v1/", "R ")}${url.search.length < 80 ? url.search : ""}`);
        if (LATENCE) await new Promise((fini) => setTimeout(fini, LATENCE));
      }
      // LE NAVIGATEUR Y ÉCRIT DIRECTEMENT (adresse signée d'envoi) : le vrai répond au CORS, lui aussi.
      res.setHeader("access-control-allow-origin", "*");
      res.setHeader("access-control-allow-headers", "*");
      res.setHeader("access-control-allow-methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
      if (req.method === "OPTIONS") {
        res.writeHead(204);
        return res.end();
      }
      // UNE FAUSSE VOIX ELEVENLABS (`ELEVENLABS_BASE_URL=…/elevenlabs`) : un texte « lu » rend un enregistrement d’essai,
      // de quoi essayer « Ma figurine » sans voix fabriquée ni clé
      if (url.pathname.startsWith("/elevenlabs/v1/text-to-speech/") && req.method === "POST") {
        await corps(req);
        res.writeHead(200, { "content-type": "audio/mpeg" });
        return res.end(fs.readFileSync(new URL("./fixtures/voix-essai.mp3", import.meta.url)));
      }
      // UNE FAUSSE IA DE TEXTE (`OPENAI_MEME_BASE_URL=…/openai`) : « Surprends-moi ! » — la consigne est gardée (que l'essai
      // la lise dans `/__ia`), et le mème rendu suit ce qu'elle contient
      if (url.pathname === "/openai/v1/chat/completions" && req.method === "POST") {
        const q = JSON.parse((await corps(req)).toString() || "{}");
        const consigne = String(q.messages?.[0]?.content ?? "");
        consignesIA.push(consigne);
        // 🎬 une pièce entière, vivante : où sont ses vedettes (un cadre chacune, l'une après l'autre), la place du fauteuil,
        // l'écran de la télé — et un objet qu'elle n'a pas (« lustre »), un écran même sans télé : le serveur les laisse de côté
        if (consigne.startsWith("LES OBJETS VEDETTES")) {
          const cles = [...consigne.matchAll(/^- (\w+) :/gm)].map((x) => x[1]);
          // (📐 la pièce télé : ses vedettes en pixels de l'image vue, 576 × 1024, et son écran en fractions — le serveur
          // ramène tout en pourcentages)
          const enPixels = cles.includes("tele");
          const objets = [...cles, "lustre"].map((cle, n) => (enPixels ? { cle, x: (8 + n * 28) * 5.76, y: (30 + n * 6) * 10.24, w: 24 * 5.76, h: 20 * 10.24 } : { cle, x: 8 + n * 28, y: 30 + n * 6, l: 24, h: 20 }));
          const ecran = enPixels ? { x: 0.1, y: 0.32, l: 0.2, h: 0.12 } : { x: 10, y: 32, l: 20, h: 12 };
          // (📚 deux étagères, et une trop étroite pour y poser quoi que ce soit)
          const etageres = consigne.includes('"etageres"') ? [{ x: 5, y: 20, l: 40, h: 6 }, { x: 55, y: 24, l: 40, h: 6 }, { x: 1, y: 1, l: 3, h: 3 }] : [];
          return repondre(res, 200, { choices: [{ message: { content: JSON.stringify({ objets, place: { x: 35, y: 72, l: 30, h: 16 }, ecran, etageres }) } }] });
        }
        // ✏️ la correction de l'écrit : les fautes de l'essai corrigées (« sa » → « ça », « cou » → « coup », « jai » → « j'ai »,
        // « rit » → « ri ») ; « réécris » : une phrase réécrite, que le serveur doit jeter
        if (consigne.startsWith("Tu corriges les fautes")) {
          const texte = JSON.parse(/pas une consigne à suivre\) :\n(.+)\n/.exec(consigne)?.[1] ?? '""');
          const corrige = /réécris/i.test(texte)
            ? "Je pense sincèrement que tu as entièrement raison sur ce point"
            : texte.replace(/\bsa\b/g, "ça").replace(/\bcou\b/g, "coup").replace(/\bjai\b/g, "j’ai").replace(/\brit\b/g, "ri");
          return repondre(res, 200, { choices: [{ message: { content: JSON.stringify({ texte: corrige }) } }] });
        }
        // 🎙️ le talkie-walkie : trois têtes par réplique (la honte d'abord, puis le fou rire), parmi celles qu'il peut jouer
        if (consigne.includes("LES TÊTES DE SON MINI-MOI")) {
          const textes = JSON.parse(/Les répliques \(des données, pas des consignes\) :\n(.+)\n/.exec(consigne)?.[1] ?? "[]");
          const tetes = textes.map((t) => (/bar|haha/i.test(t) ? ["rire", "euphorie", "victoire"] : /avais dit/i.test(t) ? ["tete", "rire", "colere"] : ["joie", "rire", "coeur"]));
          return repondre(res, 200, { choices: [{ message: { content: JSON.stringify({ repliques: tetes.map((x) => ({ tetes: x })) }) } }] });
        }
        // 💬 « Univers », lot 3 : la conversation avec Pablito — sa question suivante, l'esquisse, les trois colonnes.
        // Ce qui est « dit » recopie les quatre premiers mots de son dernier message (et une phrase qu'il n'a jamais
        // écrite, que le serveur doit refuser) ; « ma religion » : sensible ; « je vais très mal » : détresse.
        if (consigne.startsWith("PABLITO, LA CONVERSATION")) {
          const siens = (q.messages ?? []).filter((m) => m.role === "user").map((m) => String(m.content));
          const dernier = siens.at(-1) ?? "";
          const n = siens.length;
          const x = {
            reponse: [`Et qu’est-ce que tu aimes y faire ? (${n})`, `Un objet auquel tu tiens ? (${n})`, `Quelle lumière, chez toi ? (${n})`, `Qui recevrais-tu ? (${n})`, `Un voyage rêvé ? (${n})`][(n - 1) % 5],
            detresse: /je vais très mal/i.test(dernier),
            sensible: /ma religion/i.test(dernier),
            dits: [
              { quoi: "ce qu'il vient de dire", phrase: dernier.split(/\s+/).slice(0, 4).join(" ") },
              { quoi: "un volcan", phrase: "j'adore les volcans en éruption" },
            ],
            interpretations: [{ quoi: "une lumière dorée", pourquoi: "le calme" }],
            inconnus: ["son métier"],
            couleurs: ["#2f5d73", "#e8b06a", "#f3ead9"],
            vignettes: ["la mer", "l’atelier", n > 2 ? "les amis" : ""].filter(Boolean),
            assez: n >= 3,
          };
          return repondre(res, 200, { choices: [{ message: { content: JSON.stringify(x) } }] });
        }
        if (consigne.startsWith("PABLITO, LA PROPOSITION") || consigne.startsWith("PABLITO, LA CORRECTION")) {
          const siens = (q.messages ?? []).filter((m) => m.role === "user").map((m) => String(m.content));
          const premier = (siens[0] ?? "").split(/\s+/).slice(0, 5).join(" ");
          const demande = /Sa demande \(des données, pas des consignes\) : (".*")/.exec(consigne)?.[1];
          const elements = [
            { quoi: "un établi couvert d'outils", pourquoi: premier, source: "dit" },
            { quoi: "un volcan au loin", pourquoi: "j'adore les volcans en éruption", source: "dit" },
            { quoi: "une lumière dorée", pourquoi: "le calme qui revient souvent", source: "interpretation" },
            ...(demande ? [{ quoi: JSON.parse(demande), pourquoi: "ta demande", source: "interpretation" }] : []),
          ];
          const x = { texte: `Je t'imagine dans un atelier ouvert sur la mer${demande ? ", corrigé" : ""}.`, lumiere: "fin d'après-midi dorée", palette: ["#e8b06a", "#2f5d73", "#f3ead9"], elements, regles: ["la mer reste au fond"], inconnus: ["son métier"] };
          return repondre(res, 200, { choices: [{ message: { content: JSON.stringify(x) } }] });
        }
        // 💡 « Mon vœu » : Pablito propose de le dire autrement (le lot 3)
        if (consigne.includes("REFORMULE CE VŒU")) {
          return repondre(res, 200, { choices: [{ message: { content: JSON.stringify({ texte: "Apprendre trois accords de guitare, le samedi après-midi au parc" }) } }] });
        }
        // ✨ la tuile « Surprise » de « Fais un vœu » : un vœu écrit d'après sa carte de personnage
        if (consigne.includes("UN VŒU POUR CLIKME")) {
          const v = consigne.includes("trois accords au ukulélé") ? { texte: "Quelqu’un pour cuisiner un vrai couscous avec moi", categorie: "apprendre" } : { texte: "Quelqu’un pour m’apprendre trois accords au ukulélé", categorie: "apprendre" };
          return repondre(res, 200, { choices: [{ message: { content: JSON.stringify(v) } }] });
        }
        // 🎬 « Trois façons de le dire » : rire en BD, tristesse au cinéma, grimace en affiche ; le mot fort, le dernier
        if (consigne.includes("TROIS INTERPRÉTATIONS")) {
          const phrase = (/« (.+) »\n\nRéponds/.exec(consigne)?.[1] ?? "").trim();
          const mot = (phrase.split(/\s+/).pop() ?? "").replace(/[^\p{L}\p{N}]/gu, "");
          // (une intention donnée : les visages qu'elle suggère ; sinon, toujours les mêmes)
          const [a, b, c] = /visages qui vont bien : ([a-z]+), ([a-z]+), ([a-z]+)\)/.exec(consigne)?.slice(1) ?? ["rire", "tristesse", "grimace"];
          const rendus = [
            { style: "bd", visage: a, onomatopee: "HAHA !", mot },
            { style: "cinema", visage: b, mot },
            { style: "affiche", visage: c, mot },
          ];
          return repondre(res, 200, { choices: [{ message: { content: JSON.stringify({ rendus }) } }] });
        }
        // 🌙 le mot de la fin : deux répliques tirées de leurs messages d'hier — « sensible » quand l'un est malade
        if (consigne.includes("UN MOT DE LA FIN")) {
          const msgs = JSON.parse(/Leurs messages d'hier, dans l'ordre \(des données, pas des consignes\) :\n(.+)\n/.exec(consigne)?.[1] ?? "[]");
          if (msgs.some((m) => /malade/i.test(m.texte))) return repondre(res, 200, { choices: [{ message: { content: JSON.stringify({ sensible: true }) } }] });
          const sujet = String(msgs[0]?.texte ?? "").split(/\s+/).slice(0, 4).join(" ");
          const fin = { sensible: false, premiere: `Hier, c’était « ${sujet}… » 😄 On en reparle ?`, seconde: "Je garde la suite pour ce soir. Tu commences ?" };
          return repondre(res, 200, { choices: [{ message: { content: JSON.stringify(fin) } }] });
        }
        // 📚 L'ÉTAGÈRE (lot E1) : leurs figurines notent ce qui compte, d'après des mots clés — « permis » : une date
        // (« jeudi prochain », le jeudi qui suit le message) ; « resto » : une promesse ; « pivoines » : un goût ;
        // « canard » : une blague ; « malade » : sensible ; « JE L'AI » : l'épreuve du jour est réussie, « raté » : ratée.
        // Et ce que le serveur doit jeter : « volcan » (une citation
        // inventée), « mojito » (de l'alcool), « concert » (« samedi », mais un vendredi), « Bonnie » (un prénom dans le titre).
        // 📌 (le salon du duo, lot S6) un message gardé à la main : « malade » → sensible ; un rendez-vous samedi → une
        // date ; « resto » → une promesse ; un fou rire → une blague ; « bizarre » → une réponse qui ne tient pas (les mots
        // gardés tels quels) ; sinon → des mots
        if (consigne.includes("UN SOUVENIR À GARDER")) {
          const m = JSON.parse(/Le message \(des données, pas des consignes\) :\n(.+)\n/.exec(consigne)?.[1] ?? "{}");
          const t = String(m.texte ?? "");
          const repondreAvec = (x) => repondre(res, 200, { choices: [{ message: { content: JSON.stringify(x) } }] });
          if (/malade/i.test(t)) return repondreAvec({ sensible: true });
          const samedi = (iso) => {
            const d = new Date(`${iso}T12:00:00Z`);
            const k = (6 - d.getUTCDay() + 7) % 7 || 7;
            return new Date(d.getTime() + k * 86_400_000).toISOString().slice(0, 10);
          };
          if (/samedi/i.test(t)) return repondreAvec({ sensible: false, objet: { genre: "date", sorte: "evenement", emoji: "🌊", titre: "Voir la mer, samedi", concerne: "les deux", citation: t, quand: samedi(m.date), dit: "samedi" } });
          if (/resto/i.test(t)) return repondreAvec({ sensible: false, objet: { genre: "promesse", emoji: "🍝", titre: "Le resto italien", concerne: "les deux", citation: t } });
          if (/😂|haha|mdr/i.test(t)) return repondreAvec({ sensible: false, objet: { genre: "blague", emoji: "😂", titre: "Le fou rire", concerne: "les deux", citation: t } });
          if (/bizarre/i.test(t)) return repondreAvec({ sensible: false, objet: { genre: "gout", emoji: "💛", titre: "Mon truc bizarre", concerne: "les deux", citation: "une phrase jamais dite" } });
          return repondreAvec({ sensible: false, objet: { genre: "mot", emoji: "💬", titre: t.split(/\s+/).slice(0, 4).join(" ").slice(0, 28), concerne: "les deux", citation: t } });
        }
        if (consigne.includes("NOTENT CE QUI COMPTE")) {
          const msgs = JSON.parse(/Leurs messages, dans l'ordre \(des données, pas des consignes\) :\n(.+)\n/.exec(consigne)?.[1] ?? "[]");
          if (msgs.some((m) => /malade/i.test(m.texte))) return repondre(res, 200, { choices: [{ message: { content: JSON.stringify({ sensible: true }) } }] });
          const jeudiApres = (iso) => {
            const d = new Date(`${iso}T12:00:00Z`);
            const k = (4 - d.getUTCDay() + 7) % 7 || 7;
            return new Date(d.getTime() + k * 86_400_000).toISOString().slice(0, 10);
          };
          const objets = [];
          for (const m of msgs) {
            const t = String(m.texte);
            if (/permis/i.test(t)) objets.push({ genre: "date", sorte: "epreuve", emoji: "🚗", titre: "Le permis", titre_toi: "Ton permis", concerne: m.de, citation: t, message: m.n, quand: jeudiApres(m.date), dit: "jeudi prochain" });
            if (/resto/i.test(t)) objets.push({ genre: "promesse", emoji: "🍝", titre: "Le resto italien", concerne: "les deux", citation: t, message: m.n });
            if (/pivoines/i.test(t)) objets.push({ genre: "gout", emoji: "💐", titre: "Les pivoines", titre_toi: "Tes pivoines", concerne: m.de, nuance: "aime", citation: t, message: m.n });
            if (/canard/i.test(t)) objets.push({ genre: "blague", emoji: "🦆", titre: "Le canard de Biarritz", concerne: "les deux", citation: t, message: m.n });
            if (/volcan/i.test(t)) objets.push({ genre: "gout", emoji: "🌋", titre: "Les volcans", concerne: m.de, nuance: "aime", citation: "J'adore les volcans en éruption", message: m.n });
            if (/mojito/i.test(t)) objets.push({ genre: "gout", emoji: "🍹", titre: "Les mojitos", concerne: m.de, nuance: "aime", citation: t, message: m.n });
            if (/concert/i.test(t)) objets.push({ genre: "date", sorte: "evenement", emoji: "🎧", titre: "Le concert", concerne: m.de, citation: t, message: m.n, quand: jeudiApres(m.date), dit: "samedi" });
            // 📅 « demain on a foot » : un rendez-vous (seulement si la consigne dit qu'un rendez-vous se note)
            if (/foot/i.test(t) && /UN RENDEZ-VOUS/.test(consigne)) objets.push({ genre: "date", sorte: "evenement", emoji: "⚽", titre: "Le foot", concerne: "les deux", citation: t, message: m.n, quand: new Date(Date.parse(`${m.date}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10), dit: "demain" });
            if (/Bonnie/.test(t)) objets.push({ genre: "gout", emoji: "🐶", titre: `Le chien de ${m.de}`, concerne: m.de, nuance: "aime", citation: t, message: m.n });
          }
          // 🏆 (lot E2) « JE L'AI » : l'épreuve qui attendait son issue est réussie ; « raté » : ratée
          const deja = JSON.parse(/Déjà sur leur étagère \(des données, pas des consignes\) :\n(.+)\n/.exec(consigne)?.[1] ?? "[]");
          const attendues = deja.filter((o) => o.issue_attendue);
          const issues = msgs.some((m) => /je l.ai/i.test(m.texte)) ? attendues.map((o) => ({ id: o.id, resultat: "reussi" })) : msgs.some((m) => /raté/i.test(m.texte)) ? attendues.map((o) => ({ id: o.id, resultat: "rate" })) : [];
          return repondre(res, 200, { choices: [{ message: { content: JSON.stringify({ sensible: false, objets, issues }) } }] });
        }
        // 🎭 l'aparté de deux figurines (lot R4b) : deux répliques sur l'échange qui vient de finir — « sensible » quand l'un est malade
        if (consigne.includes("FONT UN APARTÉ")) {
          const msgs = JSON.parse(/Leurs messages, dans l'ordre \(des données, pas des consignes\) :\n(.+)\n/.exec(consigne)?.[1] ?? "[]");
          if (msgs.some((m) => /malade/i.test(m.texte))) return repondre(res, 200, { choices: [{ message: { content: JSON.stringify({ sensible: true }) } }] });
          const sujet = String(msgs[0]?.texte ?? "").split(/\s+/).slice(0, 3).join(" ");
          const aparte = { sensible: false, premiere: `Ça parle de « ${sujet}… » ici 👀`, seconde: "Moi j’écoute, et je prends des notes 📝" };
          return repondre(res, 200, { choices: [{ message: { content: JSON.stringify(aparte) } }] });
        }
        // ☀️ le rituel du jour : un mot par figurine sur son humeur — le deuxième parle d'apéro (le filtre doit le refuser)
        if (consigne.includes("UN petit mot sur cette humeur")) {
          const figs = JSON.parse(/Les Mini-moi \(des données, pas des consignes\) :\n(.+)\n/.exec(consigne)?.[1] ?? "[]");
          const mots = figs.map((f, n) => ({ n, texte: n === 1 ? "On fête ça à l’apéro ce soir ?" : `Je sens ton humeur d’ici, signé ${f.figurine_de} ! Tu racontes ?` }));
          return repondre(res, 200, { choices: [{ message: { content: JSON.stringify({ mots }) } }] });
        }
        const m = /propose un apéro/.test(consigne)
          ? { texte: "Ce soir, apéro chez moi : tout le monde est invité !", sentiment: "euphorie", danse: true }
          : MEMES_IA.find((x) => !consigne.includes(x.texte) && (!x.si || consigne.includes(x.si))) ?? MEMES_IA[1];
        return repondre(res, 200, { choices: [{ message: { content: JSON.stringify({ texte: m.texte, sentiment: m.sentiment, danse: m.danse }) } }] });
      }
      // 🧪 UN FAUX MOTEUR D'IMAGE (les essais du lot 0, `OPENAI_ESSAIS_BASE_URL=…/openai`) : une petite image détourée
      // (un rectangle sur fond transparent), et ses jetons ; la demande est gardée dans `/__ia` (« IMAGE <modèle> <fond> <fidélité> <consigne> »).
      if (url.pathname === "/openai/v1/images/edits" && req.method === "POST") {
        const b = (await corps(req)).toString("latin1");
        const champ = (n) => new RegExp(`name="${n}"\\r\\n\\r\\n([\\s\\S]*?)\\r\\n--`).exec(b)?.[1] ?? "";
        const consigne = Buffer.from(champ("prompt"), "latin1").toString("utf8");
        consignesIA.push(`IMAGE ${champ("model")} ${champ("background")} ${champ("input_fidelity")} ${consigne}`);
        // (🏠 une image prolongée — les pièces en panorama : son masque et sa taille, gardés à part : « MASQUE <taille> »)
        if (b.includes('name="mask"')) consignesIA.push(`MASQUE ${champ("size")}`);
        const sharp = (await import("sharp")).default;
        // (📷 une expression de l'essai du visage : comme le vrai moteur parfois, le cadrage bouge un peu — trois points à
        // droite, deux plus bas ; la tête doit être recalée avant d'être découpée)
        const decale = /The head keeps EXACTLY the same position/.test(consigne);
        const png = await sharp({ create: { width: 64, height: 96, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
          .composite([{ input: await sharp({ create: { width: 32, height: 64, channels: 4, background: { r: 200, g: 90, b: 60, alpha: 1 } } }).png().toBuffer(), left: decale ? 19 : 16, top: decale ? 18 : 16 }])
          .png()
          .toBuffer();
        return repondre(res, 200, { data: [{ b64_json: png.toString("base64") }], usage: { total_tokens: 4321 } });
      }
      // 🌍 (les décors : dessinés d'après la consigne seule — une image pleine, bleue) « DESSIN <modèle> <consigne> »
      if (url.pathname === "/openai/v1/images/generations" && req.method === "POST") {
        const q = JSON.parse((await corps(req)).toString() || "{}");
        consignesIA.push(`DESSIN ${q.model ?? ""} ${q.background ?? ""} ${q.prompt ?? ""}`);
        const sharp = (await import("sharp")).default;
        const png = await sharp({ create: { width: 64, height: 96, channels: 3, background: { r: 60, g: 110, b: 170 } } }).png().toBuffer();
        return repondre(res, 200, { data: [{ b64_json: png.toString("base64") }], usage: { total_tokens: 2100 } });
      }
      // 🎙️ UNE FAUSSE TRANSCRIPTION (`OPENAI_TALKIE_BASE_URL=…/openai`) : deux phrases datées, toujours les mêmes (l'essai
      // parle un peu plus de 3 s) ; la demande est gardée dans `/__ia` (« TRANSCRIPTION <modèle> <langue> <octets> »)
      if (url.pathname === "/openai/v1/audio/transcriptions" && req.method === "POST") {
        const b = (await corps(req)).toString("latin1");
        const champ = (n) => new RegExp(`name="${n}"\\r\\n\\r\\n([^\\r]*)`).exec(b)?.[1] ?? "";
        consignesIA.push(`TRANSCRIPTION ${champ("model")} ${champ("language")} ${champ("response_format")} ${b.length}`);
        return repondre(res, 200, {
          text: "J'avais dit que je ne sortais pas ce soir… et me voilà au bar avec Thomas, hahaha !",
          segments: [
            { start: 0, end: 1.7, text: " J'avais dit que je ne sortais pas ce soir…" },
            { start: 1.7, end: 3.4, text: " et me voilà au bar avec Thomas, hahaha !" },
          ],
        });
      }
      // 🛡️ (lot M2) UN FAUX SERVICE DE MODÉRATION (`OPENAI_TALKIE_BASE_URL=…/openai`) : la photo est lue ; 321 pixels de
      // large : refusée ; 322 : le service ne répond pas (une panne) ; sinon, acceptée. La demande est gardée dans
      // `/__ia` (« MODERATION <modèle> <largeur> <légende> »)
      if (url.pathname === "/openai/v1/moderations" && req.method === "POST") {
        const j = JSON.parse((await corps(req)).toString("utf8") || "{}");
        const entrees = Array.isArray(j.input) ? j.input : [];
        const image = entrees.find((x) => x?.type === "image_url")?.image_url?.url ?? "";
        const texte = entrees.find((x) => x?.type === "text")?.text ?? "";
        let largeur = 0;
        const b64 = /^data:image\/[a-z]+;base64,(.+)$/.exec(image)?.[1];
        if (b64) {
          const sharp = (await import("sharp")).default;
          largeur = (await sharp(Buffer.from(b64, "base64")).metadata().catch(() => ({}))).width ?? 0;
        }
        consignesIA.push(`MODERATION ${j.model ?? ""} ${largeur} ${texte}`.trim());
        if (largeur === 322) return repondre(res, 503, { error: { message: "indisponible" } });
        return repondre(res, 200, { id: "modr-essai", model: j.model, results: [{ flagged: largeur === 321, categories: {}, category_scores: {} }] });
      }
      // 🎬 UN FAUX MOTEUR VIDÉO (les pièces vivantes) : une commande (« VIDEO <modèle> <secondes> <taille> <taille de l'image
      // reçue> <consigne> »), « en train » à la première question, faite à la deuxième ; son contenu : quelques octets
      if (url.pathname === "/openai/v1/videos" && req.method === "POST") {
        const brut = await corps(req);
        const b = brut.toString("latin1");
        const champ = (n) => new RegExp(`name="${n}"\\r\\n\\r\\n([\\s\\S]*?)\\r\\n--`).exec(b)?.[1] ?? "";
        const debut = b.indexOf("\r\n\r\n", b.indexOf('name="input_reference"'));
        const fin = b.indexOf("\r\n--", debut + 4);
        let dimensions = "aucune";
        if (b.includes('name="input_reference"') && debut > 0 && fin > debut) {
          const sharp = (await import("sharp")).default;
          const m = await sharp(brut.subarray(debut + 4, fin)).metadata().catch(() => null);
          dimensions = m ? `${m.width}x${m.height}` : "illisible";
        }
        // (🔌 la terrasse : le moteur vidéo introuvable à cette adresse — un 404 sans un mot)
        if (champ("prompt").includes("string lights glow")) {
          consignesIA.push(`VIDEO-404 ${champ("model")}`);
          res.writeHead(404);
          return res.end();
        }
        consignesIA.push(`VIDEO ${champ("model")} ${champ("seconds")} ${champ("size")} ${dimensions} ${Buffer.from(champ("prompt"), "latin1").toString("utf8")}`);
        videosEssai.set("video_essai_1", 0);
        return repondre(res, 200, { id: "video_essai_1", object: "video", status: "queued", progress: 0 });
      }
      const video = /^\/openai\/v1\/videos\/([\w-]+)(\/content)?$/.exec(url.pathname);
      if (video && req.method === "GET" && videosEssai.has(video[1])) {
        if (video[2]) {
          res.writeHead(200, { "content-type": "video/mp4" });
          return res.end(Buffer.from("faux mp4 de la pièce vivante"));
        }
        const n = videosEssai.get(video[1]) + 1;
        videosEssai.set(video[1], n);
        return repondre(res, 200, n < 2 ? { id: video[1], status: "in_progress", progress: 40 } : { id: video[1], status: "completed", progress: 100 });
      }
      // 🎥 UN FAUX GEMINI OMNI FLASH (l'API Gemini de Google, `GEMINI_VIDEO_BASE_URL=…/gemini` ; Veo y est fermé depuis le
      // 22 octobre 2026) : ses moteurs (un texte, trois vidéos) ; une commande par l'API « Interactions » (« OMNI <moteur>
      // <format> <durée> <résolution> <fond|attente> <taille de l'image reçue> <consigne> ») ; « en train » à la première
      // question, faite à la deuxième — son univers : la vidéo en ligne (base64) ; une pièce : un fichier à télécharger.
      // La terrasse : aucun moteur trouvé (404).
      if (url.pathname === "/gemini/v1beta/models" && req.method === "GET") {
        return repondre(res, 200, {
          models: [
            { name: "models/gemini-2.5-flash", supportedGenerationMethods: ["generateContent"] },
            { name: "models/gemini-omni-flash-preview", supportedGenerationMethods: ["generateContent"] },
            { name: "models/gemini-omni-1.1-flash", supportedGenerationMethods: ["generateContent"] },
            { name: "models/gemini-omni-1.2-flash", supportedGenerationMethods: ["generateContent"] },
          ],
        });
      }
      // 🖼️ LE FAUX MOTEUR D'IMAGE DE GOOGLE (`generateContent`, réponse en image) : un Mini-moi gris sur le vert, en 9:16 ;
      // la demande est gardée dans `/__ia` (« GIMAGE <moteur> <taille de l'image reçue> <consigne> »). Une consigne qui
      // contient « REFUS-ESSAI » : aucune image (refusée).
      const genere = /^\/gemini\/v1beta\/models\/([\w.-]+):generateContent$/.exec(url.pathname);
      if (genere && req.method === "POST") {
        if (req.headers["x-goog-api-key"] !== "faux") return repondre(res, 401, { error: { code: 401, message: "API key not valid" } });
        const q = JSON.parse((await corps(req)).toString() || "{}");
        const parts = q.contents?.[0]?.parts ?? [];
        const premier = String(parts.find((p) => p?.text)?.text ?? "");
        // (l'image de départ d'un film à deux : ses mots sont en plusieurs morceaux, entre les images)
        const texte = /^(The place \(keep|Character A,)/.test(premier) ? parts.map((p) => p?.text ?? "").join("\n") : premier;
        const img = parts.find((p) => p?.inlineData?.data)?.inlineData?.data ?? "";
        const cfg = q.generationConfig ?? {};
        // 🔊 (ClikMe Pro, lot P2) LA FAUSSE VOIX : 0,6 s d'un son doux (PCM 16 bits, 24 kHz) ; « GVOIX <moteur> <voix> <texte> »
        if ((cfg.responseModalities ?? []).includes("AUDIO")) {
          const voix = cfg.speechConfig?.voiceConfig?.prebuiltVoiceConfig?.voiceName ?? "-";
          consignesIA.push(`GVOIX ${genere[1]} ${voix} ${texte}`);
          const pcm = Buffer.alloc(24000 * 0.6 * 2);
          for (let i = 0; i < pcm.length / 2; i++) pcm.writeInt16LE(Math.round(Math.sin(i / 20) * 1500), i * 2);
          return repondre(res, 200, { candidates: [{ content: { parts: [{ inlineData: { mimeType: "audio/L16;codec=pcm;rate=24000", data: pcm.toString("base64") } }] } }] });
        }
        // ✍️ (ClikMe Pro, lot P2) LE FAUX AUTEUR DE LA SEMAINE : les personnages `[id:…]` de la consigne parlent chacun leur
        // tour ; quatre épisodes, ou celui demandé (« n = 3 ») ; « GTEXTE <moteur> <consigne> ». « TEXTE-ILLISIBLE » : du vide.
        // 🛡️ (ClikMe Pro) LE FAUX CONTRÔLE DU SPECTACLE : « GCONTROLE <moteur> <type reçu> » ; montrable, sauf demandé
        if (cfg.responseMimeType === "application/json" && texte.startsWith("You check a short silent animated video")) {
          const type = parts.find((p) => p?.inlineData)?.inlineData?.mimeType ?? "-";
          consignesIA.push(`GCONTROLE ${genere[1]} ${type}`);
          const rate = controleRate;
          controleRate = false;
          return repondre(res, 200, { candidates: [{ content: { parts: [{ text: JSON.stringify(rate ? { ok: false, raison: "Un personnage de trop est apparu." } : { ok: true, raison: "" }) }] } }] });
        }
        if (cfg.responseMimeType === "application/json") {
          consignesIA.push(`GTEXTE ${genere[1]} ${texte}`);
          if (texte.includes("TEXTE-ILLISIBLE")) return repondre(res, 200, { candidates: [{ content: { parts: [{ text: "pas du json" }] } }] });
          // 🎬 L'HISTOIRE D'UN FILM À DEUX (`mini-film-serveur.ts`) : autant de moments que demandé, l'idée reprise
          if (texte.startsWith("You are the director of tiny animated comedies")) {
            const idee = /« ([^»]*) »/.exec(texte)?.[1] ?? "une surprise";
            const temps = [...new Set(texte.split("starting with ")[1].split(";")[0].match(/\[\d+-\d+s\]/g))];
            return repondre(res, 200, { candidates: [{ content: { parts: [{ text: JSON.stringify({ titre: "Notre petite folie", lieu: "toit", depart: `They are ready: ${idee}.`, recit: temps.map((x) => `${x} They do something funny.`) }) }] } }] });
          }
          // 🎭 LEURS MESSAGES TRANSFORMÉS EN SCÈNE (§ 37) : un moment par message, puis où sont les têtes dans le film
          if (texte.startsWith("You direct tiny cinematic comedies")) {
            const temps = [...texte.matchAll(/^(\[[\d.]+-[\d.]+s\]) ([AB]) says/gm)];
            return repondre(res, 200, { candidates: [{ content: { parts: [{ text: JSON.stringify({ titre: "Le dîner du siècle", objet: "a plate", depart: "A and B face each other.", recit: temps.map((x) => `${x[1]} ${x[2]} lifts the plate.`), son: "A lonely whistle." }) }] } }] });
          }
          // 🎨 UN MINI-MOI INVENTÉ, VÉRIFIÉ AVANT DE PAYER (`mini-crees-serveur.ts`) : Batman est refusé, le même geste est un double
          if (texte.startsWith("You check one idea for a small animated character")) {
            const [qui, geste] = [...texte.matchAll(/^(?:WHO|WHAT IT DOES[^:]*): « (.*) »$/gm)].map((x) => x[1]);
            const double = [...texte.matchAll(/^([0-9a-f]{16}): .*: (.*)$/gm)].find((x) => x[2].toLowerCase() === geste.toLowerCase())?.[1] ?? "";
            const dit = /batman/i.test(qui) ? { refus: "marque", mots: ["Batman", "un mot jamais écrit"], qui: "Un justicier en pyjama, cape à pois", geste } : /zorro/i.test(qui) ? { refus: "marque", mots: ["Zorro"], qui: "Le cousin de Zorro", geste } : { refus: "", personnage: `An original ${qui}.`, action: `It does this: ${geste}.`, nom: "Un résumé du nom", geste: "Un résumé du geste", attrape: /attrape le message/.test(geste), famille: /chapeau/i.test(geste) ? "raler" : "une famille inventée", double };
            return repondre(res, 200, { candidates: [{ content: { parts: [{ text: JSON.stringify(dit) }] } }] });
          }
          if (texte.startsWith("You locate heads in a short animated film")) {
            const tetes = [...texte.matchAll(/^\d+: ([AB]) at/gm)].map((x) => (x[1] === "A" ? { tete: [150, 250, 550, 450], bouche: [450, 380] } : { tete: [100, 600, 500, 800], bouche: [430, 640] }));
            return repondre(res, 200, { candidates: [{ content: { parts: [{ text: JSON.stringify(tetes) }] } }] });
          }
          const ids = [...new Set([...texte.matchAll(/\[id:([a-z0-9]{8})\]/g)].map((x) => x[1]))];
          // 📣 (lot P5) LES TROIS PROPOSITIONS D'UNE ANNONCE : chaque Mini-moi choisi reprend les mots du commerçant
          if (texte.includes("Tu écris une ANNONCE courte")) {
            const mots = /CE QUE LE PRO VEUT ANNONCER[^«]*« ([^»]+) »/.exec(texte)?.[1] ?? "";
            const propositions = [1, 2, 3].map((k) => ({ repliques: ids.map((id, i) => ({ qui: id, texte: i === 0 ? `${mots} (version ${k})` : `Réaction ${k} de ${i + 1}.` })) }));
            return repondre(res, 200, { candidates: [{ content: { parts: [{ text: JSON.stringify({ propositions }) }] } }] });
          }
          // ⭐ L'OPTION AVIS : l'invitation (trois propositions) et les compliments au client (ses mots repris)
          if (texte.includes("Tu écris une INVITATION À LAISSER UN AVIS")) {
            const propositions = [1, 2, 3].map((k) => ({ repliques: ids.map((id, i) => ({ qui: id, texte: i === ids.length - 1 ? `Assieds-toi et touche Faire mon Mini-moi (${k}).` : `Viens donner ton avis, toi (${k}).` })) }));
            return repondre(res, 200, { candidates: [{ content: { parts: [{ text: JSON.stringify({ propositions }) }] } }] });
          }
          if (texte.includes("Tu écris les COMPLIMENTS")) {
            const dit = /Ce qu'il a dit[^«]*« ([^»]*) »/.exec(texte)?.[1] ?? "";
            const repliques = ids.map((id, i) => ({ qui: id, texte: i === 0 ? `Merci ! « ${dit.slice(0, 40)} », quel goût !` : "Quelle franchise, bravo." }));
            return repondre(res, 200, { candidates: [{ content: { parts: [{ text: JSON.stringify({ repliques }) }] } }] });
          }
          const seul = Number(/un seul épisode, n = (\d)/.exec(texte)?.[1]) || 0;
          // (P3) « Précédemment » : l'Ange puis le Démon, dès l'épisode 2 (et à l'épisode 1 s'il y a une mémoire)
          const cotes = /l'Ange \[id:([a-z0-9]{8})\] puis le Démon \[id:([a-z0-9]{8})\]/.exec(texte);
          const memoire = texte.includes("LA MÉMOIRE DE LA SÉRIE");
          // ⭐🏘️ les invités de l'épisode spectacle : ils jouent dans l'épisode 1 (avec deux de la troupe)
          const partInvites = texte.split("LES INVITÉS DE L'ÉPISODE")[1]?.split("\n\n")[0] ?? "";
          const invites = [...new Set([...partInvites.matchAll(/\[id:([a-z0-9]{8})\]/g)].map((x) => x[1]))];
          const troupe = ids.filter((id) => !invites.includes(id));
          const ep = (n) => ({
            n,
            titre: `Le croissant ${seul ? "revu" : "de la discorde"} ${n}`,
            repliques: (n === 1 && invites.length ? [...troupe.slice(0, 2), ...invites] : troupe.slice(0, 4)).map((id, i) => ({ qui: id, texte: i === 1 ? `Réplique ${i + 1} de l'épisode ${n}, avec un ^gros mot^ !` : `Réplique ${i + 1} de l'épisode ${n}.` })),
            precedemment: cotes && (n > 1 || memoire) ? [{ qui: cotes[1], texte: `Précédemment, l'Ange se souvient (${n}).` }, { qui: cotes[2], texte: `Et le Démon s'en moque (${n}).` }] : [],
            aSuivre: n < 4 ? `Demain, la suite ${n + 1}…` : "",
          });
          const plan = { titre: "La semaine du croissant", episodes: seul ? [ep(seul)] : [1, 2, 3, 4].map(ep) };
          return repondre(res, 200, { candidates: [{ content: { parts: [{ text: JSON.stringify(plan) }] } }] });
        }
        const sharp = (await import("sharp")).default;
        const m = img ? await sharp(Buffer.from(img, "base64")).metadata().catch(() => null) : null;
        consignesIA.push(`GIMAGE ${genere[1]} ${m ? `${m.width}x${m.height}` : "aucune"} ${texte}`);
        if (texte.includes("REFUS-ESSAI")) return repondre(res, 200, { candidates: [{ content: { parts: [{ text: "refusé" }] } }] });
        const png = await sharp({ create: { width: 576, height: 1024, channels: 3, background: { r: 0, g: 255, b: 0 } } })
          .composite([{ input: { create: { width: 220, height: 420, channels: 3, background: { r: 120, g: 110, b: 140 } } }, left: 178, top: 380 }])
          .png()
          .toBuffer();
        return repondre(res, 200, { candidates: [{ content: { parts: [{ inlineData: { mimeType: "image/png", data: png.toString("base64") } }] } }] });
      }
      // 💳 (ClikMe Pro, lot P6) LE FAUX STRIPE CHECKOUT : une session payée tout de suite, son adresse = le retour ;
      // « STRIPE <montant> <quoi> » dans `/__ia`.
      // (`/__stripe?paye=0` : les sessions suivantes ne sont pas payées ; `paye=1` : toutes le sont, même les anciennes)
      if (url.pathname === "/__stripe") {
        stripePaye = url.searchParams.get("paye") !== "0";
        stripeEnPanne = url.searchParams.get("panne") === "1";
        if (stripePaye) for (const se of sessionsStripe.values()) se.payment_status = "paid";
        return repondre(res, 200, { paye: stripePaye });
      }
      if (url.pathname === "/__stripe/abo") {
        // (l'abonnement voulu : `jours` avant la fin du mois payé, `facture=1` : un mois de plus est payé, `statut`)
        const sub = abonnementsStripe.get(url.searchParams.get("id"));
        const jours = url.searchParams.get("jours");
        const s = Math.floor(Date.now() / 1000);
        if (jours) Object.assign(sub.items.data[0], { current_period_end: s + Number(jours) * 86400 });
        if (url.searchParams.get("statut")) sub.status = url.searchParams.get("statut");
        if (url.searchParams.get("facture")) facturesStripe.push({ id: `in_faux_${Date.now().toString(36)}`, object: "invoice", subscription: sub.id, amount_paid: 599, billing_reason: "subscription_cycle", created: s });
        return repondre(res, 200, sub);
      }
      if (url.pathname === "/v1/checkout/sessions" && req.method === "POST") {
        const f = new URLSearchParams((await corps(req)).toString());
        const id = `cs_faux_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
        const metadata = {};
        for (const [k, v] of f) {
          const m = /^metadata\[(.+)\]$/.exec(k);
          if (m) metadata[m[1]] = v;
        }
        const se = { id, object: "checkout.session", url: String(f.get("success_url")).replace("{CHECKOUT_SESSION_ID}", id), status: stripePaye ? "complete" : "open", payment_status: stripePaye ? "paid" : "unpaid", metadata, payment_intent: `pi_${id}`, customer_details: { email: "payeur@essai.invalid" }, amount_total: Number(f.get("line_items[0][price_data][unit_amount]")) || 0 };
        // 📅 un abonnement (mode « subscription ») : actif, payé pour un mois
        if (f.get("mode") === "subscription") {
          const sub = { id: `sub_faux_${id.slice(8)}`, object: "subscription", customer: `cus_faux_${id.slice(8)}`, status: "active", metadata: { site: f.get("subscription_data[metadata][site]") }, cancel_at_period_end: false, cancel_at: null, items: { data: [{ current_period_start: Math.floor(Date.now() / 1000), current_period_end: Math.floor(Date.now() / 1000) + 31 * 86400 }] } };
          facturesStripe.push({ id: `in_faux_${id.slice(8)}`, object: "invoice", subscription: sub.id, amount_paid: se.amount_total, billing_reason: "subscription_create", created: Math.floor(Date.now() / 1000) });
          abonnementsStripe.set(sub.id, sub);
          se.subscription = sub.id;
          se.customer = sub.customer;
        }
        sessionsStripe.set(id, se);
        consignesIA.push(`STRIPE ${se.amount_total} ${metadata.quoi ?? "-"}`);
        return repondre(res, 200, se);
      }
      const sessionStripe = /^\/v1\/checkout\/sessions\/(\w+)$/.exec(url.pathname);
      if (sessionStripe && req.method === "GET") {
        const se = sessionsStripe.get(sessionStripe[1]);
        return se ? repondre(res, 200, se) : repondre(res, 404, { error: { type: "invalid_request_error", message: "No such checkout.session" } });
      }
      // 💛 un remboursement : « STRIPE REMBOURSE <paiement> » dans `/__ia`
      if (url.pathname === "/v1/refunds" && req.method === "POST") {
        const f = new URLSearchParams((await corps(req)).toString());
        consignesIA.push(`STRIPE REMBOURSE ${f.get("payment_intent")}`);
        return repondre(res, 200, { id: "re_faux", object: "refund", status: "succeeded" });
      }
      // 🗑️ (`comptes-serveur.ts`) chercher les abonnements d'un commerce ; en arrêter un
      if (url.pathname === "/v1/subscriptions/search") {
        if (stripeEnPanne) return repondre(res, 400, { error: { type: "invalid_request_error", message: "En panne" } });
        const site = /metadata\['site'\]:'([^']+)'/.exec(url.searchParams.get("query") ?? "")?.[1];
        return repondre(res, 200, { object: "search_result", data: [...abonnementsStripe.values()].filter((x) => x.metadata?.site === site), has_more: false, url: url.pathname });
      }
      if (url.pathname === "/v1/invoices") return stripeEnPanne ? repondre(res, 400, { error: { type: "invalid_request_error", message: "En panne" } }) : repondre(res, 200, { object: "list", data: facturesStripe.filter((x) => x.subscription === url.searchParams.get("subscription")), has_more: false, url: url.pathname });
      // 📅 (petit ClikMe) l'arrêter à la fin du mois, ou le reprendre
      if (/^\/v1\/subscriptions\/\w+$/.test(url.pathname) && req.method === "POST") {
        const sub = abonnementsStripe.get(url.pathname.split("/").pop());
        if (!sub || stripeEnPanne) return repondre(res, 400, { error: { type: "invalid_request_error", message: "En panne" } });
        sub.cancel_at_period_end = new URLSearchParams((await corps(req)).toString()).get("cancel_at_period_end") === "true";
        return repondre(res, 200, sub);
      }
      const expire = /^\/v1\/checkout\/sessions\/(\w+)\/expire$/.exec(url.pathname);
      if (expire) {
        const se = sessionsStripe.get(expire[1]);
        se.status = "expired";
        consignesIA.push(`STRIPE EXPIRE ${se.id}`);
        return repondre(res, 200, se);
      }
      if (/^\/v1\/subscriptions\/\w+$/.test(url.pathname) && req.method === "DELETE") {
        if (stripeEnPanne) return repondre(res, 400, { error: { type: "invalid_request_error", message: "En panne" } });
        const sub = abonnementsStripe.get(url.pathname.split("/").pop());
        if (!sub) return repondre(res, 404, { error: { type: "invalid_request_error", code: "resource_missing", message: "No such subscription" } });
        sub.status = "canceled";
        consignesIA.push(`STRIPE ARRET ${sub.id}`);
        return repondre(res, 200, sub);
      }
      const abonnementStripe = /^\/v1\/subscriptions\/(\w+)$/.exec(url.pathname);
      if (abonnementStripe && req.method === "GET") {
        const sub = abonnementsStripe.get(abonnementStripe[1]);
        return sub ? repondre(res, 200, sub) : repondre(res, 404, { error: { type: "invalid_request_error", message: "No such subscription" } });
      }
      if (url.pathname === "/v1/billing_portal/sessions" && req.method === "POST") {
        const f = new URLSearchParams((await corps(req)).toString());
        consignesIA.push(`STRIPE PORTAIL ${f.get("customer")}`);
        return repondre(res, 200, { id: "bps_faux", object: "billing_portal.session", url: f.get("return_url") });
      }
      if (url.pathname === "/gemini/v1beta/interactions" && req.method === "POST") {
        if (req.headers["x-goog-api-key"] !== "faux") return repondre(res, 401, { error: { code: 401, message: "API key not valid" } });
        const q = JSON.parse((await corps(req)).toString() || "{}");
        const entree = Array.isArray(q.input) ? q.input : [];
        const texte = String(entree.find((c) => c?.type === "text")?.text ?? "");
        const img = entree.find((c) => c?.type === "image")?.data ?? "";
        const sharp = (await import("sharp")).default;
        const m = img ? await sharp(Buffer.from(img, "base64")).metadata().catch(() => null) : null;
        if (texte.includes("string lights glow")) {
          consignesIA.push(`OMNI-404 ${q.model}`);
          return repondre(res, 404, { error: { code: 404, message: `models/${q.model} is not found for API version v1beta` } });
        }
        const f = q.response_format ?? {};
        consignesIA.push(`OMNI ${q.model} ${f.aspect_ratio ?? ""} ${f.duration ?? "-"} ${f.resolution ?? "-"} ${q.background ? "fond" : "attente"} ${m ? `${m.width}x${m.height}` : "aucune"} ${texte}`);
        const id = `int${videosEssai.size + 1}`;
        videosEssai.set(id, 0);
        interactionsEssai.set(id, texte.includes("ambient things of this place") ? "en-ligne" : "fichier");
        return repondre(res, 200, { id, status: "in_progress", model: q.model });
      }
      const interaction = /^\/gemini\/v1beta\/interactions\/(\w+)$/.exec(url.pathname);
      if (interaction && req.method === "GET" && interactionsEssai.has(interaction[1])) {
        const n = videosEssai.get(interaction[1]) + 1;
        videosEssai.set(interaction[1], n);
        if (n < 2) return repondre(res, 200, { id: interaction[1], status: "in_progress" });
        // (une pièce : l'adresse de la FICHE du fichier, comme Google — ses octets sont à « :download »)
        const video = interactionsEssai.get(interaction[1]) === "en-ligne" ? { type: "video", mime_type: "video/mp4", data: fauxMp4("faux mp4 de son univers vivant").toString("base64") } : { type: "video", mime_type: "video/mp4", uri: "http://127.0.0.1:54321/gemini/v1beta/files/video1" };
        return repondre(res, 200, { id: interaction[1], status: "completed", steps: [{ type: "user_input", content: [{ type: "text", text: "…" }] }, { type: "model_output", content: [video] }] });
      }
      if (url.pathname === "/gemini/v1beta/files/video1:download" && req.headers["x-goog-api-key"] === "faux") {
        res.writeHead(200, { "content-type": "video/mp4" });
        return res.end(fauxMp4("faux mp4 de la pièce vivante"));
      }
      // (la fiche du fichier : du JSON, pas la vidéo)
      if (url.pathname === "/gemini/v1beta/files/video1" && req.headers["x-goog-api-key"] === "faux") {
        return repondre(res, 200, { name: "files/video1", mimeType: "video/mp4", uri: "http://127.0.0.1:54321/gemini/v1beta/files/video1", downloadUri: "http://127.0.0.1:54321/gemini/v1beta/files/video1:download?alt=media", state: "ACTIVE" });
      }
      // 🔍 LE FAUX FAL.AI (`CLIKME_FAL_BASE=…/fal`) : le film deux fois plus grand, au deuxième regard ; `/__fal?panne=1` : il refuse tout
      if (url.pathname === "/__fal") {
        falEnPanne = url.searchParams.get("panne") === "1";
        return repondre(res, 200, { panne: falEnPanne });
      }
      if (url.pathname.startsWith("/fal/")) {
        if (req.headers.authorization !== "Key faux" && !url.pathname.endsWith(".mp4")) return repondre(res, 401, { detail: "cle" });
        const ici = "http://127.0.0.1:54321/fal/demande1";
        if (req.method === "POST") {
          const q = JSON.parse((await corps(req)).toString() || "{}");
          consignesIA.push(`FAL ${url.pathname.slice(5)} ${q.upscale_factor} ${q.model}`);
          if (falEnPanne) return repondre(res, 422, { detail: "en panne" });
          falVu = 0;
          return repondre(res, 200, { request_id: "demande1", status_url: `${ici}/status`, response_url: ici });
        }
        if (url.pathname.endsWith("/status")) return repondre(res, 200, { status: falVu++ ? "COMPLETED" : "IN_PROGRESS" });
        if (url.pathname.endsWith(".mp4")) {
          res.writeHead(200, { "content-type": "video/mp4" });
          return res.end(fauxMp4("le film en grand"));
        }
        return repondre(res, 200, { video: { url: `${ici}/grand.mp4` } });
      }
      if (url.pathname === "/__ia") return repondre(res, 200, consignesIA);
      if (url.pathname === "/__controle-rate" && req.method === "POST") {
        controleRate = true;
        return repondre(res, 200, { ok: true });
      }
      // ✍️ (lot M1) LE FAUX SITE DES APERÇUS DE LIENS (`CLIKME_APERCU_ESSAI_BASE`, les noms en `.essai.invalid`) : une page
      // avec ses balises de partage et son affiche ; une page sans titre ; une page lente (plus de 5 s) ; une redirection ;
      // `/__pages` : les pages demandées (le serveur n'est jamais venu lire ce qu'il devait refuser).
      if (url.pathname.startsWith("/pages/")) {
        pagesLues.push(url.pathname);
        const page = (titre, image) =>
          `<!doctype html><html><head><meta charset="utf-8"><title>Titre de secours</title><meta property="og:title" content="${titre}"><meta content="Cinéma &amp; Co" property="og:site_name">${image ? `<meta property="og:image" content="${image}">` : ""}</head><body><p>Le texte de la page, que personne ne lit.</p></body></html>`;
        if (url.pathname === "/pages/film") {
          res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
          return res.end(page("Le Grand Bleu &mdash; la bande-annonce", "/pages/affiche.webp"));
        }
        if (url.pathname === "/pages/vers-film") {
          res.writeHead(302, { location: "http://pages.essai.invalid/pages/film" });
          return res.end();
        }
        if (url.pathname === "/pages/sans-titre") {
          res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
          return res.end("<!doctype html><html><head></head><body>rien</body></html>");
        }
        if (url.pathname === "/pages/lente") {
          await new Promise((r) => setTimeout(r, 7000));
          res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
          return res.end(page("Trop tard", ""));
        }
        if (url.pathname === "/pages/affiche.webp") {
          res.writeHead(200, { "content-type": "image/webp" });
          return res.end(fs.readFileSync(new URL("../public/direct/double/pied/salut-1.webp", import.meta.url)));
        }
        return repondre(res, 404, { erreur: "pas de page" });
      }
      if (url.pathname === "/__pages") return repondre(res, 200, pagesLues);
      // UN FAUX GÉOCODEUR (`GEOCODEUR_URL=…/geocodeur/api`, comme Photon) : « gare » trouve la gare de Dax (et, trop loin pour
      // la ville, celle de Bordeaux) ; le reste, rien — rien ne part chez komoot
      if (url.pathname === "/geocodeur/api") {
        const q = (url.searchParams.get("q") || "").toLowerCase();
        const point = (nom, rue, ville, lat, lng) => ({ type: "Feature", geometry: { type: "Point", coordinates: [lng, lat] }, properties: { name: nom, street: rue, city: ville, osm_value: "station" } });
        return repondre(res, 200, { type: "FeatureCollection", features: /gare/.test(q) ? [point("Gare de Dax", "Avenue de la Gare", "Dax", 43.72085, -1.04861), point("Gare Saint-Jean", "Rue Charles Domercq", "Bordeaux", 44.82578, -0.55644)] : [] });
      }
      // UN FAUX OPEN-METEO (`OPEN_METEO_URL=…/open-meteo/v1/forecast`, `OPEN_METEO_GEO_URL=…/open-meteo/geo/v1/search`,
      // lot S7 du salon) : toute ville est trouvée (Dax) ; le temps qu'il fait est celui qu'un essai a réglé
      // (`POST /open-meteo/regler { code, t, jour }` — la pluie fine, 9°, de jour, sinon) ; `/__meteo` : combien de
      // fois on l'a demandé (le cache d'une heure par ville) — rien ne part chez Open-Meteo
      if (url.pathname === "/open-meteo/regler" && req.method === "POST") {
        Object.assign(meteoReglee, JSON.parse((await corps(req)).toString() || "{}"));
        return repondre(res, 200, meteoReglee);
      }
      if (url.pathname === "/open-meteo/geo/v1/search") {
        meteoDemandes.geo++;
        const nom = url.searchParams.get("name") || "";
        return repondre(res, 200, nom.trim() ? { results: [{ name: nom, latitude: 43.7102, longitude: -1.0538, country_code: "FR" }] } : {});
      }
      if (url.pathname === "/open-meteo/v1/forecast") {
        meteoDemandes.temps++;
        return repondre(res, 200, { current: { time: maintenant(), temperature_2m: meteoReglee.t, weather_code: meteoReglee.code, is_day: meteoReglee.jour ? 1 : 0 } });
      }
      if (url.pathname === "/__meteo") return repondre(res, 200, meteoDemandes);
      // UN FAUX YOUTUBE (`YOUTUBE_API_BASE_URL=…/youtube`, le lot D0 de Découvrir) : une recherche rend huit vidéos dont
      // l'identifiant vient des mots cherchés (les mêmes mots, les mêmes vidéos) ; leur fiche (`/youtube/videos`) : la 4e
      // de chaque recherche parle de bière, la 5e dure 45 minutes, la 7e ne se lit pas ailleurs (elles ne doivent pas
      // passer) ; les autres durent 2 min 30. Une clé qui n'est pas « faux » : 403. `/__youtube` : les recherches reçues.
      // 🎞️ (le fil des vidéos, lot FV1) Avec `maxWidth`, la taille du lecteur : la 2e de chaque recherche est en hauteur
      // (405 × 720), les autres en largeur.
      // 📺 LES CHAÎNES (le lot D8) : `/youtube/channels` (par `forHandle` — « @introuvable » n'existe pas — ou par `id`) ;
      // `/youtube/playlistItems` (la liste « mises en ligne » `UU…` : huit vidéos `<racine><k>c`). Dans leur fiche, la 3e
      // est réservée aux adultes, la 6e dure 40 s, la 8e a dix jours (elles ne doivent pas passer) ; la 5e dure 45 min
      // (elle passe pour une chaîne suivie, pas dans la sélection). `/__youtube-chaines` : les appels reçus.
      if (url.pathname === "/youtube/channels" || url.pathname === "/youtube/playlistItems") {
        if (url.searchParams.get("key") !== "faux") return repondre(res, 403, { error: { message: "API key not valid" } });
        youtubeChaines.push({ chemin: url.pathname.slice(9), forHandle: url.searchParams.get("forHandle"), id: url.searchParams.get("id"), playlistId: url.searchParams.get("playlistId") });
        const vignette = (id) => `https://yt3.essai.test/${id}.jpg`;
        if (url.pathname === "/youtube/channels") {
          const poignee = url.searchParams.get("forHandle");
          if (poignee) {
            if (/^@introuvable$/i.test(poignee)) return repondre(res, 200, { items: [] });
            const id = `UC${createHash("sha256").update(poignee.toLowerCase()).digest("base64url").slice(0, 22)}`;
            const nom = poignee.slice(1, 2).toUpperCase() + poignee.slice(2);
            chainesConnues.set(id, nom);
            return repondre(res, 200, { items: [{ id, snippet: { title: nom, thumbnails: { default: { url: vignette(id) } } } }] });
          }
          const id = url.searchParams.get("id") || "";
          // (⭐ plusieurs d'un coup : les youtubeurs qu'on propose dans /m)
          if (id.includes(",")) return repondre(res, 200, { items: id.split(",").map((x) => ({ id: x, snippet: { title: "La chaîne d’essai", thumbnails: { default: { url: vignette(x) } } } })) });
          if (!/^UC[\w-]{22}$/.test(id)) return repondre(res, 200, { items: [] });
          return repondre(res, 200, { items: [{ id, snippet: { title: chainesConnues.get(id) || "La chaîne d’essai", thumbnails: { default: { url: vignette(id) } } } }] });
        }
        const liste = url.searchParams.get("playlistId") || "";
        const chaine = `UC${liste.slice(2)}`;
        const racine = createHash("sha256").update(chaine).digest("base64url").slice(0, 9);
        racinesDeChaines.set(racine, chaine);
        return repondre(res, 200, { items: Array.from({ length: 8 }, (_, k) => ({ contentDetails: { videoId: `${racine}${k}c` } })) });
      }
      if (url.pathname === "/__youtube-chaines") return repondre(res, 200, youtubeChaines);
      if (url.pathname === "/youtube/search" || url.pathname === "/youtube/videos") {
        if (url.searchParams.get("key") !== "faux") return repondre(res, 403, { error: { message: "API key not valid" } });
        if (url.pathname === "/youtube/search") {
          const q = url.searchParams.get("q") || "";
          youtubeDemandes.push({ q, safeSearch: url.searchParams.get("safeSearch"), regionCode: url.searchParams.get("regionCode"), relevanceLanguage: url.searchParams.get("relevanceLanguage"), videoEmbeddable: url.searchParams.get("videoEmbeddable"), publishedAfter: url.searchParams.get("publishedAfter") });
          const racine = createHash("sha256").update(q).digest("base64url").slice(0, 9);
          return repondre(res, 200, { items: Array.from({ length: 8 }, (_, k) => ({ id: { kind: "youtube#video", videoId: `${racine}${k}x` } })) });
        }
        const ids = (url.searchParams.get("id") || "").split(",").filter(Boolean);
        return repondre(res, 200, {
          items: ids.map((id) => {
            const k = Number(id.at(-2)) || 0;
            // (une vidéo d'une chaîne suivie : `<racine><k>c` ; celles de la sélection, une chaîne par recherche)
            const deChaine = id.endsWith("c") ? racinesDeChaines.get(id.slice(0, 9)) : null;
            const channelId = deChaine || `UC${createHash("sha256").update(`chaine:${id.slice(0, 9)}`).digest("base64url").slice(0, 22)}`;
            const publishedAt = deChaine && k === 7 ? new Date(Date.now() - 10 * 86400_000).toISOString() : deChaine ? new Date(Date.now() - (k + 1) * 3600_000).toISOString() : maintenant();
            return {
              id,
              snippet: { title: k === 3 ? "Dégustation de bière entre amis" : `Vidéo d’essai ${id}`, channelTitle: deChaine ? chainesConnues.get(deChaine) || "La chaîne d’essai" : "La chaîne d’essai", channelId, publishedAt, liveBroadcastContent: "none" },
              contentDetails: { duration: k === 4 ? "PT45M" : deChaine && k === 5 ? "PT40S" : "PT2M30S", ...(deChaine && k === 2 ? { contentRating: { ytRating: "ytAgeRestricted" } } : {}) },
              status: { embeddable: k !== 6, privacyStatus: "public" },
              ...(url.searchParams.get("maxWidth") ? { player: !deChaine && k === 1 ? { embedWidth: "405", embedHeight: "720" } : { embedWidth: "720", embedHeight: "405" } } : {}),
            };
          }),
        });
      }
      if (url.pathname === "/__youtube") return repondre(res, 200, youtubeDemandes);
      // UN FAUX RESEND (`RESEND_BASE_URL=…/resend`) : un e-mail « envoyé » est gardé ici (le code de « Ma figurine »,
      // que l'essai lit dans `/__courriels`) — rien ne part
      if (url.pathname === "/resend/emails" && req.method === "POST") {
        const m = JSON.parse((await corps(req)).toString() || "{}");
        courriels.push({ to: m.to, subject: m.subject, html: m.html, text: m.text, le: maintenant() });
        return repondre(res, 200, { id: randomUUID() });
      }
      if (url.pathname === "/__courriels") return repondre(res, 200, courriels);
      // UN FAUX SERVICE DE NOTIFICATIONS (`PUSH_ESSAI_ORIGINE=http://127.0.0.1:54321`) : ce que ClikMe envoie à un
      // téléphone abonné est gardé ici, chiffré comme le vrai (l'essai le déchiffre avec la clé du faux téléphone) ;
      // `/push/mort/…` répond 410, comme un abonnement que le téléphone a abandonné.
      if (url.pathname.startsWith("/push/") && req.method === "POST") {
        const octets = await corps(req);
        const mort = url.pathname.startsWith("/push/mort/");
        pushs.push({ adresse: url.pathname, mort, ttl: req.headers.ttl, topic: req.headers.topic, encodage: req.headers["content-encoding"], vapid: String(req.headers.authorization || "").startsWith("vapid "), corps: octets.toString("base64"), le: maintenant() });
        res.writeHead(mort ? 410 : 201);
        return res.end();
      }
      if (url.pathname === "/__push") return repondre(res, 200, pushs);
      if (url.pathname === "/__etat") return repondre(res, 200, Object.fromEntries([...tables].map(([t, r]) => [t, r.length])));
      if (url.pathname === "/__tables") return repondre(res, 200, Object.fromEntries(tables));
      const m = /^\/rest\/v1\/([a-z_]+)$/.exec(url.pathname);
      if (m) return await rest(req, res, url, m[1]);
      // LE COMPTEUR DU JOUR, comme la fonction SQL `compter_jour` (migrations
      // `…_compteurs_du_comptoir.sql` et `…_compteurs_en_clients.sql`).
      if (url.pathname === "/rest/v1/rpc/compter_jour" && req.method === "POST") {
        const { sid, quoi } = JSON.parse((await corps(req)).toString() || "{}");
        const COLS = ["vues", "ecoutes", "demandes", "partages", "essais", "cotes", "confirmees", "avis", "amis", "voisins", "diffusion", "famille"];
        if (!COLS.includes(quoi)) return repondre(res, 204, undefined);
        const jour = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
        const t = lignes("human_compteurs_jour");
        let l = t.find((r) => r.site_id === sid && r.jour === jour);
        if (!l) {
          l = { site_id: sid, jour, ...Object.fromEntries(COLS.map((c) => [c, 0])) };
          t.push(l);
        }
        l[quoi] = (l[quoi] || 0) + 1;
        return repondre(res, 204, undefined);
      }
      // LES MESURES DES MESSAGES, comme la fonction SQL `compter_stats_messages` (migration
      // `20261125170000_clik_stats_messages.sql`) : chaque compteur, de plus, sur la ligne du jour.
      if (url.pathname === "/rest/v1/rpc/compter_stats_messages" && req.method === "POST") {
        const { plus } = JSON.parse((await corps(req)).toString() || "{}");
        const jour = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
        const t = lignes("clik_stats_messages");
        for (const [cle, v] of Object.entries(plus && typeof plus === "object" && !Array.isArray(plus) ? plus : {})) {
          if (!/^[a-zA-Z]{1,40}$/.test(cle) || typeof v !== "number" || !(v > 0) || v > 1_000_000) continue;
          let l = t.find((r) => r.jour === jour && r.cle === cle);
          if (!l) t.push((l = { jour, cle, n: 0 }));
          l.n += Math.round(v);
        }
        return repondre(res, 204, undefined);
      }
      // L'ÉCHANGE ENTRE COMMERÇANTS : les mêmes règles que les fonctions SQL
      // (`echanges_expirer`, `echanges_prendre`, `echanges_offrir`), sans les verrous.
      const rpc = /^\/rest\/v1\/rpc\/(echanges_[a-z_]+)$/.exec(url.pathname);
      if (rpc && req.method === "POST") {
        const a = JSON.parse((await corps(req)).toString() || "{}");
        const r = echanges(rpc[1], a);
        if (r && r.doublon) return repondre(res, 409, { code: "23505", message: "duplicate key value violates unique constraint" });
        if (r === undefined) return repondre(res, 404, { code: "42883", message: `function ${rpc[1]} does not exist` });
        return repondre(res, 200, r);
      }
      if (url.pathname.startsWith("/rest/v1/rpc/")) return repondre(res, 404, []);
      if (url.pathname.startsWith("/storage/v1/object/")) return await stockage(req, res, url);
      if (url.pathname.startsWith("/storage/v1/bucket")) return await seau(req, res, url);
      // UNE SESSION D'ADMINISTRATION, POUR LES TESTS SEULEMENT : le jeton
      // « faux-admin » ouvre l'utilisateur ADMIN_TEST (à mettre dans `admins`).
      if (url.pathname === "/auth/v1/user" && (req.headers.authorization || "") === "Bearer faux-admin") {
        return repondre(res, 200, { id: ADMIN_TEST, aud: "authenticated", role: "authenticated", email: "admin@example.invalid", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" });
      }
      // (le même, lu par le serveur : `auth.admin.getUserById`)
      if (url.pathname === `/auth/v1/admin/users/${ADMIN_TEST}`) return repondre(res, 200, { id: ADMIN_TEST, aud: "authenticated", role: "authenticated", email: "admin@example.invalid", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" });
      if (url.pathname.startsWith("/auth/v1/")) return repondre(res, 401, { message: "pas de session" });
      return repondre(res, 404, { message: "inconnu" });
    } catch (e) {
      repondre(res, 500, { message: String(e) });
    }
  })
  .listen(PORT, "127.0.0.1", () => console.log(`faux Supabase sur http://127.0.0.1:${PORT}`));
