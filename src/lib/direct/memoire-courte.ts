/**
 * ⏳ UNE MÉMOIRE COURTE, PAR SERVEUR (lot S5, 2 décembre 2026). Certaines lectures du Storage reviennent à chaque pouls
 * (toutes les 4 s, pour chacun) alors que leur réponse ne bouge presque jamais : sa maison (adultes ou 15-17 ans), ceux
 * qu'il ne veut plus voir. Chaque lecture prend une connexion à la base (« Too many connections » du 2 décembre) : on
 * garde la réponse quelques secondes sur ce serveur. Ce qui l'écrit l'oublie aussitôt (`oublier`).
 */
const MAX = 5000;
const souvenirs = new Map<string, { fin: number; v: Promise<unknown> }>();

export function souvenu<T>(cle: string, ms: number, lire: () => Promise<T>): Promise<T> {
  const maintenant = Date.now();
  const deja = souvenirs.get(cle);
  if (deja && deja.fin > maintenant) return deja.v as Promise<T>;
  const v = lire();
  souvenirs.set(cle, { fin: maintenant + ms, v });
  // (une lecture qui échoue n'est pas retenue)
  v.catch(() => souvenirs.delete(cle));
  if (souvenirs.size > MAX) souvenirs.delete(souvenirs.keys().next().value as string);
  return v;
}

export function oublier(cle: string): void {
  souvenirs.delete(cle);
}
