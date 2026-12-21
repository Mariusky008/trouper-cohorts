// 🎬 ClikMe Pro : pro.clikme.fr (voir `src/proxy.ts` et docs/univers/clikme-pro.md § 12.8).
/** 🎬 Le domaine des commerçants de ClikMe Pro. */
export const HOTE_PRO = "pro.clikme.fr";

/** Sur pro.clikme.fr : la racine devient la page d'arrivée des pros (`/commerce`, 21 décembre 2026), un code de 12 caractères le lien privé du pro (`/p/<code>`). */
export function cheminSurHotePro(pathname: string): string | null {
  if (pathname === "/") return "/commerce";
  const m = pathname.match(/^\/([A-Za-z0-9_-]{12})\/?$/);
  if (m && !/^[a-z-]+$/.test(m[1])) return `/p/${m[1]}`;
  return null;
}
