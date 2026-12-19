// « IL Y A UN MOMENT, MAIS AUJOURD'HUI », à l'heure de Paris, pour les essais.
//
// Les essais posent souvent une chose « il y a 10 minutes » et attendent qu'elle compte « aujourd'hui ». Juste après
// minuit à Paris, « il y a 10 minutes » tombe la veille et l'essai saute sans que rien ne soit cassé (vu le 18 déc. 2026
// sur la CI, vers 0 h 30). Ici, le moment est ramené au début de la journée de Paris s'il tombait la veille : il reste
// dans le passé, aujourd'hui, et l'ordre est gardé (plus c'est ancien, plus c'est tôt).

/** L'instant (ms) du dernier minuit à Paris. */
export function minuitParis(maintenant = Date.now()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date(maintenant))
      .map((x) => [x.type, Number(x.value)]),
  );
  return maintenant - ((p.hour * 60 + p.minute) * 60 + p.second) * 1000 - (maintenant % 1000);
}

/** « il y a ms », sans passer la veille (heure de Paris), en ISO. */
export function ilYaAujourdhui(ms, maintenant = Date.now()) {
  const minuit = minuitParis(maintenant);
  if (maintenant - ms >= minuit) return new Date(maintenant - ms).toISOString();
  // la veille : on le pose juste après minuit, en gardant l'ordre (un écart d'un millième de l'original)
  const t = minuit + 1 + Math.max(0, Math.floor((86_400_000 - ms) / 1000));
  return new Date(Math.min(t, maintenant - 1)).toISOString();
}
