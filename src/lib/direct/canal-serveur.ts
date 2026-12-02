/**
 * 📡 LE DIRECT SANS RELIRE (phase 0, lot S5 — `docs/univers/suite.md`, 4.1 ; 2 décembre 2026). Chaque téléphone relisait
 * sa salle (le fil) ou son salon toutes les 4 s, qu'il s'y passe quelque chose ou non. Maintenant, dès que quelque chose
 * change dans un lieu (quelqu'un entre ou sort, un message, un jeu, la platine…), le serveur envoie un simple « ping » sur
 * le canal de ce lieu (Supabase Realtime, « broadcast ») : les téléphones qui y sont relisent tout de suite, et sinon
 * seulement toutes les 12 s.
 *
 * - Le ping ne porte rien (ni prénom, ni message) : le téléphone relit par la route habituelle, avec son cookie — les
 *   règles (15-17 ans, ceux qu'il ne veut plus voir) restent celles du serveur.
 * - Le nom du canal est une empreinte du lieu, signée par le serveur (`canalDe`) : impossible à deviner ; seuls ceux qui
 *   sont dans le lieu le reçoivent.
 * - Pas de Realtime (les essais, une panne) : le téléphone garde sa relecture toutes les 4 s.
 */
import { createHmac } from "node:crypto";
import { after } from "next/server";

const s = (x: unknown) => (typeof x === "string" ? x : "");

/** Le canal d'un lieu (`decouvrir/salons/<maison>/<salon>`, `decouvrir/fil-salles/<maison>/<vidéo>`). */
export function canalDe(lieu: string): string {
  const cle = s(process.env.SUPABASE_SERVICE_ROLE_KEY) || "clikme";
  return `clikme-${createHmac("sha256", cle).update(`canal:${lieu}`).digest("hex").slice(0, 32)}`;
}

/** Le lieu d'un chemin du seau, s'il est dans une salle ou un salon (les quatre premiers segments). */
export function lieuDuChemin(chemin: string): string | null {
  const p = chemin.split("/");
  if (p.length < 5 || p[0] !== "decouvrir" || (p[1] !== "salons" && p[1] !== "fil-salles")) return null;
  return p.slice(0, 4).join("/");
}

// (plusieurs écritures d'un même geste : un seul ping, un tiers de seconde après)
const enAttente = new Map<string, ReturnType<typeof setTimeout>>();
const ATTENTE_MS = 300;

async function envoyer(lieu: string): Promise<void> {
  const url = s(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const cle = s(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!url || !cle || /127\.0\.0\.1|localhost/.test(url)) return;
  await fetch(`${url}/realtime/v1/api/broadcast`, {
    method: "POST",
    headers: { apikey: cle, authorization: `Bearer ${cle}`, "content-type": "application/json" },
    body: JSON.stringify({ messages: [{ topic: canalDe(lieu), event: "ping", payload: {}, private: false }] }),
    signal: AbortSignal.timeout(3000),
  }).catch(() => undefined);
}

/** Quelque chose a changé dans ce lieu : ceux qui y sont relisent. */
export function pinger(lieu: string | null): void {
  if (!lieu || enAttente.has(lieu)) return;
  const fini = new Promise<void>((ok) => {
    enAttente.set(
      lieu,
      setTimeout(() => {
        enAttente.delete(lieu);
        void envoyer(lieu).finally(ok);
      }, ATTENTE_MS),
    );
  });
  // (la réponse partie, le serveur attend encore le ping)
  try {
    after(() => fini);
  } catch {
    /* (hors d'une demande : il part quand même) */
  }
}
