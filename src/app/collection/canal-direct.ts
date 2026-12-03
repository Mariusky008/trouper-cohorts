"use client";

/**
 * 📡 LE DIRECT SANS RELIRE, CÔTÉ TÉLÉPHONE (phase 0, lot S5 ; le serveur : `lib/direct/canal-serveur.ts`). Le téléphone
 * écoute le canal de sa salle ou de son salon (Supabase Realtime, « broadcast ») : un « ping », et il relit tout de suite.
 * Tant que le canal est branché, il ne relit plus toutes les 4 s, mais toutes les 12 s (au cas où un ping se perde).
 * Pas de canal (les essais, une panne, un réseau qui bloque) : il relit comme avant.
 *
 * Le ping ne porte rien : le téléphone relit par la route habituelle (son cookie, les règles du serveur).
 */
import { useEffect, useRef, useState } from "react";
import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";

/** Relire toutes les 30 s quand le canal est branché (au lieu de toutes les 4 s) — 🚦 3 décembre 2026 : 12 s avant la pause de Vercel. */
export const RELIRE_BRANCHE_MS = 30_000;

let client: Promise<SupabaseClient | null> | null = null;
function leClient(): Promise<SupabaseClient | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !cle || /127\.0\.0\.1|localhost/.test(url)) return Promise.resolve(null);
  client ??= import("@supabase/supabase-js")
    .then(({ createClient }) => createClient(url, cle, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }))
    .catch(() => null);
  return client;
}

/**
 * Écoute `canal` ; `surPing` à chaque ping (pas plus d'une fois par demi-seconde). Rend `true` tant que le canal est
 * branché (le téléphone peut relire moins souvent).
 */
export function useCanalDirect(canal: string | undefined, surPing: () => void): boolean {
  const [branche, setBranche] = useState(false);
  const ping = useRef(surPing);
  useEffect(() => {
    ping.current = surPing;
  }, [surPing]);
  useEffect(() => {
    if (!canal) return;
    let fini = false;
    let ch: RealtimeChannel | null = null;
    let c: SupabaseClient | null = null;
    let dernier = 0;
    let attente: number | undefined;
    void leClient().then((x) => {
      if (fini || !x) return;
      c = x;
      ch = x
        .channel(canal, { config: { broadcast: { self: false } } })
        .on("broadcast", { event: "ping" }, () => {
          const maintenant = Date.now();
          if (maintenant - dernier >= 500) {
            dernier = maintenant;
            ping.current();
          } else if (attente === undefined) {
            attente = window.setTimeout(() => {
              attente = undefined;
              dernier = Date.now();
              ping.current();
            }, 500);
          }
        })
        .subscribe((etat) => {
          if (!fini) setBranche(etat === "SUBSCRIBED");
        });
    });
    return () => {
      fini = true;
      setBranche(false);
      window.clearTimeout(attente);
      if (c && ch) void c.removeChannel(ch);
    };
  }, [canal]);
  return branche;
}
