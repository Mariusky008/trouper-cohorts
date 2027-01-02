"use client";

/**
 * 🔐 CE QUI SE DIT PENDANT UNE CHASSE : chaque téléphone fabrique sa clé en entrant, et tout ce qui suit (les rôles, les positions, les
 * voix) est chiffré pour ceux à qui c'est destiné. Le canal ne transporte que des paquets illisibles, et un téléphone ne
 * reçoit jamais ce que son joueur n'a pas à savoir.
 */
export type Cle = { publique: JsonWebKey; privee: CryptoKey; gardee: JsonWebKey };
export type Paquet = { iv: string; corps: string; cles: Record<string, { iv: string; c: string }> };

const ECDH = { name: "ECDH", namedCurve: "P-256" } as const;
export const enB64 = (o: Uint8Array): string => {
  let s = "";
  for (let i = 0; i < o.length; i += 8192) s += String.fromCharCode(...o.subarray(i, i + 8192));
  return btoa(s);
};
export const deB64 = (s: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const auHasard = (n: number) => crypto.getRandomValues(new Uint8Array(n));

export async function nouvelleCle(gardee?: { publique: JsonWebKey; gardee: JsonWebKey }): Promise<Cle> {
  if (gardee) return { ...gardee, privee: await crypto.subtle.importKey("jwk", gardee.gardee, ECDH, false, ["deriveKey"]) };
  const p = await crypto.subtle.generateKey(ECDH, true, ["deriveKey"]);
  return { publique: await crypto.subtle.exportKey("jwk", p.publicKey), privee: p.privateKey, gardee: await crypto.subtle.exportKey("jwk", p.privateKey) };
}

export class Coffre {
  private communes = new Map<string, Promise<CryptoKey>>();
  constructor(private moi: string, private cle: Cle) {}
  /** La clé que je partage avec lui seul. */
  private commune(lui: JsonWebKey): Promise<CryptoKey> {
    const nom = `${lui.x}.${lui.y}`;
    let c = this.communes.get(nom);
    if (!c) {
      c = crypto.subtle
        .importKey("jwk", { kty: "EC", crv: "P-256", x: lui.x, y: lui.y }, ECDH, false, [])
        .then((k) => crypto.subtle.deriveKey({ name: "ECDH", public: k }, this.cle.privee, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]));
      this.communes.set(nom, c);
    }
    return c;
  }
  async fermer(contenu: unknown, pour: readonly { id: string; cle: JsonWebKey }[]): Promise<Paquet> {
    const brute = auHasard(32);
    const k = await crypto.subtle.importKey("raw", brute, "AES-GCM", false, ["encrypt"]);
    const iv = auHasard(12);
    const corps = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, new TextEncoder().encode(JSON.stringify(contenu)));
    const cles: Paquet["cles"] = {};
    await Promise.all(
      pour.map(async (j) => {
        const v = auHasard(12);
        cles[j.id] = { iv: enB64(v), c: enB64(new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: v }, await this.commune(j.cle), brute))) };
      }),
    );
    return { iv: enB64(iv), corps: enB64(new Uint8Array(corps)), cles };
  }
  /** null : ce paquet n'est pas pour moi. */
  async ouvrir<T>(p: Paquet, de: JsonWebKey): Promise<T | null> {
    const m = p.cles[this.moi];
    if (!m) return null;
    const brute = await crypto.subtle.decrypt({ name: "AES-GCM", iv: deB64(m.iv) }, await this.commune(de), deB64(m.c));
    const k = await crypto.subtle.importKey("raw", brute, "AES-GCM", false, ["decrypt"]);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: deB64(p.iv) }, k, deB64(p.corps)))) as T;
  }
}
