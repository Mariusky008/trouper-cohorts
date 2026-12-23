/** Un appel à la route du petit ClikMe (`/api/mini`) : sa réponse, ou les mots à montrer. */
export async function appelMini<T extends object>(corps: Record<string, unknown>): Promise<(Partial<T> & { erreur?: undefined }) | { erreur: string; statut: number }> {
  try {
    const r = await fetch("/api/mini", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) });
    const j = (await r.json().catch(() => ({}))) as Partial<T> & { error?: string };
    return r.ok ? j : { erreur: j.error || "Ça n’a pas marché. Réessaie.", statut: r.status };
  } catch {
    return { erreur: "Pas de réseau. Réessaie.", statut: 0 };
  }
}
