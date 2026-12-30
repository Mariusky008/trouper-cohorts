/** Ce qui est en ligne (Vercel le donne à chaque mise en ligne). Côté serveur seulement. */
export const VERSION_EN_LIGNE = process.env.VERCEL_GIT_COMMIT_SHA || "ici";
