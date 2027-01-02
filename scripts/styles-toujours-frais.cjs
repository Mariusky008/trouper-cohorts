// 🎨 LA FEUILLE DE STYLE SE REFAIT À CHAQUE CONSTRUCTION.
//
// Le 2 janvier 2027, `/essai-chasse` est partie en ligne sans ses couleurs : texte blanc sur beige. Tailwind écrit `globals.css` en lisant
// tout le code, mais le cache de webpack, gardé d'un déploiement à l'autre, ne voyait pas changer `globals.css` et resservait l'ancienne
// feuille : les classes d'une page nouvelle manquaient. Ce chargeur passe avant les autres et interdit de garder ce module-là.
// Le reste du cache ne bouge pas. La garde : `scripts/verifier-classes-en-ligne.mjs`.
module.exports = function (source) {
  this.cacheable(false);
  return source;
};
