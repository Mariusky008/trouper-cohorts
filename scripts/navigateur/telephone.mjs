// 📱 UN FAUX TÉLÉPHONE pour les essais de notifications (`appli-notif.mjs`, `mini-notif.mjs`) : son abonnement au faux service du faux
// Supabase (`PUSH_ESSAI_ORIGINE`), de quoi lire ce qu'il reçoit, et un navigateur qui se comporte comme le sien.
import crypto from "node:crypto";
import { F } from "./commun.mjs";

const FAUX = F.replace("/rest/v1", "");
export const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
export const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
export const INSTAGRAM = `${IPHONE} Instagram 300.0.0.0 (iPhone14,5; iOS 18_0; fr_FR; fr; scale=3.00; 1170x2532)`;

// ─── un faux téléphone : sa clé, son secret, son adresse au faux service ; et de quoi lire ce qu'il reçoit ───
export function telephone(nom, mort = false) {
  const ecdh = crypto.createECDH("prime256v1");
  ecdh.generateKeys();
  const auth = crypto.randomBytes(16);
  const endpoint = `${FAUX}/push/${mort ? "mort/" : ""}${nom}-${crypto.randomBytes(4).toString("hex")}`;
  return { ecdh, auth, endpoint, abonnement: { endpoint, expirationTime: null, keys: { p256dh: ecdh.getPublicKey().toString("base64url"), auth: auth.toString("base64url") } } };
}
/** Déchiffrer comme le téléphone (RFC 8291, `aes128gcm`). */
export function dechiffrer(t, b64) {
  const buf = Buffer.from(b64, "base64");
  const sel = buf.subarray(0, 16);
  const idlen = buf[20];
  const sa = buf.subarray(21, 21 + idlen);
  const chiffre = buf.subarray(21 + idlen);
  const h = (k, d) => crypto.createHmac("sha256", k).update(d).digest();
  const ikm = h(h(t.auth, t.ecdh.computeSecret(sa)), Buffer.concat([Buffer.from("WebPush: info\0"), t.ecdh.getPublicKey(), sa, Buffer.from([1])]));
  const prk = h(sel, ikm);
  const cle = h(prk, Buffer.concat([Buffer.from("Content-Encoding: aes128gcm\0"), Buffer.from([1])])).subarray(0, 16);
  const nonce = h(prk, Buffer.concat([Buffer.from("Content-Encoding: nonce\0"), Buffer.from([1])])).subarray(0, 12);
  const d = crypto.createDecipheriv("aes-128-gcm", cle, nonce);
  d.setAuthTag(chiffre.subarray(chiffre.length - 16));
  const clair = Buffer.concat([d.update(chiffre.subarray(0, chiffre.length - 16)), d.final()]);
  let fin = clair.length - 1;
  while (fin >= 0 && clair[fin] === 0) fin--;
  return JSON.parse(clair.subarray(0, fin).toString("utf8"));
}
/** `installee` : ouvert depuis l'écran d'accueil ; `faux` : l'abonnement que son navigateur donnera. */
export async function commeUnTelephone(ctx, { installee = false, faux = null }) {
  await ctx.addInitScript(
    ({ installee, faux }) => {
      if (installee) {
        Object.defineProperty(navigator, "standalone", { get: () => true });
        const mm = window.matchMedia.bind(window);
        window.matchMedia = (q) => (q.includes("display-mode: standalone") ? { matches: true, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false } : mm(q));
      }
      // (le navigateur sans moteur de notifications : son abonnement est celui du faux téléphone, gardé d'une page à l'autre ;
      // et le Chromium sans écran répond toujours « denied » à `Notification.permission`, même accordée : le faux téléphone
      // dit « granted », comme un vrai qui a dit oui)
      if (faux && window.PushManager) {
        Object.defineProperty(Notification, "permission", { get: () => "granted" });
        Notification.requestPermission = async () => "granted";
        const abo = () =>
          localStorage.getItem("__faux_abo") === "1"
            ? { endpoint: faux.endpoint, toJSON: () => faux, unsubscribe: async () => (localStorage.removeItem("__faux_abo"), true) }
            : null;
        PushManager.prototype.getSubscription = async () => abo();
        PushManager.prototype.subscribe = async () => (localStorage.setItem("__faux_abo", "1"), abo());
      }
    },
    { installee, faux: faux?.abonnement ?? null },
  );
}
