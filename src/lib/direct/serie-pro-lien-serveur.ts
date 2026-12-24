/**
 * 🔑 CLIKME PRO — RETROUVER SON LIEN PRIVÉ (24 décembre 2026, accord de Marius).
 *
 * Le lien privé (`pro.clikme.fr/<jeton>`) ouvre tout le compte du pro : il ne part donc QUE vers l'adresse que le pro a
 * lui-même enregistrée (en créant sa série, ou dans Compte, ce qui demande déjà son lien). Rien d'autre ne permet de le
 * recevoir. La réponse est toujours la même, que l'adresse soit connue ou non : on n'apprend pas ici qui a une série.
 * L'e-mail seul (pas de SMS : il coûterait, et rien n'a été décidé).
 *
 * L'adresse vit dans `metadata.serie_pro_email` de sa page (`human_vitrine_sites`), en minuscules ; les envois récents
 * dans `metadata.serie_pro_lien_envois` (trois par heure au plus, par série).
 */
import { Resend } from "resend";
import { MAIL_FROM } from "@/lib/site-internet/ville-mail";
import { HOTE_PRO } from "@/lib/hote-pro";
import { SITE_URL } from "@/lib/site-url";
import { EMAIL_VALIDE, normaliserEmail } from "@/lib/direct/maison-serveur";
import type { createAdminClient } from "@/lib/supabase/admin";

type Supabase = ReturnType<typeof createAdminClient>;

const s = (v: unknown) => String(v ?? "").trim();

/** Trois envois par heure et par série, pas plus. */
export const ENVOIS_PAR_HEURE = 3;

/** L'adresse, propre ; « » si elle n'en est pas une. */
export function emailPro(v: unknown): string {
  const e = normaliserEmail(v);
  return EMAIL_VALIDE.test(e) ? e : "";
}

/** Le lien privé d'un pro : `pro.clikme.fr/<jeton>` (jeton de 12 caractères), sinon `clikme.fr/p/<jeton>`. */
export function lienPrive(token: string): string {
  return /^[A-Za-z0-9_-]{12}$/.test(token) ? `https://${HOTE_PRO}/${token}` : `${SITE_URL}/p/${encodeURIComponent(token)}`;
}

/** Son adresse enregistrée (Compte). */
export async function lireEmailPro(supabase: Supabase, siteId: string): Promise<string> {
  const { data } = await supabase.from("human_vitrine_sites").select("metadata").eq("id", siteId).maybeSingle();
  return emailPro(((data as { metadata?: Record<string, unknown> } | null)?.metadata ?? {}).serie_pro_email);
}

/** Enregistre (ou efface, avec « ») son adresse. */
export async function ecrireEmailPro(supabase: Supabase, siteId: string, email: string): Promise<void> {
  const { data } = await supabase.from("human_vitrine_sites").select("metadata").eq("id", siteId).maybeSingle();
  const metadata = { ...(((data as { metadata?: Record<string, unknown> } | null)?.metadata ?? {}) as Record<string, unknown>) };
  if (email) metadata.serie_pro_email = email;
  else delete metadata.serie_pro_email;
  await supabase.from("human_vitrine_sites").update({ metadata }).eq("id", siteId);
}

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Envoie à cette adresse le lien de chaque série qui l'a enregistrée. Rien ne part si aucune ne l'a fait, ou si trois
 * liens sont déjà partis dans l'heure. Rend le nombre de séries écrites (pour les essais ; la route ne le dit pas).
 */
export async function envoyerLiensPerdus(supabase: Supabase, email: string): Promise<number> {
  const { data } = await supabase.from("human_vitrine_sites").select("id, business_name, pro_token, metadata").eq("channel", "letter").eq("metadata->>serie_pro_email", email).limit(5);
  const heure = Date.now() - 3600 * 1000;
  const series = ((data ?? []) as { id: string; business_name?: string; pro_token?: string; metadata?: Record<string, unknown> }[])
    .filter((x) => s(x.pro_token) && emailPro(x.metadata?.serie_pro_email) === email)
    .map((x) => ({ ...x, envois: (Array.isArray(x.metadata?.serie_pro_lien_envois) ? (x.metadata!.serie_pro_lien_envois as unknown[]) : []).map(s).filter((d) => Date.parse(d) > heure) }))
    .filter((x) => x.envois.length < ENVOIS_PAR_HEURE);
  if (!series.length) return 0;

  const boutons = series
    .map(
      (x) => `<a href="${esc(lienPrive(s(x.pro_token)))}" style="display:block;margin-top:12px;text-align:center;background:linear-gradient(135deg,#8b5cf6,#ff3d8b);color:#fff;text-decoration:none;font-weight:800;font-size:16px;padding:14px;border-radius:14px">
        Ouvrir Ma série · ${esc(s(x.business_name) || "ClikMe Pro")}</a>
        <div style="margin-top:6px;font-size:12px;color:#a79fc4;text-align:center;word-break:break-all">${esc(lienPrive(s(x.pro_token)))}</div>`,
    )
    .join("");
  const html = `<div style="background:#0d0a1a;padding:28px 16px;font-family:'Helvetica Neue',Arial,sans-serif">
  <div style="max-width:480px;margin:0 auto;background:#1a1430;border-radius:20px;padding:24px 20px;color:#f4f0ff">
    <div style="font-size:12px;font-weight:800;letter-spacing:.08em;color:#ffc83d">CLIKME PRO</div>
    <div style="font-size:24px;font-weight:900;margin-top:8px">Votre lien privé</div>
    <p style="font-size:14px;line-height:1.6;color:#d9d2f2;margin:12px 0 0">Il rouvre votre série sur n’importe quel téléphone. Gardez-le pour vous : il donne accès à votre compte.</p>
    ${boutons}
    <p style="font-size:12px;line-height:1.55;color:#a79fc4;margin:18px 0 0">Ce n’était pas vous ? Ignorez cet e-mail : il n’est parti qu’à l’adresse enregistrée dans votre série.</p>
  </div>
</div>`;
  const text = `Votre lien privé ClikMe Pro :\n${series.map((x) => `${s(x.business_name) || "Ma série"} : ${lienPrive(s(x.pro_token))}`).join("\n")}\n\nGardez-le pour vous : il donne accès à votre compte.`;
  const key = s(process.env.RESEND_API_KEY);
  if (!key) {
    // sans service d'e-mail, en développement seulement : le lien s'écrit dans le journal du serveur
    if (process.env.NODE_ENV !== "production") console.log(`[serie-pro] lien perdu pour ${email} :\n${text}`);
    return series.length;
  }
  const { error } = await new Resend(key).emails.send({ from: MAIL_FROM, to: email, subject: "Votre lien privé ClikMe Pro", html, text });
  if (error) return 0;
  const maintenant = new Date().toISOString();
  for (const x of series) {
    const metadata = { ...(x.metadata ?? {}), serie_pro_lien_envois: [...x.envois, maintenant].slice(-ENVOIS_PAR_HEURE) };
    await supabase.from("human_vitrine_sites").update({ metadata }).eq("id", x.id);
  }
  return series.length;
}
