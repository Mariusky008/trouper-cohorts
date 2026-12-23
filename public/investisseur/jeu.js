{
/* ===== À RÉGLER ===== */
const CONTACT = { nom: 'Jean-Philippe', wa: '33622129675', tel: '06 22 12 96 75' };
const ABO = 29.9, IA = 5; // abonnement, plafond d'IA par pro et par mois
const EPS = [
  { t: 'Le crash-test', d: '32 secondes', v: 'v/ep1.mp4' },
  { t: 'La contagion', d: '38 secondes', v: 'v/ep2.mp4' },
  { t: 'Le piège du burger', d: '56 secondes', v: 'v/ep3.mp4', selfie: [5.4, 53.7] },
  { t: 'La sitcom de la rue', d: '52 secondes', v: 'v/ep4.mp4' },
];
const VIDEO_JP = 'v/jean-philippe.mp4'; // vide = rien ne s'affiche à l'investisseur
const EN_LIGNE = /(^|\.)clikme\.fr$/.test(location.hostname); // hors de clikme.fr : maquette, aucun suivi, les emplacements vides se voient
/* UN LIEN PAR INVESTISSEUR : page/?i=CODE (ou page#CODE). Sa fiche est invites/CODE/fiche.json :
   { "nom": "Claire", "ep1": true, "ep4": false }
   ep1 : true quand invites/CODE/ep1.mp4 existe (l'Ange dit son nom) ; ep4 : true quand invites/CODE/ep4.mp4
   existe (son vrai Mini-moi fait le clin d'oeil). Sinon, la version commune avec la doublure. */
/* ==================== */
const $ = i => document.getElementById(i);
const attendre = ms => new Promise(r => setTimeout(r, ms));
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CODE = ((new URLSearchParams(location.search).get('i') || location.hash.slice(1)).match(/^[a-z0-9-]{3,40}$/i) || [''])[0].toLowerCase();
let F = {}; // la fiche de l'investisseur
const CLE = 'clikme-investisseur-2' + (CODE && '-' + CODE);
let S = { nom: '', pari: '', max: 0, pas: 0, rep: [], quest: '', fini: [], selfie: '', quand: '', son: true };
try { Object.assign(S, JSON.parse(localStorage.getItem(CLE) || '{}')); } catch {}
const garde = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch {} };
const lien = new URLSearchParams(location.search).get('pour'); if (lien) S.nom = lien.slice(0, 30);
const nom = () => S.nom.trim();
const fr = t => t.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const pl = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;
const vir = () => nom() ? ', ' + nom() : '';

/* sons */
const sons = {};
for (const n of ['ding', 'zip', 'pop', 'whoosh', 'stinger', 'clic', 'boum']) { sons[n] = new Audio('son/' + n + '.mp3'); sons[n].volume = .45; }
const bruit = n => { if (!S.son) return; sons[n].currentTime = 0; sons[n].play().catch(() => {}); };
const majSon = () => $('son').setAttribute('aria-pressed', S.son);
$('son').onclick = () => { S.son = !S.son; majSon(); garde(); bruit('pop'); }; majSon();

/* SUIVI DE LA VISITE : seulement avec un lien personnel ET "suivi": true dans sa fiche (Marius a son accord), seulement sur
   clikme.fr. Le serveur reçoit le code et l'étape, rien d'autre : voir SUIVI.md. */
const suivi = etape => { if (!EN_LIGNE || !CODE || S.suivi !== 'oui') return; fetch('/api/investisseur/visite', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: CODE, etape }) }).catch(() => {}); };

/* parler à Jean-Philippe, à tout moment */
let reprend = false;
const ou = () => S.pas % 2 && S.pas < 9 ? ` (épisode ${(S.pas + 1) / 2})` : '';
$('ftel').textContent = 'L’appeler, ' + CONTACT.tel.replace(/ /g, '\u00a0'); $('ftel').href = 'tel:+' + CONTACT.wa;
$('parler').onclick = () => { reprend = !$('film').paused; $('film').pause(); bruit('pop');
  $('fwa').href = `https://wa.me/${CONTACT.wa}?text=${encodeURIComponent(`Bonjour ${CONTACT.nom}${nom() ? ', c’est ' + nom() : ''}. Je regarde la saison 1 de ClikMe${ou()} et j’aimerais vous parler.`)}`;
  $('feuille').hidden = false; $('fwa').focus({ preventScroll: true }); };
const fermer = () => { if ($('feuille').hidden) return; $('feuille').hidden = true; $('parler').focus({ preventScroll: true }); if (reprend) $('film').play().catch(() => {}); };
$('fferme').onclick = $('feuille').firstElementChild.onclick = fermer; addEventListener('keydown', e => e.key === 'Escape' && fermer());
$('fwa').addEventListener('click', () => { reprend = false; suivi('contact'); }); $('ftel').addEventListener('click', () => { reprend = false; suivi('contact'); });

/* jetons des épisodes : pas 1,3,5,7 = épisodes ; 2,4,6,8 = jeux ; 9 = final */
$('jetons').innerHTML = EPS.map((e, i) => `<li><button aria-label="Épisode ${i + 1}, ${e.t}"><img src="img/ep${i + 1}.jpg" alt=""></button></li>`).join('');
[...$('jetons').children].forEach((li, i) => li.firstChild.onclick = () => aller(i * 2 + 1));
const majJetons = () => [...$('jetons').children].forEach((li, i) => {
  li.classList.toggle('fait', S.fini.includes(i));
  li.classList.toggle('ici', S.pas === i * 2 + 1 || S.pas === i * 2 + 2);
  li.firstChild.disabled = S.max < i * 2 + 1;
});

/* dialogues des deux assis */
let tour = 0, suivante = null;
async function dire(lignes, b = $('bulle')) {
  const moi = ++tour, duo = b.parentNode.querySelector('.duo');
  for (let i = 0; i < lignes.length; i++) {
    const [q, t] = lignes[i], demon = q === 'd';
    b.textContent = fr(t); b.classList.toggle('demon', demon);
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    const [a, d] = duo.children, p = demon ? d : a, o = demon ? a : d;
    a.classList.remove('parle', 'muet'); d.classList.remove('parle', 'muet'); void p.offsetWidth;
    p.classList.add('parle'); o.classList.add('muet');
    bruit(demon ? 'zip' : 'ding');
    if (i < lignes.length - 1) { await Promise.race([attendre(1500 + t.length * 45), new Promise(r => suivante = r)]); if (moi !== tour) return; }
  }
}
$('bulle').onclick = $('bulle2').onclick = () => suivante && suivante();

function etincelles(x = innerWidth / 2, y = innerHeight / 2, n = 26) {
  if (calme) return;
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i'), a = Math.random() * 6.28, r = 90 + Math.random() * 220;
    e.className = 'etin'; e.style.cssText = `left:${x}px;top:${y}px;--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r}px;background:${['#ffc83d', '#fff', '#ff2e93'][i % 3]}`;
    document.body.append(e); setTimeout(() => e.remove(), 1100);
  }
}
async function carton(h, t) {
  const c = $('carton'); c.children[0].textContent = h; c.children[1].textContent = t;
  c.classList.remove('va'); void c.offsetWidth; c.classList.add('va'); bruit('whoosh');
  await attendre(calme ? 0 : 480);
}

/* ===== navigation ===== */
const ecrans = ['accueil', 'jeu', 'lecteur', 'final'];
function montrer(id) { for (const e of ecrans) $(e).hidden = e !== id; $(id).scrollTop = 0; document.body.dataset.ecran = id; }
document.body.dataset.ecran = 'accueil';
let arret = null; // ce que l'écran courant doit éteindre
async function aller(p) {
  tour++; arret && arret(); arret = null; $('film').pause();
  S.pas = p; S.max = Math.max(S.max, p); garde(); suivi(p);
  document.body.dataset.lieu = p === 6 ? 'resto' : 'bureau';
  if (p === 0) montrer('accueil');
  else if (p === 9) { await carton('Saison 2', 'À vous de jouer'); montrer('final'); final(); }
  else if (p % 2) { montrer('lecteur'); episode((p - 1) / 2); }
  else { const j = p / 2 - 1; await carton('Vous pensez sûrement', QUESTIONS[j]); montrer('jeu'); $('jeu').classList.add('dense'); $('passer').hidden = false; JEUX[j](); }
  majJetons();
}
$('passer').onclick = () => aller(S.pas + 1);
const suite = (txt) => `<button class="btn large" id="suite">${txt}</button>`;
const brancher = () => { $('passer').hidden = true; $('suite').onclick = () => aller(S.pas + 1); };

/* ===== accueil et pari ===== */
const saluer = () => { if (nom()) $('bonjour').textContent = `Installez-vous${vir()}, on vous attendait.`; };
saluer();
if (CODE) fetch(`invites/${CODE}/fiche.json`).then(x => x.ok ? x.json() : {}).then(f => {
  F = f || {}; if (F.suivi && !S.suivi) S.suivi = 'oui'; if (F.suivi) suivi('ouverture'); if (F.nom && !nom()) S.nom = String(F.nom).slice(0, 30);
  if (F.ep1) EPS[0].v = `invites/${CODE}/ep1.mp4`;
  if (F.ep4) { EPS[3].v = `invites/${CODE}/ep4.mp4`; $('doubl').textContent = 'Votre Mini-moi est prêt : c’est lui qui fait le clin d’œil dans l’épisode 4.'; if (!S.vu4) { S.fini = S.fini.filter(i => i !== 3); S.vu4 = true; if (S.max >= 7) { $('reprendre').hidden = false; $('reprendre').textContent = 'Voir mon Mini-moi dans l’épisode 4'; $('reprendre').onclick = () => aller(7); } } }
  garde(); saluer(); majJetons();
}).catch(() => {});
if (S.max > 0) { $('reprendre').hidden = false; $('reprendre').onclick = () => aller(S.max); }
$('entrer').onclick = pari;
function majSuivi() {
  $('suivi').hidden = !S.suivi; if (!S.suivi) return; const o = S.suivi === 'oui';
  $('suivi').firstElementChild.textContent = o ? 'Jean-Philippe suit votre visite.' : 'Visite incognito.'; $('suivib').textContent = o ? 'Arrêter et effacer' : 'Le prévenir';
}
$('suivib').onclick = () => { if (S.suivi === 'oui') { suivi('effacer'); S.suivi = 'non'; } else { S.suivi = 'oui'; suivi('ouverture'); suivi(S.pas); } garde(); majSuivi(); };
function pari() {
  montrer('jeu'); $('passer').hidden = true; $('etiq').textContent = 'Vous d’abord';
  $('corps').innerHTML = `<h2>Vous êtes plutôt Ange ou Démon ?</h2><p class="aide">Touchez celui qui vous ressemble, l’épisode 1 démarre.</p>
  <div class="paris"><button class="pa">L’Ange<small>« J’aime les idées neuves. »</small></button><button class="pd">Le Démon<small>« Montrez-moi les chiffres. »</small></button></div>`;
  [...$('corps').querySelectorAll('.paris button')].forEach((b, i) => b.onclick = () => { S.pari = i ? 'd' : 'a'; bruit('pop'); aller(1); });
  dire([['a', 'Moi, je vois ce que ça peut devenir.'], ['d', 'Moi, je demande combien ça rapporte.']]);
}

/* ===== lecteur ===== */
const film = $('film');
let ep = 0;
function episode(i) {
  ep = i; const e = EPS[i]; $('lecteur').classList.remove('joue');
  film.src = e.v; film.poster = `img/ep${i + 1}.jpg`; $('avance').style.width = 0;
  $('numero').textContent = 'Épisode ' + (i + 1); $('titre').textContent = e.t; $('duree').textContent = e.d + ', avec le son';
  $('clap').hidden = false; $('selfie3').hidden = true;
  $('versjeu').textContent = S.max > i * 2 + 1 ? 'Passer' : 'Passer';
  film.play().catch(() => {});
}
film.onplay = () => { $('clap').hidden = true; $('lecteur').classList.add('joue'); };
film.onpause = () => { $('lecteur').classList.remove('joue'); };
film.ontimeupdate = () => {
  if (film.duration) $('avance').style.width = film.currentTime / film.duration * 100 + '%';
  const s = EPS[ep].selfie; $('selfie3').hidden = !(s && film.currentTime > s[0] && film.currentTime < s[1]);
};
film.onended = () => { if (!S.fini.includes(ep)) S.fini.push(ep); garde(); majJetons(); aller(ep * 2 + 2); };
$('clap').onclick = () => film.play().catch(() => {});
$('cadre').onclick = () => film.paused ? film.play().catch(() => {}) : film.pause();
$('versjeu').onclick = () => aller(ep * 2 + 2);

/* selfie : lu et gardé dans l'appareil, jamais envoyé */
document.querySelectorAll('.prise').forEach(p => {
  p.parentNode.addEventListener('click', () => film.pause());
  p.addEventListener('cancel', () => { if (!$('lecteur').hidden) film.play().catch(() => {}); });
  p.onchange = () => {
    const f = p.files[0]; if (!f) return; const im = new Image();
    im.onload = () => { const c = document.createElement('canvas'), k = Math.min(im.width, im.height); c.width = c.height = 320;
      c.getContext('2d').drawImage(im, (im.width - k) / 2, (im.height - k) / 2.6, k, k, 0, 0, 320, 320); URL.revokeObjectURL(im.src);
      S.selfie = c.toDataURL('image/jpeg', .82); garde(); majSelfie(); bruit('ding'); etincelles();
      if (!$('lecteur').hidden) film.play().catch(() => {}); };
    im.src = URL.createObjectURL(f); p.value = '';
  };
});
function majSelfie() {
  if (!S.selfie) return; const b = $('selfie3'); b.classList.add('ok');
  b.querySelector('svg')?.remove(); let i = b.querySelector('img'); if (!i) { i = new Image(); i.alt = ''; b.insertBefore(i, b.lastElementChild); } i.src = S.selfie;
  b.lastElementChild.textContent = 'C’est dans la boîte'; const c = $('casting'); c.style.background = `url(${S.selfie}) 50%/cover`; c.lastElementChild.textContent = 'Refaire';
}
majSelfie();

/* ===== les 4 questions : le Démon pose celle que l'investisseur a en tête, un seul geste, et la réponse se voit ===== */
const QUESTIONS = ['Pourquoi ça attirerait des clients ?', 'Et qui va faire tout ce travail ?', 'C’est rentable, votre affaire ?', 'Et si un gros vous copie ?'];
function poserQ(i, html) { $('etiq').textContent = 'Question ' + (i + 1); $('corps').innerHTML = `<h2>${QUESTIONS[i]}</h2>${html}`; }
/* la réponse : une phrase forte, une explication, le bouton */
function reponse(i, fort, texte, bouton, lignes) {
  if (!S.rep.includes(i)) S.rep.push(i); garde();
  const d = document.createElement('div'); d.className = 'reponse'; d.innerHTML = `<p class="fort">${fr(fort)}</p><p>${fr(texte)}</p>${suite(bouton)}`;
  $('corps').append(d); brancher(); bruit('ding'); if (lignes) dire(lignes);
  $('suite').scrollIntoView({ block: 'nearest', behavior: calme ? 'auto' : 'smooth' });
}
/* 1. Deux publications du même burger : le pouce choisit */
/* Répliques affichées par-dessus la vidéo muette du lundi : [jusqu'à (s), qui, texte] */
const LUNDI = [[4, 'k', 'Mon chef-d’œuvre. Pas touche !'], [7.2, 'e', 'Je vérifie juste s’il est frais…'], [10.9, 'k', 'MON CROISSANT !!!'], [12.8, 'e', 'Croissant cassé, prix cassé ?'], [99, 'k', 'Bon… moitié prix jusqu’à midi !']];
function q1() {
  poserQ(0, `<p class="aide">Même croissant, deux publications. Touchez celle qui arrête votre pouce.</p>
  <div class="posts"><button data-v="a"><span class="ph"><img src="img/cafe.jpg" alt="Un croissant et un café sur une table"></span><span class="lg">Le petit déj, 3,50 €</span></button><button data-v="b"><span class="ph"><video src="v/croissant.mp4" poster="img/croissant.jpg" muted playsinline autoplay></video><q></q></span><span class="lg">Le petit déj, 3,50 €</span></button></div>`);
  dire([['d', 'Un Mini-moi, c’est rigolo. Mais est-ce que ça fait venir des clients ?']]);
  const bs = $('corps').querySelectorAll('.posts button'), v = $('corps').querySelector('video'), q = $('corps').querySelector('q'); let vu = -1;
  const suivre = () => { if (v.currentTime > 14.9) v.currentTime = 0; const i = LUNDI.findIndex(l => v.currentTime < l[0]); if (i === vu) return; vu = i; const l = LUNDI[i]; q.className = l[1]; q.textContent = fr(l[2]); };
  v.muted = true; v.ontimeupdate = suivre; suivre(); v.play().catch(() => {}); arret = () => v.pause();
  bs.forEach(b => b.onclick = () => {
    bs.forEach(o => { o.disabled = true; o.classList.toggle('pris', o === b); o.classList.toggle('laisse', o !== b); }); $('corps').querySelector('.aide').hidden = true; bruit('pop');
    if (b.dataset.v === 'b') { if (v.currentTime < 7 || v.currentTime > 11) v.currentTime = 10.9; suivre();
      reponse(0, 'Même photo. Mais là, il se passe quelque chose.', 'On regarde pour savoir qui a cassé le croissant, et on repart avec l’offre : moitié prix jusqu’à midi. Kilian a fourni la photo. Son Mini-moi a fait le reste.', 'Voir l’épisode 2', [['a', 'Vous venez de répondre à votre propre question.']]); }
    else reponse(0, 'Elle est belle. Demain, vous l’aurez oubliée.', 'À côté, il y a une histoire, un coupable et une offre jusqu’à midi. C’est la même photo : ClikMe y ajoute une raison de rester, puis de venir.', 'Voir l’épisode 2', [['d', 'Vous avez quand même regardé le croissant exploser. Avouez.']]);
  });
}
/* 2. Faire la semaine du commerçant, d'un seul toucher : quatre vrais épisodes, tirés d'une seule photo */
const SEMAINE = [ // jour, titre, répliques posées sur la vidéo muette : [jusqu'à (s), place de la bulle, texte]
  ['Lundi', 'Le burger impossible', [[4, 'k', 'Personne ne finira ce burger. Personne.'], [6.8, 'e', 'Et si quelqu’un y arrive ?'], [99, 'k', 'Il est offert !']]],
  ['Mardi', 'Fabiano relève le défi', [[3, 'm', 'Offert ? J’ai bien entendu ?'], [7.4, 'm', 'Je le finis en dix minutes.'], [99, 'k', 'Bon courage, mon grand.']]],
  ['Mercredi', 'Ange contre Démon', [[3, 'k', 'S’il gagne, offre-lui aussi le dessert.'], [6, 'e', 'S’il perd, il fait la vaisselle.'], [9, 'k', 'Il a déjà presque fini…'], [99, 'e', 'Alors cours acheter du pain !']]],
  ['Jeudi', 'La boulangère s’invite', [[4.4, 'k', 'Il a tout mangé. Il me faut du pain, vite !'], [8.3, 'e', 'D’accord, si je joue lundi !'], [99, 'k', 'Marché conclu.']]]];
function q2() {
  poserQ(1, `<p class="aide">Kilian envoie une photo de son burger. C’est tout son travail de la semaine.</p><div id="zone"><div class="cliche"><img class="k" src="img/kilian.webp" alt="Kilian, patron du restaurant"><span class="tele"><img src="img/burger.jpg" alt="Sa photo : un burger géant"></span></div><button class="btn large" id="photo">Envoyer la photo du lundi</button></div>`);
  dire([['d', 'Un patron n’a pas une heure à perdre. Et vous le savez.']]);
  $('photo').onclick = () => {
    $('corps').querySelector('.aide').hidden = true; bruit('clic');
    $('zone').outerHTML = `<div class="semaine"><div class="ecranv"><video id="vsem" muted playsinline></video><q id="dit"></q><p id="tsem"></p></div><div class="jours">${SEMAINE.map((x, i) => `<button style="background-image:url(img/jour${i + 1}.jpg);animation-delay:${i * .22}s" aria-label="${x[0]} : ${x[1]}"><span>${x[0]}</span></button>`).join('')}</div></div>`;
    const v = $('vsem'), js = [...$('corps').querySelectorAll('.jours button')];
    const jouer = i => { js.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('tsem').innerHTML = `<small>${SEMAINE[i][0]}</small>${fr(SEMAINE[i][1])}`; v.muted = true; v.poster = `img/sem${i + 1}.jpg`; v.src = `v/sem${i + 1}.mp4`; v.play().catch(() => {}); v.onended = () => jouer((i + 1) % 4);
      let vu = -1; v.ontimeupdate = () => { const n = SEMAINE[i][2].findIndex(l => v.currentTime < l[0]); if (n === vu) return; vu = n; const l = SEMAINE[i][2][n]; $('dit').className = l[1]; $('dit').textContent = fr(l[2]); }; v.ontimeupdate(); };
    js.forEach((b, i) => { b.onclick = () => { bruit('pop'); jouer(i); }; setTimeout(() => bruit('pop'), i * 220); });
    jouer(0); arret = () => { v.onended = null; v.pause(); };
    setTimeout(() => { if (S.pas !== 4) return; etincelles(); reponse(1, 'C’est fait. Une photo, quatre épisodes.', 'ClikMe écrit l’histoire, fait jouer l’équipe et reprend l’intrigue la semaine suivante. Kilian relit, puis il publie.', 'Voir l’épisode 3', [['a', 'Touchez un jour pour voir l’épisode.']]); }, calme ? 100 : 1300);
  };
}
/* 3. Un seul curseur : de 1 pro à 10 000. Les 40 premiers % vont jusqu'à 300 (la saison 2), le reste accélère. */
function q3() {
  const S2 = 300, N = 10000, e = n => Math.round(n).toLocaleString('fr-FR').replace(/\s/g, '\u00a0') + '\u00a0€';
  const combien = v => { if (v <= 400) return Math.round(1 + v / 400 * (S2 - 1)); const n = S2 * (N / S2) ** ((v - 400) / 600), pas = n < 1000 ? 10 : 100; return Math.min(N, Math.round(n / pas) * pas); };
  poserQ(2, `<p class="aide" id="pousse">Chaque lumière est un pro abonné. Poussez le curseur jusqu’au bout.</p>
  <canvas id="ville" role="img" aria-label="Une ville puis tout un pays qui s’allume, une fenêtre par pro abonné"></canvas>
  <div class="caisse"><div><b id="mois"></b><span>d’abonnements HT par mois</span></div><div><b id="ia"></b><span>par mois une fois l’IA payée</span></div></div>
  <label class="curseur" for="pros"><span id="npros"></span><input type="range" id="pros" min="0" max="1000" value="0"></label><div class="reperes"><span>Saison 2 : 300</span><span>10${'\u00a0'}000</span></div><p class="petit">29,90 € HT par pro. Avant hébergement, terrain, équipe et création des personnages.</p>`);
  dire([['d', 'Des croissants qui explosent, c’est joli. Mais l’argent ?']]);
  const cv = $('ville'), x = cv.getContext('2d'); let n = 1, fait = false, palier = false, prevu = 0;
  const rang = []; [...Array(S2).keys()].sort((a, b) => (a * 7919 % 307) - (b * 7919 % 307)).forEach((v, i) => rang[v] = i);
  // les villes s'ajoutent en carré autour de la première, en bas à gauche
  const villes = []; for (let k = 0; k < 6; k++) for (let i = 0; i <= k; i++) { villes.push([i, k]); if (i < k) villes.push([k, i]); }
  const TOITS = [22, 6, 30, 14, 2, 26, 10, 34, 4, 18];
  const ville = (X, Y, W, H, allumees, dec) => {
    const l = W / 10, g = Math.min(1, W / 220), m = 3 * g;
    for (let b = 0; b < 10; b++) { const h = H - (12 + TOITS[(b + dec) % 10]) * H / 190, y0 = Y + H - h, w = l - m; x.fillStyle = b % 2 ? '#3a2f52' : '#2d2946'; x.fillRect(X + b * l + m / 2, y0, w, h);
      for (let k = 0; k < 30; k++) { const on = rang[b * 30 + k] < allumees; if (!on && g < .5) continue; x.fillStyle = on ? '#ffc83d' : '#1b1930'; if (g < .5) { x.fillRect(X + b * l + m / 2 + (k % 3) * w / 3, y0 + (k / 3 | 0) * h / 10, w / 3 + .1, h / 10 * .72); continue; } x.fillRect(X + b * l + m + (k % 3) * (w / 3), y0 + 5 * g + (k / 3 | 0) * (h - 8 * g) / 10, w / 3 - m, (h - 8 * g) / 10 - m); } }
  };
  const dessine = () => {
    const d = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; if (!W) return; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
    x.fillStyle = '#1b2140'; x.fillRect(0, 0, W, H);
    const z = n <= S2 ? 1 : 1 + (Math.sqrt(n / S2) - 1) * 5 / (Math.sqrt(N / S2) - 1), w = W / z, h = H / z; // combien de villes tiennent dans l'image, en largeur
    villes.forEach(([c, r], i) => { if (c < z && r < z) ville(c * w, H - (r + 1) * h, w, h, n - i * S2, i * 3); });
    if (z > 1.15) { x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.strokeRect(1.5, H - h, w - 1, h - 1.5); }
  };
  const maj = () => { const t = pl(n, 'pro') + (n > 1 ? ' abonnés' : ' abonné'); $('mois').textContent = e(n * ABO); $('ia').textContent = e(n * (ABO - IA)); $('npros').textContent = n > 999 ? n.toLocaleString('fr-FR').replace(/\s/g, '\u00a0') + '\u00a0pros abonnés' : t; $('pros').setAttribute('aria-valuetext', $('npros').textContent); cancelAnimationFrame(prevu); prevu = requestAnimationFrame(dessine); };
  maj(); const obs = new ResizeObserver(dessine); obs.observe(cv); arret = () => { obs.disconnect(); cancelAnimationFrame(prevu); };
  const montrer3 = () => { if (fait) return; fait = true; $('pousse').hidden = true; etincelles();
    reponse(2, 'À 10 000 pros, près de 3,6 millions d’euros HT d’abonnements par an.', 'La saison 2 en finance 300, à Bordeaux. 10 000, c’est notre cap, pas une promesse. L’IA, elle, est plafonnée à 5 € environ par pro.', 'Voir l’épisode 4', [['d', 'Bon. Là, je me tais et je recompte.']]); };
  $('pros').oninput = ev => { n = combien(+ev.target.value); maj(); if (n >= S2 && !palier) { palier = true; dire([['a', 'Là, c’est la saison 2. Continuez, prenez de la hauteur.']]); } if (n >= N) montrer3(); };
  $('pros').onchange = () => { if (n >= 5000) montrer3(); };
}
/* 4. Plus un Mini-moi joue, plus il prend de la valeur : on le laisse vivre six mois, puis on essaie de le copier.
   L'histoire est imaginée, et l'écran le dit. Jamais « impossible à copier », jamais de valeur en argent. */
const VIE = [[8, 'fabiano', 'Défi du burger chez Kilian'], [41, 'elodie', 'Invité par son amie Élodie'], [97, 'boulangere', 'Invité par la boulangère'], [180, 'kilian', 'Rival officiel de Kilian']];
function q4() {
  poserQ(3, `<p class="aide" id="aide4">Voici Fabiano, un client de Kilian. Son Mini-moi vient de naître.</p>
  <div class="vie"><div class="perso"><img src="img/fabiano.webp" alt="Le Mini-moi de Fabiano"><b>Jour <span id="jour">1</span></b></div><ol>${VIE.map(() => '<li></li>').join('')}</ol></div>
  <div id="clone"></div><button class="btn large" id="vivre">Laisser passer six mois</button><p class="petit">Une histoire imaginée, pour vous montrer le principe.</p>`);
  dire([['d', 'Votre idée marche ? Alors quelqu’un de plus riche va la copier.']]);
  const li = $('corps').querySelectorAll('.vie li'), b = $('vivre'); let h = 0; arret = () => clearInterval(h);
  const copier = () => {
    b.remove(); $('aide4').hidden = true; bruit('zip');
    $('clone').innerHTML = `<div class="vie clone"><div class="perso"><img src="img/fabiano.webp" alt="Son clone, tout gris"><b>Votre clone</b></div><p>${fr('« Bonjour. On se connaît ? »')}<small>Aucun épisode. Aucun ami. Aucun quartier.</small></p></div>`;
    reponse(3, 'Un gros peut copier l’outil. Pas la vie de nos Mini-moi.', 'Leurs épisodes, leurs amis, leur quartier : chaque scène jouée creuse l’écart. La saison 2 sert à prendre cette avance à Bordeaux, avant les autres.', 'Et maintenant ?', [['d', 'Même tête, zéro souvenir. Mon clone est nul en soirée.']]);
  };
  const montre = i => { const [j, img, t] = VIE[i]; li[i].className = 'la'; li[i].innerHTML = `<img class="${img}" src="img/${img}.webp" alt=""><span><small>Jour ${j}</small>${fr(t)}</span>`; bruit('pop'); };
  b.onclick = () => {
    b.disabled = true; bruit('clic'); let j = 1, i = 0;
    const fin = () => { clearInterval(h); $('aide4').textContent = 'Plus un Mini-moi joue, plus il prend de la valeur.'; $('aide4').className = 'aide forte'; b.disabled = false; b.className = 'btn large rouge'; b.textContent = 'Copier Fabiano'; b.onclick = copier; dire([['a', 'Ses amis l’invitent, avec son accord. Chaque rôle s’ajoute à son histoire.']]); };
    if (calme) { VIE.forEach((_, k) => montre(k)); $('jour').textContent = 180; return fin(); }
    h = setInterval(() => { j = Math.min(180, j + 2); $('jour').textContent = j; while (i < VIE.length && j >= VIE[i][0]) montre(i++); if (j >= 180) fin(); }, 38);
  };
}
const JEUX = [q1, q2, q3, q4];

/* ===== final ===== */
$('part').innerHTML = [['Le terrain à Bordeaux, à deux', '32\u00a0000 €', 64], ['IA, hébergement et produit', '8\u00a0000 €', 16], ['Publicité', '6\u00a0000 €', 12], ['Imprévus, comptable, juridique', '4\u00a0000 €', 8]].map(p => `<div><p><span>${p[0]}</span><b>${p[1]}</b></p><i style="width:${p[2] / .64}%"></i></div>`).join('');
/* Les questions de fin : [question, qui répond, réponse, message WhatsApp]. Ne rien écrire ici qui ne soit vérifié. */
const ENCORE = [
  ['Où en êtes-vous aujourd’hui ?', 'a', 'L’application est en ligne sur pro.clikme.fr : inscription, équipe en Mini-moi, quatre épisodes par semaine. L’abonnement ouvrira après les tests avec les premiers pros.', 'J’aimerais savoir où en sont les tests avec les premiers pros.'],
  ['Quelle part pour 50 000 € ?', 'd', 'Le montant est sur la table, la part se discute de vive voix. Même moi, je n’ai pas le droit d’en parler.', 'J’aimerais parler de la part proposée pour 50 000 €.'],
  ['Qui est dans l’équipe ?', 'a', 'Jean-Philippe, dont vous connaissez déjà la tête. Son parcours et ceux qui l’entourent, il vous les présente lui-même.', 'J’aimerais en savoir plus sur vous et votre équipe.'],
  ['Qui sont vos concurrents ?', 'd', 'Canva ou CapCut pour tout faire soi-même, une agence pour déléguer. Avec ClikMe, le pro envoie une photo et son équipe joue dans une série qui continue.', 'J’aimerais parler de vos concurrents.'],
  ['Et si vous n’atteignez pas 300 pros ?', 'a', 'On gagnera un peu moins, mais on aura l’essentiel. Chaque mois, on garde ce qui marche et on corrige le reste. Le vrai but : au mois 7, une recette prête à copier-coller.', 'J’aimerais parler de votre plan à Bordeaux.'],
  ['Je préfère vous appeler', 'a', `Avec plaisir : ${CONTACT.tel.replace(/ /g, '\u00a0')}. Ou proposez un moment, le message est déjà écrit.`, 'Quand puis-je vous appeler ?']];
$('puces').innerHTML = ENCORE.map(q => `<button aria-pressed="false">${fr(q[0])}</button>`).join('');
[...$('puces').children].forEach((b, i) => b.onclick = () => { S.quest = S.quest === i ? '' : i; garde(); bruit('pop'); majMessage(); if (S.quest !== '') $('wa').scrollIntoView({ block: 'nearest', behavior: calme ? 'auto' : 'smooth' }); });
function majMessage() {
  const q = ENCORE[S.quest];
  $('repq').innerHTML = q ? `<p><img src="img/${q[1] === 'a' ? 'ange' : 'demon'}-cube.webp" alt="${q[1] === 'a' ? 'L’Ange' : 'Le Démon'}"><span>${fr(q[2])}</span></p>` : '';
  $('wa').innerHTML = '<span>' + (q ? 'En parler avec' : 'Écrire à') + ' <span style="white-space:nowrap">Jean-Philippe</span>' + (q ? '' : ' sur WhatsApp') + '</span>';
  [...$('puces').children].forEach((b, i) => b.setAttribute('aria-pressed', S.quest === i));
  const m = [`Bonjour ${CONTACT.nom}${nom() ? ', c’est ' + nom() : ''}.`, 'J’ai vu la saison 1 de ClikMe.', q ? q[3] : 'On en parle ?', S.selfie ? 'Je vous joins mon selfie pour mon Mini-moi.' : ''].filter(Boolean).join(' ');
  $('wa').href = `https://wa.me/${CONTACT.wa}?text=${encodeURIComponent(m)}`;
  $('appelT').textContent = fr(`Quelle question vous reste-t-il${vir()} ?`);
}
$('tel').textContent = CONTACT.tel; $('tel').href = 'tel:+' + CONTACT.wa;
$('copier').onclick = async () => { try { await navigator.clipboard.writeText(CONTACT.tel); $('copier').textContent = 'Numéro copié'; } catch { $('copier').textContent = 'Touchez le numéro pour le copier'; } };
$('nom2').oninput = e => { S.nom = e.target.value; garde(); majMessage(); };
$('tel').addEventListener('click', () => suivi('contact'));
$('wa').onclick = () => { suivi('contact'); etincelles(); dire([['a', 'C’est parti. Jean-Philippe va sourire.'], ['d', 'Je prépare votre loge.']], $('bulle2')); };
if (VIDEO_JP) { $('jp').hidden = false; $('jpfilm').innerHTML = `<video src="${VIDEO_JP}#t=0.1" controls playsinline preload="metadata"></video>`; arretJP(); }
else if (!EN_LIGNE) { $('jp').hidden = false; $('jpfilm').innerHTML = '<p>Ta vidéo ira ici<small>Visible seulement dans la maquette</small></p>'; }
function arretJP() { $('jpfilm').firstElementChild.onplay = () => suivi('video'); }
function final() {
  arret = () => $('jpfilm').querySelector('video')?.pause(); majSuivi();
  $('nom2').value = S.nom; const n = S.fini.length;
  $('tampon').textContent = n === 4 ? 'Saison 1 terminée' : n ? `${n} épisode${n > 1 ? 's' : ''} sur 4` : 'En visite';
  $('score').innerHTML = [['Ça attire ?', 'Un personnage, oui'], ['C’est du travail ?', 'Une photo par semaine'], ['C’est rentable ?', '29,90 € HT, dont 5 € d’IA'], ['On peut copier ?', 'L’outil, pas leur histoire']].map((l, i) => `<div class="${S.rep.includes(i) ? 'oui' : ''}"><dt>${fr(l[0])}</dt><dd>${l[1]}</dd></div>`).join('');
  majMessage(); majSelfie(); bruit('stinger'); etincelles();
  dire([['a', S.pari === 'd' ? 'Vous vouliez des chiffres, vous les avez. On en parle ?' : 'Vous aimez les idées neuves. Alors, on tourne la suite ?'], ['d', 'Il vous en reste une ? Posez-la à Jean-Philippe. Moi, je note.']], $('bulle2'));
}
majJetons();
window.claude?.hot?.snapshot?.(() => ({ pas: S.pas }));
window.claude?.hot?.ready?.(d => { if (d?.pas) aller(d.pas); });
$('arrivee').play?.().catch(() => {});
}
