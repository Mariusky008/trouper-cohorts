"use client";

/**
 * 🔔 ÊTRE PRÉVENU SUR CE TÉLÉPHONE (`docs/univers/album.md` § 19) — le côté téléphone ; le serveur : `mini-notif-serveur.ts`.
 * `qui` : le jeton de son petit ClikMe, ou celui de la lettre à laquelle il a répondu sans compte.
 */
import { useEffect, useRef, useSyncExternalStore } from "react";
import { PAS_DE_DEMANDE, demanderPermission, enMoinsDe, enOctets, estInstallee, plateforme } from "@/lib/direct/appli-collection";
import { appelMini } from "./appel";
import { garderIci, lireIci } from "./ecrans";

const PORTEE = "/m/";
const cle = (qui: string) => `clikme-mini-notif-${qui}`;
const PLUS_TARD = "clikme-previens-plus-tard";
const JOUR = 86_400_000;
const clePublique = () => process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

/** `a-installer` : un iPhone, pas encore sur l'écran d'accueil (Apple l'exige) ; `jamais` : ni ici, ni autrement que par e-mail. */
export type EtatNotif = "jamais" | "a-installer" | "refusee" | "a-demander" | "allumee" | "coupee";
export function etatNotif(qui: string): EtatNotif {
  const p = plateforme();
  if (p === "dans-une-appli" || !clePublique()) return "jamais";
  if (p === "iphone" && !estInstallee()) return "a-installer";
  if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) return "jamais";
  if (Notification.permission === "denied") return "refusee";
  const v = lireIci(cle(qui));
  if (v === "coupee") return "coupee";
  return v && Notification.permission === "granted" ? "allumee" : "a-demander";
}

const ecoute = new Set<() => void>();
const change = () => ecoute.forEach((f) => f());
const ecouter = (f: () => void) => {
  ecoute.add(f);
  return () => void ecoute.delete(f);
};
export const useNotif = (qui: string): EtatNotif => useSyncExternalStore(ecouter, () => etatNotif(qui), () => "jamais");
/** « Plus tard » : on ne le lui propose plus avant une semaine. */
const reporte = () => Date.now() - (Date.parse(lireIci(PLUS_TARD)) || 0) < 7 * JOUR;
export const direPlusTard = () => {
  garderIci(PLUS_TARD, new Date().toISOString());
  change();
};
/** Faut-il lui proposer d'être prévenu ? (rien d'autre que l'e-mail ici, et il l'a déjà donné : non) */
export const aProposer = (qui: string, email: boolean): boolean => {
  const e = etatNotif(qui);
  return !reporte() && (e === "a-demander" || e === "a-installer" || (!email && (e === "jamais" || e === "refusee")));
};
export const useAProposer = (qui: string, email: boolean): boolean => useSyncExternalStore(ecouter, () => aProposer(qui, email), () => false);

/** L'adresse de ce téléphone. (`serviceWorker.ready` ne suffit pas : la page d'une autre portée l'attendrait pour toujours) */
async function abonnement(): Promise<PushSubscription> {
  const reg = await navigator.serviceWorker.register("/mini-sw.js", { scope: PORTEE });
  const arrive = reg.installing ?? reg.waiting;
  if (!reg.active && arrive) await new Promise<void>((ok) => arrive.addEventListener("statechange", () => arrive.state === "activated" && ok()));
  return (await reg.pushManager.getSubscription()) ?? reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: enOctets(clePublique()) });
}
/** Qui demande : son petit ClikMe, ou l'ami avec la clé de sa lettre. */
export type Demandeur = { jeton: string } | { lettre: string; cle: string };
const idDe = (d: Demandeur) => ("jeton" in d ? d.jeton : d.lettre);

/** « Préviens-moi » : la demande du téléphone, puis le serveur garde son adresse. Rend les mots à montrer si ça n'a pas marché. */
export async function allumer(d: Demandeur): Promise<string> {
  try {
    const p = await demanderPermission();
    if (p !== "granted") {
      change();
      return p === "denied" ? BLOQUEE : PAS_DE_DEMANDE();
    }
    const ab = await enMoinsDe(abonnement(), 20_000);
    const r = await appelMini({ action: "notif", ...d, abonnement: ab.toJSON() });
    if (r.erreur !== undefined) return r.erreur;
    garderIci(cle(idDe(d)), new Date().toISOString());
    change();
    return "";
  } catch {
    return "Ton téléphone n’a pas voulu. Réessaie dans un instant.";
  }
}
export const BLOQUEE = "Les notifications sont bloquées. Autorise ClikMe dans les réglages de ton téléphone.";
/** Il coupe, pour ce petit ClikMe (l'adresse du téléphone peut servir ailleurs : elle reste). */
export async function couper(jeton: string): Promise<void> {
  const ab = await navigator.serviceWorker
    .getRegistration(PORTEE)
    .then((r) => r?.pushManager.getSubscription())
    .catch(() => null);
  const r = await appelMini({ action: "notif-couper", jeton, endpoint: ab?.endpoint ?? "" });
  if (r.erreur !== undefined) return;
  garderIci(cle(jeton), "coupee");
  change();
}
/** Une fois par jour : le serveur a-t-il toujours la bonne adresse ? (un téléphone peut en changer sans rien dire) */
export async function rafraichir(jeton: string): Promise<void> {
  if (etatNotif(jeton) !== "allumee" || Date.now() - (Date.parse(lireIci(cle(jeton))) || 0) < JOUR) return;
  const ab = await abonnement().catch(() => null);
  if (!ab) return;
  const r = await appelMini({ action: "notif", jeton, abonnement: ab.toJSON(), muet: true });
  if (r.erreur === undefined) garderIci(cle(jeton), new Date().toISOString());
}

/** Une notification vient d'arriver, l'appli ouverte (`nouveau`) ; ou il vient de la toucher (`ouvrir`, avec la conversation). */
export function useArrivee(faire: (x: { mini: "nouveau" } | { mini: "ouvrir"; ou: string }) => void) {
  const f = useRef(faire);
  useEffect(() => {
    f.current = faire;
  });
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const la = (e: MessageEvent) => (e.data?.mini === "nouveau" || e.data?.mini === "ouvrir") && f.current(e.data);
    navigator.serviceWorker.addEventListener("message", la);
    return () => navigator.serviceWorker.removeEventListener("message", la);
  }, []);
}
