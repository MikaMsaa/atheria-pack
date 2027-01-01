// Atheria - soirée live « Le rallye de la RN1 » (dimanche 27/12, 21 h Paris, date indicative ; doc « Soirées live d'Atheria »
// et cahier des charges du 11/12 : Mika veut une course complète, avec bonus, pièges, équipages et voitures prêtées).
//
// De la porte du district de Longoni au carrefour de Coconi par la RN1 : station Total, péage de Bacar, camp de la RN1. 9,3 km.
// Déroulé (/live rallye start) :
//  1. annonce radio 30 min avant. À l'heure, le paddock ouvre à la porte du district : des voitures prêtées attendent sur la
//     grille, une étiquette au-dessus de chacune. On choisit en montant dedans : au volant on est pilote, sur un autre
//     siège on est équipier. /rallye conduit au paddock depuis n'importe où (et on retrouve sa place à la fin) ;
//  2. après 4 minutes (ou 20 s une fois tout le monde assis), la grille (les moins rapides devant), 3, 2, 1, départ ;
//  3. la course : quatre portes à passer dans l'ordre, bonus et pièges (atheria_rallye_bonus.js) ;
//  4. arrivée au carrefour de Coconi. La course s'arrête quand tous sont arrivés, ou 3 minutes après le premier ;
//  5. podium, puis chacun est ramené là où il était, les voitures sont retirées et la route est remise en état.
//
// Ce que le script garantit, quoi que fassent les joueurs :
//  - joueurs invulnérables du paddock à la fin (atheriaCineProteger), voitures indestructibles, plein permanent ;
//  - on ne quitte pas sa voiture en course (remis à bord dans la seconde ; /rallye abandon pour arrêter) ;
//  - hors du parcours 5 s, mauvais sens 10 s, coincé contre un obstacle 6 s : la voiture est remise sur la route ;
//  - pilote déconnecté : la voiture freine, un équipier prend le volant après 10 s ; équipage absent 2 min ou voiture
//    à l'arrêt 1 min : l'équipage est retiré de la course ;
//  - /reload en pleine course : la course reprend où elle en était ; redémarrage du serveur : elle est annulée
//    proprement (voitures retirées, route refermée, joueurs ramenés à leur connexion).
//
// Le tracé (atheria_rallye_trace.js) est calculé hors jeu sur la carte gelée. Deux barrages coupent la RN1 : le poste de
// contrôle au nord de Majicavo et la chicane du péage de Bacar. Le script les ouvre au début et les remet à l'identique
// à la fin (décision de Mika du 11/12 : aucune modification durable de la carte).
var RALLYE = {
  paddockSec: 240,        // temps pour choisir sa voiture
  pretSec: 20,            // une fois tous les joueurs connectés assis, le départ est avancé
  // La musique du rallye (Mika 23/12 : « l'action commence à 0:10 donc à partir du moment où les joueurs accélèreront
  // elle débutera là, le début de la musique sera inclus dans la cinématique avant le départ »). Temps en millisecondes
  // après l'envoi de l'introduction aux joueurs (moment « rallye_intro » de client_scripts/atheria_sons.js) : les 5 feux
  // rouges s'allument tous les 2 temps du morceau (631,6 ms par temps, le premier à 112 ms : temps 6, 8, 10, 12 et 14),
  // le vert tombe sur le 16e temps, là où l'action commence (10 218 ms). Chaque valeur = le temps du morceau + 30 ms (le
  // son met 20 à 40 ms à démarrer chez le joueur) - 25 ms (le serveur agit au premier tick qui suit, soit 0 à 50 ms plus
  // tard). Mesuré sur le banc le 23/12 : feux et vert à moins de 45 ms de leur temps.
  introSansFilmMs: 1500,  // sans le film de la grille, l'introduction part 1,5 s après la mise en grille
  feuxMs: [3905, 5170, 6435, 7695, 8960], vertMs: 10225,
  apresPremierSec: 300,   // grand tour de 19 km : la course s'arrête 5 min après le premier arrivé
  courseMaxSec: 1800,
  podiumSec: 25,
  avantPodiumSec: 7,      // le dernier arrivé garde son arrivée (fusées, klaxon, descente de voiture à 6 s) avant le film du podium
  rayonPaddock: 70,
  voituresMax: 12,
  equipageMax: 4,
  grilleIdx: 40, grillePas: 13, grilleEcart: 2.0,   // grille : deux files, 6 rangs entre les points 10 et 70, le portique 12 points plus loin
  // Rangs de la grille, du premier au dernier (points du tracé). Un rang tous les 12 points tombait sur les marches de la
  // route : au 3e et au 4e rang la voiture de droite avait les roues arrière dans le vide et restait 6 s sur place au feu
  // vert (banc, 25/12, à chaque course). Chaque rang est maintenant au milieu d'un palier plat (sol relevé point par point).
  grilleRangs: [106, 94, 82, 70, 56, 40],   // grand tour (28/12) : paliers plats de la côte nord, points 33 à 116
  horsDist: 25, horsSec: 5, sensAlerte: 4, sensSec: 10, bloqueSec: 6, immobileAlerte: 20, immobileSec: 60,
  // absenceSec : un équipage entièrement déconnecté garde sa voiture, arrêtée sur la route, le temps de relancer un jeu
  // planté (2 à 3 minutes avec ce pack) ; au-delà il est retiré de la course
  absenceSec: 240, relaisSec: 10,
  antiDerive: 3,          // gain de vitesse permis en virage (blocs par seconde, chaque seconde)
  // Relance franche, pour toutes : pied au plancher et sous « lanceVit » blocs par seconde, une voiture gagne au moins
  // « lance » blocs par seconde chaque seconde. Sans elle, les moteurs les plus forts font patiner les roues au feu vert et
  // après chaque remise sur la route : la Citadel mettait 5 s à atteindre 5 blocs par seconde, l'Evija 0,5 s (banc, 25/12).
  lance: 7, lanceVit: 9,
  // Freins francs, les mêmes pour toutes : pied sur le frein, une voiture perd au moins « freinage » blocs par seconde chaque
  // seconde. D'origine elle en perdait 1 à 5, d'autant moins qu'elle est lourde, et tirait tout droit dans les lacets de la
  // descente vers Coconi (banc, 25/12 : 5 sorties des Range Rover en une course, roues braquées à fond et frein serré).
  freinage: 12,
  // Péage de Bacar : la ligne de conduite (points blancs) file tout droit au milieu de la première voie, entre ces deux points du tracé
  peage: { de: 1, a: 0, z: -45 },   // grand tour (28/12) : le tracé ne passe plus par le péage, plage vide
  portes: ['Côte nord', 'Carrefour de Longoni', 'Hameau de la rivière', 'Forêt du sud', 'Plateau du sud'],
  // Du modèle le moins rapide au plus rapide, à la seule allure (banc, 25/12, même pilotage pour toutes, sections sans
  // sortie : l'Evija et le Range Rover 3,3 s de plus que la Valkyrie sur 9,3 km, la 037 1,9 s, la Citadel 1,7 s, la Pantera
  // 0,4 s). C'est l'ordre du paddock et celui de la grille : les moins rapides partent devant (Mika, 25/12 : les plus
  // rapides devant et les plus lentes derrière, « ce n'est pas équilibré ») et l'avance de la grille compense leur allure.
  ordre: ['rangerover', 'evija', '037stradale', 'citadel', 'pantera', 'valkyrie'],
  // Les sportives du catalogue (décision du 21/12 : les plus belles parmi celles qui tiennent tout le parcours, mesurées
  // sur le banc). Chacune garde son moteur d'origine. plafond : vitesse de pointe (blocs par seconde) ; aide : coup de
  // pouce au-delà de la vitesse « aideDes » ; stock : bonus en réserve ; duree : part de la durée des pièges subis ; don : un bonus offert
  // toutes les « don » secondes ; pack : le paquet de véhicules du modèle. Peintures unies seulement.
  // volant : le Range Rover et la 037 répondent 2 fois moins au volant, leur pilote le tourne 2 fois plus pour le même
  // virage ; sans cette part, l'aide les croyait en virage presque partout et s'éteignait (0 bloc/s² mesuré, contre 2 à 4
  // pour les 4 autres). Réglage du 25/12, courses à 12 voitures, même pilotage pour toutes : de 39 s entre la 1re et la
  // 12e à 5,1 s sans bonus et 5,8 s avec bonus, 12 voitures à l'arrivée, 0 sortie. Repères pour régler : 0,5 de plafond =
  // 3 s sur le parcours pour la 037 et l'Evija (au plafond 43 % du temps), 2 s pour les autres ; 1 d'aide = 1,5 s pour le
  // Range Rover.
  modeles: {
    valkyrie: { nom: 'Valkyrie', pack: 'svmp', places: 2, plafond: 27.4, aide: 2.6, aideDes: 15, stock: 1, duree: 1, don: 0, subs: ['hred', 'iblue', 'plime', 'corange', 'qblue', 'sgreen'],
      plus: 'la plus rapide en pointe', moins: '1 seul bonus en réserve, part derrière' },
    evija: { nom: 'Evija', pack: 'svmp', places: 2, plafond: 25.5, aide: 0, stock: 2, duree: 1, don: 0, subs: ['lblue', 'awhite', 'ared', 'lgold', 'cblack', 'agreen'],
      plus: 'électrique, la relance la plus vive', moins: 'la moins rapide en pointe' },
    pantera: { nom: 'Pantera', pack: 'svmp', places: 2, plafond: 27.3, aide: 5.8, aideDes: 12, stock: 3, duree: 1, don: 0, subs: ['fyellow', 'fred', 'lblue', 'agray', 'lgold', 'brick'],
      plus: '3 bonus en réserve', moins: 'un peu moins rapide en pointe' },
    '037stradale': { nom: '037 Stradale', pack: 'svmp', places: 2, plafond: 25.7, aide: 15, aideDes: 3, volant: 0.47, stock: 2, duree: 0.5, don: 0, subs: ['white', 'red', 'blue', 'yellow', 'green', 'silver'],
      plus: 'pièges et attaques durent moitié moins', moins: 'un peu plus lente sur l\'ensemble du parcours' },
    citadel: { nom: 'Citadel', pack: 'svmp', places: 2, plafond: 27.1, aide: 1.5, aideDes: 16, stock: 2, duree: 1, don: 45, subs: ['vbull', 'rred', 'rblue', 'mcyan', 'bsun', 'bromberry'],
      plus: 'un bonus offert toutes les 45 secondes', moins: 'un peu moins rapide en pointe' },
    rangerover: { nom: 'Range Rover', pack: 'svmp', places: 4, plafond: 27.0, aide: 15, aideDes: 3, volant: 0.45, stock: 2, duree: 1, don: 0, subs: ['ogreen', 'dblue', 'pred', 'asilver', 'black', 'orange'],
      plus: '4 places, le seul pour un équipage complet, part devant', moins: 'le plus lent, et large pour les passages étroits' }
  },
  // passages ouverts le temps de l'épreuve : x1, y1, z1, x2, y2, z2
  ouvertures: [
    [2546, 67, -1866, 2557, 72, -1822],   // poste de contrôle de la RN1 (deux murs, barrière, lampadaires sur la chaussée)
    // esplanade juste après le départ : lampadaires et poteaux à lanterne à moins de 5 blocs de la trajectoire,
    // 1 à 2 voitures sur 12 s'y bloquaient à chaque course (essais du 21/12). Un poteau par boîte : le sol reste en place.
    [2440, 68, -2790, 2440, 71, -2790], [2443, 68, -2789, 2443, 71, -2789], [2433, 68, -2785, 2433, 70, -2785],
    [2441, 68, -2780, 2441, 71, -2780], [2432, 68, -2777, 2432, 71, -2777], [2433, 68, -2778, 2433, 71, -2778],
    [2438, 67, -2767, 2438, 70, -2767], [2439, 67, -2765, 2439, 70, -2765], [2438, 67, -2755, 2438, 70, -2755],
    [2438, 67, -2752, 2438, 70, -2752], [2441, 67, -2745, 2441, 69, -2745], [2434, 67, -2740, 2434, 70, -2740],
    [2442, 67, -2739, 2442, 69, -2739], [2437, 68, -2731, 2437, 71, -2730]
  ],
  // Le podium de Coconi (atheria_rallye_spectacle.js) : rien à ouvrir. La boîte est copiée, vidée (herbes) puis rendue
  // comme un passage, pour que les blocs invisibles posés le temps de la soirée (appuis des marches, lumières) partent
  // même après une coupure. Ajoutée en dernier aux passages : les numéros des autres ne changent pas.
  // Pelouse plate au sud-est de la route, juste après la ligne. Tout ce qui s'y tient est à plus de 7 blocs de la ligne
  // droite que suivent les voitures en freinant après l'arrivée (la route, elle, tourne vers l'ouest).
  podiumBoite: [-1191, 69, -925, -1166, 73, -905],
  // Grand tour (28/12) : chaussées de fortune. Entre ces points du tracé la route est coupée (hameau de la rivière : sol
  // en marches d'un bloc ; mangrove du sud : boue et racines sur 70 blocs, 67 voitures remises sur la route en une course
  // au banc). Le script y pose un platelage droit de 7 blocs le temps de l'épreuve, dans des boîtes copiées puis rendues
  // comme les passages : rien ne reste sur la carte.
  ponts: [[9990, 10068], [10068, 10084], [10102, 10190], [14058, 14138]],
  embuscades: [1, 2, 3],
  infectes: ['spore:inf_human', 'spore:inf_human', 'spore:inf_wanderer', 'minecraft:zombie', 'minecraft:husk']
}

RALLYE.ouvertures.push(RALLYE.podiumBoite)

var RAL = { on: false }   // état de la course ; recopié chaque seconde dans l'état de la soirée (reprise après /reload)
var RAL_V = {}            // n° de voiture -> véhicule du mod (jamais écrit : retrouvé par son identifiant)
var RAL_T = null          // tracé déplié
var RAL_C = null

// ---------- lots d'animation ----------
// Chaque lot (atheria_rallye_lot*.js) s'inscrit : RAL_LOTS.<nom> = { debut(ctx), paddock(ctx, s, reste),
// grille(ctx, equipages, avantMs), compte(server, n), depart(server), tick(server, tick), seconde(ctx, s),
// course(ctx, s, rangs), tete(server, q, avant), dernierKm(server, q), porte(server, q, tick), arrivee(server, q, tick),
// abandon(server, q), podium(ctx, classes), fin(server) }, chacun facultatif. Un lot absent, coupé (/rallye lot <nom> non)
// ou en erreur ne gêne jamais la course : appels isolés, et un lot qui échoue 30 fois est coupé jusqu'à la fin de l'épreuve.
// « fin » est toujours appelé, même coupé : c'est lui qui range.
var RAL_LOTS = RAL_LOTS || {}
function ralLots(moment, a, b, c) {
  for (var nom in RAL_LOTS) {
    var f = RAL_LOTS[nom][moment]
    if (!f || (moment != 'fin' && RAL.lotsCoupes && RAL.lotsCoupes[nom])) continue
    try { f(a, b, c) } catch (e) {
      var k = RAL.lotsErreurs || (RAL.lotsErreurs = {})
      k[nom] = (k[nom] || 0) + 1
      if (k[nom] <= 3) console.error('[Atheria rallye] lot ' + nom + ', ' + moment + ' : ' + e)
      if (k[nom] == 30) { (RAL.lotsCoupes || (RAL.lotsCoupes = {}))[nom] = true; console.error('[Atheria rallye] lot ' + nom + ' coupé jusqu\'à la fin de l\'épreuve (30 erreurs)') }
    }
  }
}

function ralNeuf(marque) {
  return { on: true, phase: 'paddock', marque: marque, voitures: [], prochain: 1, finPaddock: RALLYE.paddockSec, s: 0,
    introMs: 0, feux: 0, tickDepart: 0, arrivees: 0, premierFini: 0, tPodium: 0, premiers: {}, poses: {}, embusques: {}, dits: {} }
}

// ---------- tracé ----------
function ralTrace() {
  if (RAL_T) return RAL_T
  var p = RALLYE_TRACE.p, n = Math.floor(p.length / 3), t = { n: n, x: [], y: [], z: [], dx: [], dz: [], s: [], virage: [], larg: RALLYE_TRACE.larg, portes: RALLYE_TRACE.portes }
  for (var i = 0; i < n; i++) { t.x.push(p[3 * i]); t.y.push(p[3 * i + 1]); t.z.push(p[3 * i + 2]) }
  // chaussées de fortune : ligne droite et pente régulière d'un bout à l'autre, pleine largeur
  var larg = RALLYE_TRACE.larg.split('')
  RALLYE.ponts.forEach(pt => {
    var a = pt[0], b = pt[1], xa = t.x[a], ya = t.y[a], za = t.z[a], xb = t.x[b], yb = t.y[b], zb = t.z[b]
    for (var i = a; i <= b; i++) { var f = (i - a) / (b - a); t.x[i] = xa + (xb - xa) * f; t.y[i] = Math.round(ya + (yb - ya) * f); t.z[i] = za + (zb - za) * f; larg[i] = '3' }
  })
  t.larg = larg.join('')
  var cumul = 0
  for (var i = 0; i < n; i++) {
    var a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2), dx = t.x[b] - t.x[a], dz = t.z[b] - t.z[a], l = Math.sqrt(dx * dx + dz * dz) || 1
    t.dx.push(dx / l); t.dz.push(dz / l)
    if (i) cumul += Math.sqrt((t.x[i] - t.x[i - 1]) * (t.x[i] - t.x[i - 1]) + (t.z[i] - t.z[i - 1]) * (t.z[i] - t.z[i - 1]))
    t.s.push(cumul)
  }
  // à signaler en ambre : virage marqué dans les 25 points qui suivent, ou couloir étroit
  for (var i = 0; i < n; i++) {
    var j = Math.min(n - 1, i + 25)
    t.virage.push(t.dx[i] * t.dx[j] + t.dz[i] * t.dz[j] < 0.82 || +t.larg.charAt(i) < 2 ? 1 : 0)
  }
  // Ligne de conduite, montrée par les points devant la voiture : le tracé suit le milieu de la largeur libre bloc par
  // bloc et zigzague de 1 à 6 blocs ; elle en est la moyenne sur 13 points. Avant les cabines du péage de Bacar, le tracé
  // faisait un écart de 4 blocs au dernier moment : 4 voitures sur 12 s'arrêtaient net contre l'îlot (banc, 25/12).
  var zg = t.z.slice(), pg = RALLYE.peage
  for (var i = pg.de; i <= pg.a; i++) zg[i] = pg.z
  t.gx = []; t.gz = []
  for (var i = 0; i < n; i++) {
    var sx = 0, sz = 0, w = Math.min(6, i, n - 1 - i)
    for (var j = i - w; j <= i + w; j++) { sx += t.x[j]; sz += zg[j] }
    t.gx.push(sx / (2 * w + 1)); t.gz.push(sz / (2 * w + 1))
  }
  t.arrivee = n - 8
  RAL_T = t
  return t
}

// point du tracé, décalé de « lat » blocs vers la droite du sens de marche ; lacet = axe de la route pour le mod
function ralPoint(i, lat) {
  var t = ralTrace()
  i = Math.max(0, Math.min(t.n - 1, i)); lat = lat || 0
  return { i: i, x: t.x[i] - t.dz[i] * lat, y: t.y[i], z: t.z[i] + t.dx[i] * lat, lacet: Math.atan2(t.dx[i], t.dz[i]) * 180 / Math.PI }
}

function ralCase(k) {
  return ralPoint(RALLYE.grilleRangs[Math.floor(k / 2)], (k % 2 ? 1 : -1) * RALLYE.grilleEcart)
}

// ---------- joueurs ----------
function ralJoueur(server, nom) {
  try { return server.playerList.getPlayerByName(nom) } catch (e) { return null }
}

// en état de courir : à la surface, vivant, pas spectateur, et plus retenu par l'arrivée protégée de sa connexion
function ralValide(p) {
  if (p == null || p.isSpectator() || !p.isAlive() || ('' + p.level.dimension) != 'minecraft:overworld') return false
  if (typeof ARRIVEE !== 'undefined' && ARRIVEE.attente && ARRIVEE.attente[p.username]) return false
  return true
}

function ralDe(nom) {
  if (!RAL.on) return null
  for (var i = 0; i < RAL.voitures.length; i++) {
    var q = RAL.voitures[i]
    if (!q.abandon && !q.retiree && q.membres.indexOf(nom) >= 0) return q
  }
  return null
}

// Pris par le rallye : équipier, joueur amené au paddock, ou présent autour du paddock et de la grille tant que les voitures
// ne sont pas parties. Le paddock s'ouvre à 18 blocs du poste de Rayek : sur le PC (24/12), un joueur qui n'avait pas passé
// son contrôle y recevait le plan de repérage du fil rouge (caméra prise 9 s) et pouvait être arrêté par Rayek. Les deux
// (atheria_pnj_vie.js, atheria_fil_rouge.js) le laissent tranquille ; le clic sur Rayek marche toujours.
function atheriaRallyePris(p) {
  if (!RAL.on) return false
  if (ralDe(p.username) || p.persistentData.contains('atheria_rallye_retour')) return true
  if (RAL.phase != 'paddock' && RAL.phase != 'grille') return false
  var c = ralPoint(RALLYE.grilleIdx + RALLYE.grillePas * 3, 0), dx = p.x - c.x, dz = p.z - c.z
  return dx * dx + dz * dz < RALLYE.rayonPaddock * RALLYE.rayonPaddock
}

function ralSon(server, p, son, volume, hauteur) {
  server.runCommandSilent('execute at ' + p.username + ' run playsound ' + son + ' master ' + p.username + ' ~ ~ ~ ' + (volume || 1) + ' ' + (hauteur || 1))
}

function ralEnLigne(server, q) {
  var l = []
  q.membres.forEach(nom => { var p = ralJoueur(server, nom); if (ralValide(p)) l.push(p) })
  return l
}

function ralBanniere(server, q, titre, texte, genre) {
  ralEnLigne(server, q).forEach(p => atheriaHudBanniere(p, genre || 'evenement', 'Rallye de la RN1', titre, texte))
}

function ralRadio(server, texte) { if (typeof rlpRadioBase === 'function' && rlpRadioBase(server, texte)) return; atheriaHudRadioTous(server, 'semaine', texte, 'Rallye :') }   // lot 4 : rien pour un joueur en cinématique ou retenu

function ralNom(q) {
  var m = RALLYE.modeles[q.modele]
  return 'l\'équipage n° ' + q.n + (q.membres.length ? ' (' + q.membres.join(', ') + ')' : ' (' + m.nom.toLowerCase() + ')')
}

// espaces insécables : le sous-titre du podium coupait la ligne au milieu du temps (« en 1 / min 43 »)
function ralChrono(sec) {
  var mn = Math.floor(sec / 60), s = Math.floor(sec % 60)
  return mn + '\u00a0min\u00a0' + (s < 10 ? '0' : '') + s
}

// L'endroit où le joueur était quand il a rejoint le rallye : il y est ramené à la fin.
function ralOrigine(p) {
  if (p.persistentData.contains('atheria_rallye_retour')) return
  // Monté à pied dans une voiture, il est noté assis, plus bas que la route : à la fin il revenait les pieds dans la
  // chaussée, bloqué tant qu'il ne sautait pas, et son chien avec lui (vrai jeu, 24/12). La hauteur est remontée jusqu'à
  // pouvoir s'y tenir debout. La position est gardée entière : arrondie au dixième, 67,9375 sur un chemin de terre
  // devenait 67,9, dans le bloc.
  var y = p.y
  try { for (var i = 0; i < 12 && !p.level.noBlockCollision(null, p.getBoundingBox().move(0, y - p.y, 0)); i++) y = Math.floor(y * 4 + 1) / 4 } catch (e) { }
  p.persistentData.putString('atheria_rallye_retour', p.x + ';' + y + ';' + p.z)
}

function ralRetour(p) {
  var brut = String(p.persistentData.getString('atheria_rallye_retour') || '')
  if (!brut) return false
  p.persistentData.remove('atheria_rallye_retour')
  var m = brut.split(';'), x = +m[0], y = +m[1], z = +m[2]
  if (isNaN(x) || isNaN(y) || isNaN(z)) return false
  // passé dans un autre monde entre-temps : ces coordonnées n'y veulent rien dire
  if (('' + p.level.dimension) != 'minecraft:overworld') return false
  rmtsFaireDescendre(p)
  // un joueur qui vient de se connecter est encore tenu sur place par l'arrivée protégée : on déplace aussi son point
  if (typeof ARRIVEE !== 'undefined' && ARRIVEE.attente && ARRIVEE.attente[p.username]) { var a = ARRIVEE.attente[p.username]; a.x = x; a.y = y; a.z = z }
  // un compagnon encore debout près de lui part avec lui (atheria_rallye_compagnons.js)
  var suite = null
  try { if (typeof rcompSuite === 'function') suite = rcompSuite(p) } catch (e) { console.warn('[Atheria rallye] compagnons de ' + p.username + ' : ' + e) }
  p.teleportTo(x, y, z)
  try { if (suite) rcompArrive(p, suite, x, y, z) } catch (e) { console.warn('[Atheria rallye] compagnons de ' + p.username + ' : ' + e) }
  return true
}

// venu à pied : son point de retour est sur la zone du paddock
function ralRetourSurPlace(p) {
  var m = String(p.persistentData.getString('atheria_rallye_retour') || '').split(';'), c = ralPoint(RALLYE.grilleIdx + RALLYE.grillePas * 3, 0)
  var dx = +m[0] - c.x, dz = +m[2] - c.z
  return m.length == 3 && dx * dx + dz * dz < RALLYE.rayonPaddock * RALLYE.rayonPaddock
}

// Sortie complète d'un joueur : plus rien du rallye sur lui, retour à son point de départ.
function ralSortir(p) {
  try { if (typeof ralBonusNettoyer === 'function') ralBonusNettoyer(p) } catch (e) { console.warn('[Atheria rallye] nettoyage de ' + p.username + ' : ' + e) }
  return ralRetour(p)
}

// ---------- voitures ----------
function ralV(server, q) {
  var v = RAL_V[q.n]
  if (v != null && v.isValid) return v
  v = q.id && !q.retiree ? rmtsTrouver(server, q.id) : null
  RAL_V[q.n] = v
  return v
}

function ralPack(modele) { return RALLYE.modeles[modele].pack || RMTS.pack }
function ralObjet(q) { return 'mts:' + ralPack(q.modele) + '.' + q.modele + q.sub }

// identifiants des voitures de l'épreuve en cours : celles que le ménage doit laisser
function ralGarder() {
  var g = {}
  RAL.voitures.forEach(q => { if (!q.retiree && q.id) g[q.id] = true })
  ;(RAL.ralentiIds || []).forEach(id => { g[id] = true })   // les copies du ralenti (lot 7), le temps du film
  return g
}

// Case de la grille occupée par un véhicule qui n'est pas de l'épreuve (voiture de joueur garée là) : rien n'y est posé,
// la voiture de l'épreuve resterait perchée dessus. Les opérateurs sont prévenus une fois par case.
function ralCaseLibre(server, k) {
  // emprise d'une voiture de l'épreuve sur sa case : 1,5 bloc de part et d'autre, 4 devant et derrière, selon le lacet
  var c = ralCase(k), a = c.lacet * Math.PI / 180, co = Math.abs(Math.cos(a)), si = Math.abs(Math.sin(a))
  var v = rmtsEtranger(server, c.x, c.y, c.z, co * 1.5 + si * 4, si * 1.5 + co * 4, ralGarder())
  if (v == null) return true
  RAL.genes = RAL.genes || {}
  if (!RAL.genes[k]) {
    RAL.genes[k] = 1
    var texte = 'Rallye : un véhicule qui n\'est pas de l\'épreuve occupe la case ' + (k + 1) + ' de la grille (' + Math.floor(v.position.x) + ' ' + Math.floor(v.position.y) + ' ' + Math.floor(v.position.z) + '). Rien n\'y sera posé tant qu\'il y reste.'
    console.warn('[Atheria rallye] ' + texte)
    server.players.forEach(p => { if (p.hasPermissions(2)) p.tell(Text.gold(texte)) })
  }
  return false
}

function ralPoserVoiture(server, modele) {
  var pris = {}, nb = 0
  RAL.voitures.forEach(q => { if (!q.retiree) pris[q.caseK] = true; if (q.modele == modele) nb++ })
  var k = -1
  for (var i = 0; i < RALLYE.voituresMax; i++) if (!pris[i] && ralCaseLibre(server, i)) { k = i; break }
  if (k < 0) return null
  var m = RALLYE.modeles[modele], sub = m.subs[nb % m.subs.length], c = ralCase(k)
  var v = rmtsPoser(server, modele, sub, c.x, c.y + 0.6, c.z, c.lacet, ralPack(modele))
  rmtsPortes(v, true)
  var q = { n: RAL.prochain++, modele: modele, sub: sub, id: rmtsId(v), caseK: k, membres: [], idx: c.i, idxAvant: c.i, sur: c.i, ecart: 0, porte: 0,
    stock: [], effets: {}, boite: {}, gel: 0, hors: 0, sens: 0, immobile: 0, pousse: 0, vide: 0, sansPilote: 0, perdue: 0, fini: 0, place: 0 }
  RAL.voitures.push(q)
  RAL_V[q.n] = v
  ralEtiquette(server, q, c)
  return q
}

// étiquette au-dessus d'une voiture du paddock : numéro, modèle, son avantage et son inconvénient. 3 blocs de large au plus,
// juste au-dessus du toit, vue à moins de 30 blocs : plus grande et plus haute, elle couvrait celle de la voiture voisine
// (4 blocs d'écart) et passait sous la carte du véhicule et la mini-carte, en haut de l'écran
function ralEtiquette(server, q, c) {
  var m = RALLYE.modeles[q.modele], ech = s => s.replace(/\\/g, '').replace(/'/g, '\\\'').replace(/"/g, '')
  var texte = '[{"text":"N° ' + q.n + ' · ' + ech(m.nom) + ' · ' + m.places + ' places\\\\n","color":"gold","bold":true},' +
    '{"text":"+ ' + ech(m.plus) + '\\\\n","color":"green","bold":false},{"text":"- ' + ech(m.moins) + '","color":"red","bold":false}]'
  server.runCommandSilent('execute in minecraft:overworld run summon minecraft:text_display ' + c.x.toFixed(2) + ' ' + (c.y + 2.4).toFixed(2) + ' ' + c.z.toFixed(2) +
    ' {billboard:"center",alignment:"center",shadow:1b,line_width:220,background:1711276032,view_range:0.45f,text:\'' + texte + '\',' +
    'transformation:{scale:[0.55f,0.55f,0.55f],translation:[0f,0f,0f],left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f]},' +
    'Tags:["atheria_live","' + RAL.marque + '","ral_etiq","ral_etiq_' + q.n + '"]}')
}

function ralRetirerVoiture(server, q) {
  var v = ralV(server, q)
  if (v != null) rmtsRetirer(server, v)
  // introuvable (chunk déchargé, équipage parti) : elle reste notée à sa dernière position, la purge ira la chercher
  else if (q.id && q.px != null) rmtsNoterPos(server, q.id, q.px, q.pz)
  q.retiree = true
  delete RAL_V[q.n]
  server.runCommandSilent('execute in minecraft:overworld run kill @e[type=minecraft:text_display,tag=ral_etiq_' + q.n + ']')
}

// ---------- passages ouverts le temps de l'épreuve ----------
function ralClasses() {
  if (RAL_C) return RAL_C
  RAL_C = {
    Gabarit: Java.loadClass('net.minecraft.world.level.levelgen.structure.templatesystem.StructureTemplate'),
    Pose: Java.loadClass('net.minecraft.world.level.levelgen.structure.templatesystem.StructurePlaceSettings'),
    Blocs: Java.loadClass('net.minecraft.world.level.block.Blocks'),
    Vidable: Java.loadClass('net.minecraft.world.Clearable'),
    Registres: Java.loadClass('net.minecraft.core.registries.Registries'),
    Nbt: Java.loadClass('net.minecraft.nbt.CompoundTag')
  }
  return RAL_C
}

function ralCharger(server, o, garder) {
  var level = server.overworld()
  if (garder) server.runCommandSilent('execute in minecraft:overworld run forceload add ' + o[0] + ' ' + o[2] + ' ' + o[3] + ' ' + o[5])
  for (var cx = o[0] >> 4; cx <= o[3] >> 4; cx++) for (var cz = o[2] >> 4; cz <= o[5] >> 4; cz++) level.getChunk(cx, cz)
}

// Grand tour (28/12) : l'arrivée est à 5 km du podium de Coconi. Ses abords (voitures garées, public, arche) restent
// chargés toute la soirée, sinon une voiture garée là-bas tomberait dans un terrain qui n'existe pas encore.
function ralPodiumCharge(server, sens) {
  var b = RALLYE.podiumBoite
  server.runCommandSilent('execute in minecraft:overworld run forceload ' + sens + ' ' + (b[0] - 32) + ' ' + (b[2] - 32) + ' ' + (b[3] + 32) + ' ' + (b[5] + 32))
}

// Chaque passage est d'abord recopié tel quel (blocs et contenu des caisses) dans les données du serveur, puis vidé.
// La copie ne quitte les données du serveur qu'une fois le passage remis en place : après une coupure, le démarrage
// suivant le referme. Les copies sont écrites sur le disque AVANT qu'un seul bloc soit retiré : un bloc retiré rejoint
// le disque en quelques secondes, les données du serveur seulement à la sauvegarde suivante (toutes les 5 minutes).
// Sans cette sauvegarde, un serveur coupé net entre les deux gardait les 17 passages ouverts, sans plus rien pour les
// refermer (banc, 23 et 24/12).
// Les boîtes des chaussées de fortune, par tranches de 24 points, rangées avant celle du podium (qui reste la dernière).
function ralPontsBoites() {
  if (RALLYE.pontsFaits) return
  RALLYE.pontsFaits = true
  var t = ralTrace(), boites = []
  RALLYE.ponts.forEach(pt => {
    for (var a = pt[0]; a < pt[1]; a += 24) {
      var b = Math.min(pt[1], a + 24), o = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]
      for (var i = a; i <= b; i++) {
        o[0] = Math.min(o[0], Math.floor(t.x[i]) - 4); o[1] = Math.min(o[1], t.y[i] - 1); o[2] = Math.min(o[2], Math.floor(t.z[i]) - 4)
        o[3] = Math.max(o[3], Math.floor(t.x[i]) + 4); o[4] = Math.max(o[4], t.y[i] + 3); o[5] = Math.max(o[5], Math.floor(t.z[i]) + 4)
      }
      o.pont = [a, b]; boites.push(o)
    }
  })
  var k = RALLYE.ouvertures.indexOf(RALLYE.podiumBoite)
  boites.forEach((o, j) => RALLYE.ouvertures.splice(k + j, 0, o))
}

// Platelage : 7 blocs de large sous les roues, 4 blocs d'air au-dessus, point par point (le suivant corrige le précédent
// quand la pente descend d'un bloc).
function ralPontPoser(level, o) {
  var t = ralTrace(), c = ralClasses(), air = c.Blocs.AIR.defaultBlockState(), bois = c.Blocs.SPRUCE_PLANKS.defaultBlockState(), n = 0
  for (var i = o.pont[0]; i <= o.pont[1]; i++) {
    var cx = Math.floor(t.x[i]), cz = Math.floor(t.z[i]), y = t.y[i]
    for (var dx = -3; dx <= 3; dx++) for (var dz = -3; dz <= 3; dz++) {
      if (dx * dx + dz * dz > 12.5) continue
      for (var h = 0; h <= 3; h++) { var pa = new ATHERIA_BP(cx + dx, y + h, cz + dz); if (!level.getBlockState(pa).isAir()) level.setBlock(pa, air, 82) }
      level.setBlock(new ATHERIA_BP(cx + dx, y - 1, cz + dz), bois, 82); n++
    }
  }
  return n
}

function ralOuvrir(server) {
  ralPontsBoites()
  var level = server.overworld(), c = ralClasses(), air = c.Blocs.AIR.defaultBlockState(), aVider = []
  RALLYE.ouvertures.forEach((o, k) => {
    var cle = 'atheria_rallye_ouv_' + k
    try {
      ralCharger(server, o, true)
      if (server.persistentData.contains(cle)) return   // déjà ouvert : surtout ne pas recopier un passage vide
      var g = new c.Gabarit()
      g.fillFromWorld(level, new ATHERIA_BP(o[0], o[1], o[2]), new ATHERIA_BP(o[3] - o[0] + 1, o[4] - o[1] + 1, o[5] - o[2] + 1), false, null)
      server.persistentData.put(cle, g.save(new c.Nbt()))
      aVider.push(k)
    } catch (e) { console.error('[Atheria rallye] copie du passage ' + k + ' : ' + e) }
  })
  ralPodiumCharge(server, 'add')
  // appel direct, et non la commande « save-all » : lancée depuis une autre commande, celle-ci attendrait la fin de la
  // première, donc après le retrait des blocs
  if (aVider.length) atheriaLiveSurDisque(server)
  aVider.forEach(k => {
    var o = RALLYE.ouvertures[k], n = 0
    try {
      if (o.pont) { console.info('[Atheria rallye] chaussée de fortune ' + k + ' posée : ' + ralPontPoser(level, o) + ' blocs'); return }
      for (var x = o[0]; x <= o[3]; x++) for (var y = o[1]; y <= o[4]; y++) for (var z = o[2]; z <= o[5]; z++) {
        var pos = new ATHERIA_BP(x, y, z)
        if (level.getBlockState(pos).isAir()) continue
        var be = level.getBlockEntity(pos)
        if (be != null) c.Vidable.tryClear(be)   // une caisse vidée avant d'être retirée ne laisse rien tomber
        // 82 = 2 + 16 + 64 : sans prévenir les voisins, et retiré « comme par un piston ». Sans le 64, une tôle (pilier
        // relié de Create) recalculait sa voisine de colonne en partant : la tôle au-dessus de la porte de la guérite du
        // poste de contrôle, hors du passage, gardait pour de bon un raccord vers le vide (banc, 24/12, second rallye).
        level.setBlock(pos, air, 82)
        n++
      }
      if (n) console.info('[Atheria rallye] passage ' + k + ' ouvert : ' + n + ' blocs mis de côté')
      else if (o != RALLYE.podiumBoite) console.error('[Atheria rallye] passage ' + k + ' déjà vide sur la carte : rien à mettre de côté')
    } catch (e) { console.error('[Atheria rallye] ouverture du passage ' + k + ' : ' + e) }
  })
  RALLYE.ouvertures.forEach(o => server.runCommandSilent('execute in minecraft:overworld run kill @e[type=minecraft:item,x=' + o[0] + ',y=' + o[1] + ',z=' + o[2] + ',dx=' + (o[3] - o[0] + 1) + ',dy=' + (o[4] - o[1] + 1) + ',dz=' + (o[5] - o[2] + 1) + ']'))
}

function ralRefermer(server) {
  ralPontsBoites()
  ralPodiumCharge(server, 'remove')
  var level = server.overworld(), c = ralClasses(), reste = 0
  RALLYE.ouvertures.forEach((o, k) => {
    var cle = 'atheria_rallye_ouv_' + k
    if (!server.persistentData.contains(cle)) return
    try {
      ralCharger(server, o, false)
      var g = new c.Gabarit(), origine = new ATHERIA_BP(o[0], o[1], o[2])
      g.load(level.holderLookup(c.Registres.BLOCK), server.persistentData.getCompound(cle))
      // garde-fou (28/12) : une copie faite par une autre version du script (autre liste de passages) n'a pas la taille de
      // cette boîte. La poser ici écrirait ses blocs au mauvais endroit : on la garde et on le signale.
      var taille = g.getSize()
      if (taille.getX() != o[3] - o[0] + 1 || taille.getY() != o[4] - o[1] + 1 || taille.getZ() != o[5] - o[2] + 1) {
        reste++; console.error('[Atheria rallye] passage ' + k + ' : la copie gardée (' + taille.getX() + ' x ' + taille.getY() + ' x ' + taille.getZ() + ') n\'est pas celle de cette boîte, rien n\'est posé'); return
      }
      // setKnownShape : chaque bloc revient dans l'état exact où il a été copié, sans mise à jour des voisins
      g.placeInWorld(level, origine, origine, new c.Pose().setKnownShape(true), level.random, 18)
      // personne ne doit se retrouver dans un mur : un joueur pris dans un bloc revenu est remonté, juste ce qu'il faut
      // (posé d'office au-dessus de la boîte, un spectateur du podium tombait de 5 blocs)
      server.players.forEach(p => {
        if (('' + p.level.dimension) != 'minecraft:overworld' || p.x < o[0] - 0.5 || p.x > o[3] + 1.5 || p.z < o[2] - 0.5 || p.z > o[5] + 1.5 || p.y < o[1] - 1 || p.y > o[4] + 1) return
        var dy = 0
        while (p.y + dy < o[4] + 1.2 && !level.noBlockCollision(null, p.getBoundingBox().move(0, dy, 0))) dy += 0.5
        if (dy > 0) p.teleportTo(p.x, p.y + dy, p.z)
      })
      server.persistentData.remove(cle)
      server.runCommandSilent('execute in minecraft:overworld run forceload remove ' + o[0] + ' ' + o[2] + ' ' + o[3] + ' ' + o[5])
      console.info('[Atheria rallye] passage ' + k + ' refermé')
    } catch (e) { reste++; console.error('[Atheria rallye] fermeture du passage ' + k + ' : ' + e) }
  })
  return reste
}

// ---------- balisage ----------
// Arche au-dessus de la route : deux poteaux et un bandeau, en blocs d'affichage (rien n'est posé dans le monde).
// Posée quand ses chunks sont chargés ; retirée à la fin avec tout ce qui porte la marque de la soirée.
function ralArche(server, i, damier) {
  var cle = 'a' + i
  if (RAL.poses[cle]) return
  var t = ralTrace(), c = ralPoint(i, 0), level = server.overworld()
  if (!level.isLoaded(new ATHERIA_BP(Math.floor(c.x), c.y, Math.floor(c.z)))) return
  RAL.poses[cle] = true
  var demi = +t.larg.charAt(c.i) >= 3 ? 5 : 4, lx = -t.dz[c.i], lz = t.dx[c.i]
  var blocs = damier ? ['minecraft:white_concrete', 'minecraft:black_concrete'] : ['minecraft:yellow_concrete', 'minecraft:black_concrete']
  var fin = ',brightness:{sky:15,block:15},view_range:3f,Tags:["atheria_live","' + RAL.marque + '","ral_arche"]}'
  var pre = 'execute in minecraft:overworld run summon minecraft:block_display '
  ;[-1, 1].forEach(cote => {
    var x = c.x + lx * demi * cote - 0.2, z = c.z + lz * demi * cote - 0.2
    for (var h = 0; h < 6; h++) server.runCommandSilent(pre + x.toFixed(2) + ' ' + (c.y + h) + ' ' + z.toFixed(2) + ' {block_state:{Name:"' + blocs[h % 2] + '"},' +
      'transformation:{scale:[0.4f,1f,0.4f],translation:[0f,0f,0f],left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f]}' + fin)
  })
  var a = Math.atan2(-lz, lx), qy = Math.sin(a / 2).toFixed(4), qw = Math.cos(a / 2).toFixed(4)
  for (var r = 0; r < (damier ? 2 : 1); r++) for (var k = 0; k < demi * 2; k++) {
    var x = c.x + lx * (k - demi), z = c.z + lz * (k - demi)
    server.runCommandSilent(pre + x.toFixed(2) + ' ' + (c.y + 6 + r * 0.7).toFixed(2) + ' ' + z.toFixed(2) + ' {block_state:{Name:"' + blocs[(k + r) % 2] + '"},' +
      'transformation:{scale:[1f,0.7f,0.3f],translation:[0f,0f,0f],left_rotation:[0f,' + qy + 'f,0f,' + qw + 'f],right_rotation:[0f,0f,0f,1f]}' + fin)
  }
}

// ligne de points devant la voiture, pour ses occupants seulement : blanche, ambre avant un virage ou un passage étroit
function ralGuide(server, q, joueurs) {
  var t = ralTrace()
  for (var k = 0; k < 8; k++) {
    var i = q.idx + 16 + k * 8
    if (i >= t.n) break
    var cmd = 'particle minecraft:dust{color:' + (t.virage[i] ? '[1.0,0.55,0.1]' : '[1.0,1.0,1.0]') + ',scale:2.2} ' + t.gx[i].toFixed(1) + ' ' + (t.y[i] + 0.4) + ' ' + t.gz[i].toFixed(1) + ' 0.1 0 0.1 0 2 force '
    joueurs.forEach(p => server.runCommandSilent('execute in minecraft:overworld run ' + cmd + p.username))
  }
}

function ralEmbuscade(server, i) {
  var level = server.overworld(), t = ralTrace(), g = t.portes[i]
  for (var k = 0; k < 5; k++) {
    var ang = Math.random() * Math.PI * 2, dist = 18 + Math.random() * 30
    var x = Math.floor(t.x[g] + Math.cos(ang) * dist), z = Math.floor(t.z[g] + Math.sin(ang) * dist)
    if (!level.isLoaded(new ATHERIA_BP(x, 64, z))) continue
    var m = level.createEntity(RALLYE.infectes[Math.floor(Math.random() * RALLYE.infectes.length)])
    if (!m) continue
    m.setPos(x + 0.5, atheriaHauteur(level, x, z), z + 0.5)
    m.addTag('atheria_live'); m.addTag(RAL.marque)
    m.setPersistenceRequired()
    m.spawn()
  }
}

// ---------- paddock ----------
// Qui est assis où : le choix se fait en montant dans une voiture, rien d'autre.
function ralPaddockEquipages(ctx) {
  var server = ctx.server, parId = {}, assis = {}
  RAL.voitures.forEach(q => { if (!q.retiree) { parId[q.id] = q; assis[q.n] = [] } })
  server.players.forEach(p => {
    if (!ralValide(p)) return
    var s = rmtsSiegeDe(p)
    if (s == null) return
    var q = parId[rmtsId(s.vehicleOn)]
    if (q) assis[q.n].push({ p: p, nom: p.username, volant: !!s.placementDefinition.isController })
  })
  RAL.voitures.forEach(q => {
    if (q.retiree) return
    var l = assis[q.n], avant = q.membres
    var rang = x => (x.volant ? 0 : 100) + (avant.indexOf(x.nom) >= 0 ? avant.indexOf(x.nom) : 50)
    l.sort((a, b) => rang(a) - rang(b))
    while (l.length > RALLYE.equipageMax) {
      var trop = l.pop()
      rmtsFaireDescendre(trop.p)
      atheriaHudAction(trop.p, ralObjet(q), 'Équipage complet (' + RALLYE.equipageMax + ' au plus). Prends une autre voiture.', 'rouge')
    }
    var noms = l.map(x => x.nom)
    l.forEach(x => { if (avant.indexOf(x.nom) < 0) ralMonte(ctx, q, x.p, x.volant) })
    avant.forEach(nom => { if (noms.indexOf(nom) < 0) ralDescendu(ctx, q, nom) })
    q.membres = noms
    q.aPilote = l.length > 0 && l[0].volant
  })
}

// Mika 12/12 : « les joueurs seront invulnérables, alors pourquoi le joueur n'a pas toute sa vie ». Être invulnérable ne
// soigne pas : un joueur blessé avant le rallye gardait sa silhouette rouge (First Aid) jusqu'au podium. En montant en
// voiture, puis au départ, l'équipage est remis d'aplomb : chaque partie du corps, la vie, la faim et la soif.
var RAL_FA = null
try { RAL_FA = Java.loadClass('ichttt.mods.firstaid.common.util.CommonUtils') } catch (e) { RAL_FA = null }
function ralSoigner(p) {
  try {
    var mo = RAL_FA ? RAL_FA.getDamageModel(p) : null
    if (mo) { mo.forEach(part => { part.currentHealth = part.getMaxHealth() }); mo.scheduleResync() }
  } catch (e) { console.warn('[Atheria rallye] soin de ' + p.username + ' (First Aid) : ' + e) }
  try { if (p.health < p.maxHealth) p.setHealth(p.maxHealth) } catch (e) { }
  try { if (p.foodData.getFoodLevel() < 20) p.foodData.setFoodLevel(20) } catch (e) { }
  try {
    var soif = typeof atheriaBaseSoif === 'function' ? atheriaBaseSoif(p) : null
    if (soif && soif.getThirst() < 20) soif.setThirst(20)
  } catch (e) { }
}

function ralMonte(ctx, q, p, volant) {
  var m = RALLYE.modeles[q.modele]
  ralOrigine(p)
  ctx.inscrire(p)
  ralSoigner(p)
  try { if (typeof ralBonusPreparer === 'function') ralBonusPreparer(p) } catch (e) { console.warn('[Atheria rallye] préparation de ' + p.username + ' : ' + e) }
  atheriaHudBanniere(p, 'info', 'Équipage n° ' + q.n + (volant ? ' · pilote' : ' · équipier'), m.nom,
    'Atout : ' + m.plus + '. Défaut : ' + m.moins + '. ' + (volant ? 'Tu conduis.' : 'Tu attrapes et tu lances les bonus.') + ' Descends pour changer de voiture.')
  ralSon(ctx.server, p, 'minecraft:block.note_block.pling', 0.7, 1.2)
}

function ralDescendu(ctx, q, nom) {
  var p = ralJoueur(ctx.server, nom)
  if (p == null) return
  try { if (typeof ralBonusNettoyer === 'function') ralBonusNettoyer(p) } catch (e) { }
  // Venu à pied et redescendu sans monter ailleurs, il est libre : parti faire autre chose, il était ramené sur la grille
  // à la fin de l'épreuve, jusqu'à 35 minutes plus tard. Celui que /rallye a conduit ici garde son retour.
  if (ralRetourSurPlace(p) && !RAL.voitures.some(o => o !== q && !o.retiree && o.membres.indexOf(nom) >= 0)) p.persistentData.remove('atheria_rallye_retour')
}

function ralPaddock(ctx, s) {
  var server = ctx.server, t = ralTrace()
  ralPaddockEquipages(ctx)
  // Au lancement, personne près de la grille : ses véhicules ne sont chargés qu'un instant après la pose des voitures.
  // Une voiture d'épreuve oubliée est retirée dès qu'elle paraît ; une voiture libre posée sur un véhicule étranger
  // (ou rejointe par lui) quitte sa case, et la règle suivante la repose sur une case libre.
  rmtsBalayer(server, ralGarder())
  RAL.voitures.forEach(q => { if (!q.retiree && !q.membres.length && !ralCaseLibre(server, q.caseK)) ralRetirerVoiture(server, q) })
  // toujours une voiture libre de chaque modèle, tant qu'il reste de la place sur la grille
  RALLYE.ordre.forEach(modele => {
    var libre = false
    RAL.voitures.forEach(q => { if (!q.retiree && q.modele == modele && !q.membres.length) libre = true })
    if (!libre) ralPoserVoiture(server, modele)
  })
  // une voiture du paddock ne bouge pas de sa case
  RAL.voitures.forEach(q => {
    if (q.retiree) return
    var v = ralV(server, q), c = ralCase(q.caseK)
    if (v == null) { q.perdue = (q.perdue || 0) + 1; if (q.perdue >= 3 && !q.membres.length) { q.id = null; rmtsBalayer(server, ralGarder()); var nv = rmtsPoser(server, q.modele, q.sub, c.x, c.y + 0.6, c.z, c.lacet, ralPack(q.modele)); q.id = rmtsId(nv); RAL_V[q.n] = nv; q.perdue = 0 } return }
    q.perdue = 0
    var dx = v.position.x - c.x, dz = v.position.z - c.z
    if (dx * dx + dz * dz > 1.5) rmtsPlacer(v, c.x, c.y + 0.6, c.z, c.lacet)
  })
  // tous les joueurs connectés sont assis : inutile d'attendre la fin des 4 minutes (sinon on attend les retardataires
  // jusqu'au bout ; un opérateur peut avancer le départ avec /rallye depart)
  var cx = t.x[RALLYE.grilleIdx + 30], cz = t.z[RALLYE.grilleIdx + 30], surZone = 0, assis = 0, equipages = 0
  RAL.voitures.forEach(q => { if (!q.retiree && q.membres.length) { equipages++; assis += q.membres.length } })
  server.players.forEach(p => { if (ralValide(p)) surZone++ })
  var reste = RAL.finPaddock - s
  if (equipages > 0 && assis >= surZone && reste > RALLYE.pretSec && s >= 30) { RAL.avantAvance = RAL.finPaddock; RAL.finPaddock = s + RALLYE.pretSec; reste = RALLYE.pretSec }
  // quelqu'un redescend pendant ce départ avancé (pour changer de voiture) : on rend le temps prévu, sinon la grille part sans lui
  else if (RAL.avantAvance && assis < surZone) { RAL.finPaddock = RAL.avantAvance; RAL.avantAvance = 0; reste = RAL.finPaddock - s }
  if (reste <= 60 && reste > 45 && !RAL.dits.m1) { RAL.dits.m1 = true; ralRadio(server, 'Départ dans une minute au bout de la côte nord. Tape /rallye pour venir choisir une voiture.') }
  // affichage : assis, où on en est ; à pied sur la zone, quoi faire. Court : le temps restant est déjà dans la barre du
  // haut (rspPaddock) et le mode d'emploi dans la bannière d'arrivée, à gauche, qu'une ligne plus longue couvrait (25/12)
  // À pied : ce qu'il reste à prendre. Une voiture sans personne, sinon un siège à côté d'un pilote (12 voitures au plus
  // sur la grille : au-delà de 12 joueurs, les suivants montent en équipiers), sinon la course se regarde d'ici.
  var libres = 0, sieges = 0
  RAL.voitures.forEach(q => { if (q.retiree) return; if (!q.membres.length) libres++; else sieges += Math.max(0, Math.min(RALLYE.equipageMax, RALLYE.modeles[q.modele].places) - q.membres.length) })
  var aPied = libres ? 'Choisis ta voiture' : sieges ? 'Monte à côté d\'un pilote' : 'Complet : regarde d\'ici'
  server.players.forEach(p => {
    if (!ralValide(p)) return
    var q = ralDe(p.username)
    if (q) {
      atheriaCineProteger(p, 3)
      atheriaHudAction(p, ralObjet(q), 'Équipage n° ' + q.n + ' · ' + (q.membres[0] == p.username && q.aPilote ? 'pilote' : 'équipier'), 'vert')
    } else if ((p.x - cx) * (p.x - cx) + (p.z - cz) * (p.z - cz) < RALLYE.rayonPaddock * RALLYE.rayonPaddock && s % 3 == 0) {
      atheriaHudAction(p, libres || sieges ? 'minecraft:oak_sign' : 'minecraft:spyglass', aPied, 'ambre')
    }
  })
  try { if (typeof rspPaddock === 'function') rspPaddock(ctx, s, reste) } catch (e) { if (s % 30 == 0) console.error('[Atheria rallye] spectacle du paddock : ' + e) }
  ralLots('paddock', ctx, s, reste)
  if (reste <= 0) ralVersGrille(ctx, s)
}

// ---------- grille ----------
function ralVersGrille(ctx, s) {
  var server = ctx.server
  ralPaddockEquipages(ctx)
  var equipages = []
  RAL.voitures.forEach(q => { if (q.retiree) return; if (q.membres.length) equipages.push(q); else ralRetirerVoiture(server, q) })
  server.runCommandSilent('execute in minecraft:overworld run kill @e[type=minecraft:text_display,tag=ral_etiq]')
  if (!equipages.length) {
    ralRadio(server, 'Personne sur la grille : pas de course ce soir.')
    ctx.terminer()
    return
  }
  ralCielClair(server)
  // la grille : les modèles les moins rapides devant (RALLYE.ordre), tirage au sort entre voitures du même modèle
  for (var i = equipages.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), tmp = equipages[i]; equipages[i] = equipages[j]; equipages[j] = tmp }
  equipages.forEach((q, k) => { q.grille = RALLYE.ordre.indexOf(q.modele) * 100 + k })
  equipages.sort((a, b) => a.grille - b.grille)
  // les cases libres d'abord, dans l'ordre ; une case gênée par un véhicule étranger ne sert que s'il n'en reste plus
  var cases = [], genees = []
  for (var n = 0; n < RALLYE.voituresMax; n++) (ralCaseLibre(server, n) ? cases : genees).push(n)
  cases = cases.concat(genees)
  equipages.forEach((q, rang) => {
    var k = cases[rang], v = ralV(server, q), c = ralCase(k)
    q.caseK = k; q.idx = c.i; q.idxAvant = c.i; q.sur = c.i
    if (v == null) return
    rmtsPlacer(v, c.x, c.y + 0.6, c.z, c.lacet)
    rmtsPortes(v, false)
    rmtsDemarrer(v)
    rmtsPhares(v, true)
    if (!q.aPilote) { var p = ralJoueur(server, q.membres[0]); if (p) rmtsAsseoir(v, p, 0) }
    // avec le spectacle, le film de la grille part tout de suite : la place est dite après lui, juste avant les feux
    if (typeof rspGrille !== 'function') ralBanniere(server, q, 'Équipage n° ' + q.n, 'Grille : ' + (rang + 1) + (rang ? 'e' : 're') + ' place sur ' + equipages.length + ', les moins rapides devant. Pilote : ' + q.membres[0] + '.')
  })
  RAL.phase = 'grille'
  RAL.nbGrille = equipages.length
  try { if (typeof rcompDegager === 'function') rcompDegager(server) } catch (e) { console.warn('[Atheria rallye] compagnons sur la grille : ' + e) }
  // le film de la grille dit quand la musique doit commencer (sur son titre) ; les feux et le départ suivent la musique
  var avant = RALLYE.introSansFilmMs
  try { if (typeof rspGrille === 'function') avant = rspGrille(ctx, equipages) || avant } catch (e) { console.error('[Atheria rallye] film de la grille : ' + e) }
  RAL.introMs = Date.now() + avant
  RAL.introDit = false
  ralLots('grille', ctx, equipages, avant)
  RAL.feux = 0
  ralRadio(server, equipages.length + (equipages.length > 1 ? ' équipages' : ' équipage') + ' sur la grille, les voitures les moins rapides devant. Départ dans quelques secondes.')
}

// Route sèche pour toute l'épreuve : sous la pluie les voitures glissent dans les épingles. Une tempête de cendres en
// cours est arrêtée par sa propre fin (pluie, air toxique au paddock), et le temps clair est tenu 30 minutes, la durée
// maximale de la course : « weather clear » seul ne garantit que 10 minutes.
function ralCielClair(server) {
  try { if (server.persistentData.getLong('atheria_tempete_fin') > Date.now() && typeof atheriaTempeteFin === 'function') atheriaTempeteFin(server) } catch (e) { console.error('[Atheria rallye] fin de la tempête : ' + e) }
  server.runCommandSilent('weather clear ' + RALLYE.courseMaxSec * 20)
}

// ---------- musique ----------
// Chaque joueur a la sienne (client_scripts/atheria_sons.js) : « rallye_intro » pendant le film de la grille, l'action
// au feu vert (« rallye_action », sans effet si l'introduction y arrive déjà), « rallye_arrivee » quand sa course finit,
// « rallye_podium » au début de la cérémonie (r = secondes jusqu'aux vainqueurs) puis « rallye_podium_fin ».
function ralMusique(p, moment, r) {
  try { p.sendData('atheria_musique', r === undefined ? { m: moment } : { m: moment, r: r }) } catch (e) { }
}
function ralMusiqueEquipage(server, q, moment) {
  q.membres.forEach(nom => { var p = ralJoueur(server, nom); if (p != null) ralMusique(p, moment) })
}
// à la connexion (atheria_live.js) : un équipier qui revient en pleine course retrouve la musique de la course
function ralMusiqueDe(p) {
  var q = ralDe(p.username)
  return q && !q.fini && RAL.phase == 'course' ? 'rallye_action' : 'rallye'
}

function ralGrille(ctx, s) {
  var server = ctx.server
  RAL.voitures.forEach(q => { if (!q.retiree && !q.abandon) ralTenir(ctx, q, ralV(server, q)) })
}

// Chaque tick de la grille : l'introduction de la musique, les 5 feux rouges sur ses temps, le vert là où l'action
// commence. Tout est compté à l'horloge depuis l'envoi de l'introduction, pas en ticks : un serveur qui ralentit ne
// décale pas le départ par rapport à la musique que les joueurs entendent.
function ralGrilleTick(server) {
  var ms = Date.now() - RAL.introMs
  if (ms < 0) return
  if (!RAL.introDit) {
    // envoi en retard (scripts rechargés pendant la grille, serveur figé) : l'horloge repart de l'envoi, pour que les feux
    // et le feu vert restent sur la musique que les joueurs entendent (banc 23/12 : 4,2 s de retard après un /reload)
    if (ms > 400) { RAL.introMs = Date.now(); ms = 0 }
    RAL.introDit = true
    RAL.voitures.forEach(q => { if (!q.retiree && !q.abandon) ralMusiqueEquipage(server, q, 'rallye_intro') })
    // ceux qui regardent le départ à pied l'entendent aussi, jusqu'à ce que les voitures soient parties
    var c = ralPoint(RALLYE.grilleIdx + 30, 0), r2 = (RALLYE.rayonPaddock + 20) * (RALLYE.rayonPaddock + 20)
    RAL.aPied = []
    server.players.forEach(p => {
      if (!ralValide(p) || ralDe(p.username) || (p.x - c.x) * (p.x - c.x) + (p.z - c.z) * (p.z - c.z) > r2) return
      RAL.aPied.push('' + p.username)
      ralMusique(p, 'rallye_intro')
    })
  }
  var n = 0
  RALLYE.feuxMs.forEach(t => { if (ms >= t) n++ })
  if (n > RAL.feux && ms < RALLYE.vertMs) {
    RAL.feux = n
    try {
      if (typeof rspCompte === 'function') rspCompte(server, n)
      else if (n >= 3) RAL.voitures.forEach(q => { if (!q.retiree && !q.abandon) ralBanniere(server, q, String(6 - n), 'Moteurs !') })
    } catch (e) { console.error('[Atheria rallye] feux : ' + e) }
    ralLots('compte', server, n)
  }
  if (ms >= RALLYE.vertMs) ralDepart(server)
}

function ralDepart(server) {
  RAL.phase = 'course'
  RAL.tickDepart = server.tickCount
  // La consigne de départ, en ligne du bas : la bannière « Partez ! » attendait son tour dans la file des bannières et
  // s'affichait 22 s trop tard. Le mot « Partez » est donné par les feux à l'écran (rspFeuxHud). Le nom de la porte
  // vient de la liste des portes du tracé. Le lot « grille » tient la ligne 5 s (la ligne du chrono la remplace sinon).
  RAL.consigneDepart = 'Première porte : ' + RALLYE.portes[Math.min(ralTrace().portes.length - 1, 1)] + '. Clic droit pour lancer un bonus.'
  RAL.voitures.forEach(q => {
    if (q.retiree || q.abandon) return
    q.gel = 0
    ralMusiqueEquipage(server, q, 'rallye_action')
    ralEnLigne(server, q).forEach(p => {
      ralSoigner(p)
      if (typeof rspDepart === 'function') atheriaHudAction(p, ralObjet(q), RAL.consigneDepart, 'vert')
      else atheriaHudBanniere(p, 'evenement', 'Rallye de la RN1', 'Partez !', RAL.consigneDepart)
      ralSon(server, p, 'minecraft:block.note_block.pling', 1, 1.6)
    })
  })
  try { if (typeof rspDepart === 'function') rspDepart(server) } catch (e) { console.error('[Atheria rallye] départ : ' + e) }
  ralLots('depart', server)
}

// ---------- équipages tenus en ordre (grille et course) ----------
// Renvoie les membres en ligne. Chacun à sa place : le pilote au volant, les équipiers sur un autre siège.
function ralTenir(ctx, q, v) {
  var server = ctx.server, enLigne = ralEnLigne(server, q)
  // protégés ici, avant tout retour : un équipage arrivé n'a plus de voiture et attendait les autres sans protection
  // (essai du 21/12 : arrivés tués à Coconi par un dinosaure et une bande de Coupeurs)
  // tout membre connecté, même encore retenu par l'arrivée protégée de sa connexion : sans ça, un joueur qui n'a pas
  // passé le contrôle de Rayek et revient en pleine course était renvoyé au hameau par les zones de l'histoire dans
  // l'instant entre sa libération et la seconde suivante (essai du 23/12)
  q.membres.forEach(nom => { var m = ralJoueur(server, nom); if (m != null) atheriaCineProteger(m, 3) })
  if (!enLigne.length) {
    // un équipage arrivé garde son classement même s'il se déconnecte ensuite
    if (q.fini) return enLigne
    q.vide = (q.vide || 0) + 1
    if (q.vide >= RALLYE.absenceSec) ralAbandon(server, q, 'absent')
    return enLigne
  }
  q.vide = 0
  var pilote = ralJoueur(server, q.membres[0])
  if (!ralValide(pilote)) {
    q.sansPilote = (q.sansPilote || 0) + 1
    if (q.sansPilote >= RALLYE.relaisSec) {
      var nouveau = enLigne[0].username, ancien = q.membres[0]
      q.membres = [nouveau].concat(q.membres.filter(n => n != nouveau))
      q.sansPilote = 0
      ralBanniere(server, q, nouveau + ' prend le volant', ancien + ' n\'est plus là. Il retrouvera une place d\'équipier s\'il revient.')
    }
  } else q.sansPilote = 0
  if (v == null) return enLigne
  var sieges = rmtsSieges(v)
  sieges.forEach(rmtsLibererSiege)
  q.membres.forEach((nom, k) => {
    var p = ralJoueur(server, nom)
    if (!ralValide(p)) return
    if (q.rangee) return
    var place = rmtsPlace(v, p)
    if (k == 0 ? place == 0 : place > 0) return
    var dx = p.x - v.position.x, dz = p.z - v.position.z
    // loin (reconnexion) : amené à la voiture, assis à la seconde suivante. Jusqu'à 48 blocs il est assis tout de suite :
    // à 10 blocs, un équipier descendu à pleine vitesse n'était jamais remis à bord tant que la voiture roulait (elle
    // fait plus de 20 blocs par seconde ; essai du 23/12)
    if (dx * dx + dz * dz > 2304) { p.teleportTo(v.position.x, v.position.y + 1.5, v.position.z); return }
    var but = 0
    if (k > 0) { but = -1; for (var j = 1; j < sieges.length; j++) if (sieges[j].rider == null) { but = j; break } }
    if (but < 0) return
    rmtsAsseoir(v, p, but)
    if (RAL.phase == 'course' && !q.fini) atheriaHudAction(p, 'minecraft:barrier', 'On reste à bord pendant la course. Pour arrêter : /rallye abandon', 'ambre')
  })
  return enLigne
}

// ---------- course : chaque tick ----------
function ralProgres(q, v) {
  var t = ralTrace(), px = v.position.x, pz = v.position.z
  var a = Math.max(0, q.idx - 15), b = Math.min(t.n - 1, q.idx + 90), mieux = q.idx, d2 = 1e18
  for (var i = a; i <= b; i++) { var dx = t.x[i] - px, dz = t.z[i] - pz, d = dx * dx + dz * dz; if (d < d2) { d2 = d; mieux = i } }
  q.ecart = Math.sqrt(d2)
  if (q.ecart <= RALLYE.horsDist) q.idx = mieux
}

function ralTick(server, tick) {
  var t = ralTrace()
  for (var n = 0; n < RAL.voitures.length; n++) {
    var q = RAL.voitures[n]
    if (q.retiree || q.abandon) continue
    var v = ralV(server, q)
    if (v == null) continue
    rmtsEntretien(v, tick)
    if (RAL.phase != 'course' || q.fini || q.gel > 0 || q.sansPilote > 0 || q.vide > 0) {
      // Sur la grille, seul le frein à main tient la voiture : le pied du pilote reste lu (lot « pilote », départ canon), et
      // le moteur monte dans les tours. Remis à zéro chaque tick, il était perdu : le jeu du joueur n'envoie son pied qu'au
      // moment où il appuie, et celui qui appuyait avant le vert restait sur place jusqu'à relâcher et rappuyer (banc 27/12).
      // De même pendant les 2 s qui suivent une remise sur la route (q.gel) : le pilote garde le pied, la voiture repart seule.
      if (RAL.phase == 'grille' || (RAL.phase == 'course' && q.gel > 0 && !q.fini && !q.sansPilote && !q.vide)) {
        if (RAL.phase == 'grille' && typeof rpiGaz === 'function') rpiGaz(q, v)
        rmtsTenir(v)
      } else rmtsImmobiliser(v)
      if (q.gel > 0) q.gel--
      continue
    }
    rmtsFreinMain(v, false)
    rmtsBoite(v, q.boite)
    if (tick % 20 == q.n % 20) rmtsDemarrer(v)
    var m = RALLYE.modeles[q.modele], plafond = m.plafond
    if (typeof ralBonusVoiture === 'function') plafond = ralBonusVoiture(server, q, v, tick, plafond)
    if (typeof rpiVoiture === 'function') plafond = rpiVoiture(server, q, v, tick, plafond)   // lot « pilote » : aspiration, plaques turbo, rattrapage
    // Les moteurs d'origine n'ont pas tous la même allonge : l'aide prolonge chacun jusqu'à sa vitesse de pointe, à partir
    // de « aideDes » (en dessous, c'est le moteur seul, par les roues) et seulement en ligne droite. Braquée, une voiture
    // qui accélère fort part tout droit (le mod fait glisser selon l'accélération : avec l'aide en virage, ou avec les
    // moteurs de la Valkyrie et de l'Evija, les voitures sortaient dans la descente vers Coconi, essais du 21/12). En
    // virage, aucune voiture ne gagne donc plus de « antiDerive » blocs par seconde chaque seconde.
    var braque = Math.abs(v.rudderInputVar.currentValue) * (m.volant || 1), vit = rmtsVitesse(v), mo = rmtsMoteur(v), gain = (vit - (q.vitAv || 0)) * 20
    // pied au plancher, en marche avant, sans frein : en marche arrière, l'aide poussait contre le pilote qui se dégageait
    var frein = rmtsVar(v, 'brake').currentValue, pied = mo != null && mo.running && mo.currentGearVar.currentValue > 0 && v.throttleVar.currentValue > 0.5 && frein < 0.1
    var pousse = 0
    if (pied) {
      // en dessous de 5 blocs par seconde, même braquée à fond, une voiture ne glisse pas
      if (vit < RALLYE.lanceVit && (vit < 5 || braque < 35)) pousse = RALLYE.lance - Math.max(0, gain)
      if (m.aide && braque < 10 && vit >= (m.aideDes || 0)) pousse = Math.max(pousse, m.aide)
    }
    if (pousse > 0) rmtsPousser(v, pousse, plafond)
    if (braque > 15 && vit > 8 && q.vitAv && vit > q.vitAv + RALLYE.antiDerive / 20) v.motion.scale((q.vitAv + RALLYE.antiDerive / 20) / vit)
    if (frein > 0.1 && vit > 1) rmtsFreiner(v, RALLYE.freinage)
    q.vitAv = rmtsVitesse(v)
    rmtsBrider(v, plafond)
    if ((tick + q.n) % 2 == 0) {
      ralProgres(q, v)
      while (q.porte < t.portes.length - 2 && q.idx >= t.portes[q.porte + 1]) { q.porte++; ralPorte(server, q, tick) }
      if (q.idx >= t.arrivee) ralArrivee(server, q, tick)
    }
  }
}

function ralPorte(server, q, tick) {
  var temps = (tick - RAL.tickDepart) / 20, nom = RALLYE.portes[q.porte]
  ralEnLigne(server, q).forEach(p => { atheriaHudAction(p, ralObjet(q), 'Porte ' + q.porte + ' sur 4 : ' + nom + ' (' + ralChrono(temps) + ')', 'vert', q.porte / 4); ralSon(server, p, 'minecraft:entity.experience_orb.pickup', 0.8, 1.2) })
  if (!RAL.premiers[q.porte]) {
    RAL.premiers[q.porte] = q.n
    ralRadio(server, 'L\'équipage n° ' + q.n + ' (' + q.membres.join(', ') + ') passe en tête à ' + nom + ' en ' + ralChrono(temps) + '.')
  }
  try { if (typeof rspPorte === 'function') rspPorte(server, q) } catch (e) { console.error('[Atheria rallye] passage de porte : ' + e) }
  ralLots('porte', server, q, tick)
}

function ralArrivee(server, q, tick) {
  var temps = (tick - RAL.tickDepart) / 20
  q.fini = Math.max(1, Math.round(temps * 10) / 10)
  q.place = ++RAL.arrivees
  q.tFini = RAL.s
  if (!RAL.premierFini) RAL.premierFini = RAL.s
  ralMusiqueEquipage(server, q, 'rallye_arrivee')
  console.info('[Atheria rallye] n° ' + q.n + ' ' + q.modele + ' arrivé ' + q.place + 'e en ' + q.fini + ' s, ' + (q.remises || 0) + ' remises : ' + q.membres.join(', '))
  var rang = q.place == 1 ? 'Vainqueurs !' : q.place + 'e place'
  ralEnLigne(server, q).forEach(p => {
    atheriaHudBanniere(p, 'quete', 'Rallye de la RN1', q.membres.length > 1 ? rang : (q.place == 1 ? 'Vainqueur !' : rang), 'Plateau du sud en ' + ralChrono(temps) + '.')
    ralSon(server, p, q.place == 1 ? 'minecraft:ui.toast.challenge_complete' : 'minecraft:entity.player.levelup', 1, 1)
  })
  ralRadio(server, 'L\'équipage n° ' + q.n + ' (' + q.membres.join(', ') + ') franchit la ligne, ' + (q.place == 1 ? 'premier' : q.place + 'e') + ', en ' + ralChrono(temps) + '.' +
    (q.place == 1 ? ' Les autres ont ' + Math.round(RALLYE.apresPremierSec / 60) + ' minutes pour finir.' : ''))
  var c = ralPoint(q.idx, 0)
  server.runCommandSilent('execute in minecraft:overworld run summon minecraft:firework_rocket ' + c.x.toFixed(1) + ' ' + (c.y + 3) + ' ' + c.z.toFixed(1) +
    ' {LifeTime:22,FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:1,explosions:[{shape:"large_ball",has_twinkle:1b,colors:[I;16766720,16777215],fade_colors:[I;16711680]}]}}}}')
  try { if (typeof rspArrivee === 'function') rspArrivee(server, q) } catch (e) { console.error('[Atheria rallye] arrivée : ' + e) }
  ralLots('arrivee', server, q, tick)
}

// Un équipage arrivé descend. Le spectacle l'amène devant le podium ; sa voiture est retirée, sauf celles des 3 premiers,
// garées devant le podium (elles restent tenues à l'arrêt par ralTick et partent à la fin avec les autres).
function ralRanger(server, q, enLigne) {
  q.rangee = true
  enLigne.forEach(p => { rmtsFaireDescendre(p); try { if (typeof ralBonusNettoyer === 'function') ralBonusNettoyer(p) } catch (e) { } })
  var garee = false
  try { if (q.fini && typeof rspGarer === 'function') garee = rspGarer(server, q, ralV(server, q), enLigne) } catch (e) { console.error('[Atheria rallye] voiture au podium : ' + e) }
  if (!garee) ralRetirerVoiture(server, q)
}

// ---------- remise sur la route, abandon ----------
function ralLibre(server, q, i) {
  var c = ralPoint(i, 0), libre = true
  RAL.voitures.forEach(o => {
    if (o == q || o.retiree || o.abandon) return
    var v = ralV(server, o)
    if (v != null && (v.position.x - c.x) * (v.position.x - c.x) + (v.position.z - c.z) * (v.position.z - c.z) < 49) libre = false
  })
  return libre
}

// raison : hors (sorti du parcours), sens (mauvais sens), bloque (coincé), demande (/rallye remettre)
function ralRemettre(server, q, raison) {
  var v = ralV(server, q), t = ralTrace()
  if (v == null) return false
  var avant = raison == 'bloque' || raison == 'demande'
  var i = avant && q.ecart <= RALLYE.horsDist ? q.idx : q.sur
  i = Math.max(RALLYE.grilleIdx, Math.min(t.arrivee - 5, i + (avant ? 3 : -3)))
  for (var k = 0; k < 12 && !ralLibre(server, q, i); k++) i = Math.max(RALLYE.grilleIdx, Math.min(t.arrivee - 5, i + (avant ? 8 : -8)))
  // dans l'axe de la ligne de conduite, au péage de Bacar sur cette ligne même : le tracé brut y fait un écart, une voiture
  // remise entre les cabines se retrouvait en travers contre l'îlot et y restait 6 s de plus (banc, 25/12)
  var c = ralPoint(i, 0), av = Math.max(0, i - 3), ap = Math.min(t.n - 1, i + 3)
  if (i >= RALLYE.peage.de && i <= RALLYE.peage.a) { c.x = t.gx[i]; c.z = t.gz[i] }
  rmtsPlacer(v, c.x, c.y + 0.6, c.z, Math.atan2(t.gx[ap] - t.gx[av], t.gz[ap] - t.gz[av]) * 180 / Math.PI)
  q.idx = i; q.idxAvant = i; q.sur = i; q.ecart = 0
  q.hors = 0; q.sens = 0; q.immobile = 0; q.pousse = 0
  q.gel = raison == 'demande' ? 60 : 30
  q.remises = (q.remises || 0) + 1
  console.info('[Atheria rallye] n° ' + q.n + ' ' + q.modele + ' remis sur la route (' + raison + ') au point ' + i + ', ' + Math.round(c.x) + ' ' + c.y + ' ' + Math.round(c.z))
  var texte = raison == 'hors' ? 'Sorti du parcours : la voiture est remise sur la route.' : raison == 'sens' ? 'Mauvais sens : la voiture est remise dans l\'axe.' : 'Voiture remise sur la route.'
  ralEnLigne(server, q).forEach(p => atheriaHudAction(p, ralObjet(q), texte, 'ambre'))
  return true
}

function ralAbandon(server, q, raison) {
  if (q.abandon) return
  q.abandon = true
  q.raison = raison
  var membres = q.membres.slice()
  if (!q.fini) ralMusiqueEquipage(server, q, 'rallye_arrivee')
  try { if (typeof rspBarreRetirer === 'function') rspBarreRetirer(server, q) } catch (e) { }
  ralLots('abandon', server, q)
  ralRetirerVoiture(server, q)
  console.info('[Atheria rallye] n° ' + q.n + ' retiré de la course (' + raison + ')' + (q.px != null ? ' en ' + q.px + ' ' + q.pz : '') + ' : ' + membres.join(', '))
  q.abandon = true
  membres.forEach(nom => {
    var p = ralJoueur(server, nom)
    if (p == null) return
    ralSortir(p)
    atheriaHudBanniere(p, 'fin', 'Rallye de la RN1', 'Course arrêtée',
      raison == 'immobile' ? 'La voiture est restée à l\'arrêt trop longtemps. Tu es revenu à ton point de départ.' : 'Ton équipage a quitté la course. Tu es revenu à ton point de départ.')
  })
  if (RAL.phase == 'course') ralRadio(server, 'L\'équipage n° ' + q.n + ' (' + membres.join(', ') + ') quitte la course.')
}

// ---------- course : chaque seconde ----------
function ralRangs() {
  var l = RAL.voitures.filter(q => !q.retiree || q.fini)
  l = l.filter(q => !q.abandon)
  l.sort((a, b) => (a.fini ? a.place : 1000 - b.idx / 100000) - (b.fini ? b.place : 1000 - a.idx / 100000) || (a.fini || b.fini ? 0 : b.idx - a.idx))
  return l
}

function ralCourse(ctx, s) {
  // le chrono suit les ticks, comme les temps officiels : les secondes de la soirée suivent l'horloge, et une seconde
  // sautée ou vue deux fois se voyait à l'écran (0 min 03, 0 min 05, 0 min 05 ; essai du 23/12)
  var server = ctx.server, t = ralTrace(), temps = Math.floor((server.tickCount - RAL.tickDepart) / 20)
  // les voitures sont parties : la musique s'arrête pour ceux qui regardaient le départ à pied
  if (RAL.aPied && temps >= 12) {
    RAL.aPied.forEach(nom => { var p = ralJoueur(server, nom); if (p != null && !ralDe(nom)) ralMusique(p, 'rallye_arrivee') })
    RAL.aPied = null
  }
  var rangs = ralRangs(), enCourse = 0, parId = {}
  // classement : les arrivés par ordre d'arrivée, puis les autres par avancée
  rangs.sort((a, b) => {
    if (a.fini && b.fini) return a.place - b.place
    if (a.fini) return -1
    if (b.fini) return 1
    return b.idx - a.idx
  })
  rangs.forEach((q, k) => { q.rang = k + 1 })
  try { if (typeof rspCourse === 'function') rspCourse(ctx, s, rangs) } catch (e) { if (s % 30 == 0) console.error('[Atheria rallye] spectacle de la course : ' + e) }
  // Tête de course : la première voiture encore en course, tant que personne n'est arrivé. Elle ne change que si une autre
  // la dépasse de 6 points du tracé : deux voitures roue dans roue ne se la renvoient pas à chaque seconde.
  var tete = RAL.arrivees ? null : (rangs.find(q => !q.fini) || null)
  var tenante = RAL.tete ? rangs.find(q => q.n == RAL.tete && !q.fini) : null
  if (tete && tenante && tete != tenante && tete.idx - tenante.idx < 6) tete = tenante
  if ((tete ? tete.n : 0) != (RAL.tete || 0)) {
    var avantTete = RAL.tete || 0
    RAL.tete = tete ? tete.n : 0
    ralLots('tete', server, tete, avantTete)   // tete : équipage ou null ; avantTete : n° de l'ancienne tête, 0 au départ
  }
  if (tete && !RAL.dernierKm && t.s[t.arrivee] - t.s[Math.min(t.arrivee, tete.idx)] <= 1000) { RAL.dernierKm = true; ralLots('dernierKm', server, tete) }
  ralLots('course', ctx, s, rangs)
  RAL.voitures.forEach(q => { if (!q.retiree && !q.abandon) parId[q.id] = q })
  RAL.voitures.forEach(q => {
    if (q.abandon || (q.retiree && !q.fini)) return
    var v = q.retiree ? null : ralV(server, q)
    var enLigne = ralTenir(ctx, q, v)
    if (q.abandon) return
    if (q.fini) {
      // arrivé : la voiture s'arrête, puis elle est retirée et l'équipage reste sur place, à pied, pour voir les autres
      if (!q.rangee && s - q.tFini >= 6) ralRanger(server, q, enLigne)
      return
    }
    enCourse++
    if (v == null) {
      // voiture introuvable alors que l'équipage est là : une autre est posée à son dernier point sûr
      if (enLigne.length) {
        q.perdue = (q.perdue || 0) + 1
        if (q.perdue >= 3) {
          var c = ralPoint(q.sur, 0)
          try { q.id = null; rmtsBalayer(server, ralGarder()); var nv = rmtsPoser(server, q.modele, q.sub, c.x, c.y + 0.6, c.z, c.lacet, ralPack(q.modele)); q.id = rmtsId(nv); RAL_V[q.n] = nv; rmtsDemarrer(nv); q.gel = 40; q.perdue = 0 } catch (e) { console.error('[Atheria rallye] voiture de secours : ' + e) }
        }
      }
      return
    }
    q.perdue = 0
    q.px = Math.floor(v.position.x); q.pz = Math.floor(v.position.z)
    if ((s + q.n) % 5 == 0) rmtsNoterPos(server, q.id, q.px, q.pz)
    var alerte = null
    // équipage déconnecté (q.vide) : la voiture attend à l'arrêt. Sans cette exception, la règle « immobile » le retirait
    // de la course au bout de 60 s, bien avant le délai d'absence (essai du 23/12)
    if (q.gel <= 0 && !q.sansPilote && !q.vide) {
      var vit = rmtsVitesse(v), cap = rmtsCap(v), face = cap.x * t.dx[q.idx] + cap.z * t.dz[q.idx]
      if (q.ecart < 4 && vit > 3 && face > 0.3) q.sur = q.idx
      // tombée sous la route (pont, ravin) ou moteur sous l'eau : elle n'en remontera pas, la remise vient en 3 s au lieu de 5
      var perdue = t.y[q.idx] - v.position.y > 4 || rmtsNoyee(v)
      if (q.ecart > RALLYE.horsDist || perdue) {
        q.hors += perdue ? 2 : 1
        if (q.hors >= RALLYE.horsSec) ralRemettre(server, q, 'hors')
        else if (perdue) alerte = 'Tombé de la route : la voiture va être remise dessus.'
        else if (q.hors >= 2) alerte = 'Hors du parcours : reviens sur la route (' + (RALLYE.horsSec - q.hors) + ' s)'
      } else q.hors = 0
      if ((face < -0.3 && vit > 2) || q.idx < q.idxAvant - 1) {
        q.sens++
        if (q.sens >= RALLYE.sensSec) ralRemettre(server, q, 'sens')
        else if (q.sens >= RALLYE.sensAlerte) alerte = 'Mauvais sens : fais demi-tour (' + (RALLYE.sensSec - q.sens) + ' s)'
      } else if (q.sens > 0) q.sens--
      q.idxAvant = q.idx
      if (vit < 1) {
        q.immobile++
        if (v.throttleVar.currentValue > 0.2) q.pousse++; else q.pousse = 0
        if (q.pousse >= RALLYE.bloqueSec) ralRemettre(server, q, 'bloque')
        else if (q.immobile >= RALLYE.immobileSec) { ralAbandon(server, q, 'immobile'); return }
        else if (q.immobile >= RALLYE.immobileAlerte) alerte = 'Roule, ou l\'équipage est retiré de la course dans ' + (RALLYE.immobileSec - q.immobile) + ' s'
      } else { q.immobile = 0; q.pousse = 0 }
    }
    // affichage
    var suivante = Math.min(t.portes.length - 1, q.porte + 1), dist = Math.max(0, Math.round((t.s[t.portes[suivante]] - t.s[q.idx]) / 10) * 10)
    var bonus = typeof ralBonusTexte === 'function' ? ralBonusTexte(q) : ''
    var ligne = q.rang + (q.rang == 1 ? 'er' : 'e') + ' sur ' + rangs.length + ' · ' + RALLYE.portes[suivante] + ' à ' + dist + ' m · ' + ralChrono(temps) + (bonus ? ' · ' + bonus : '')
    // avec le spectacle, la place, la prochaine porte et l'avancée sont dans la barre du haut : la ligne du bas ne garde
    // que le chrono et les bonus (jamais deux fois la même information à l'écran)
    var barre = false
    try { if (typeof rspBarre === 'function') barre = rspBarre(server, q, rangs.length, RALLYE.portes[suivante], dist, !!alerte) } catch (e) { if (s % 30 == 0) console.error('[Atheria rallye] barre : ' + e) }
    if (barre) ligne = ralChrono(temps) + (bonus ? ' · ' + bonus : '')
    // avec l'écran du lot « pilote », le chrono et la réserve de bonus y sont aussi : la ligne du bas ne sert plus qu'aux alertes
    if (typeof rpiActif === 'function' && rpiActif()) ligne = ''
    if (alerte || ligne) enLigne.forEach(p => atheriaHudAction(p, ralObjet(q), alerte || ligne, alerte ? 'rouge' : '', barre ? null : q.idx / t.n))
    ralGuide(server, q, enLigne)
    // ce qui attend plus loin est posé à l'approche du premier qui passe
    for (var g = 1; g < t.portes.length; g++) {
      var ig = g == t.portes.length - 1 ? t.arrivee : t.portes[g]
      if (ig - q.idx < 150 && ig - q.idx > -20) {
        ralArche(server, ig, g == t.portes.length - 1)
        try { if (typeof rspPublic === 'function') rspPublic(server, g, ig) } catch (e) { if (s % 30 == 0) console.error('[Atheria rallye] public : ' + e) }
        if (RALLYE.embuscades.indexOf(g) >= 0 && !RAL.embusques[g] && ig - q.idx < 110) { RAL.embusques[g] = true; ralEmbuscade(server, g) }
      }
    }
  })
  // personne d'autre dans une voiture de course
  server.players.forEach(p => {
    var sg = rmtsSiegeDe(p)
    if (sg == null) return
    var q = parId[rmtsId(sg.vehicleOn)]
    if (q && q.membres.indexOf(p.username) < 0) { rmtsFaireDescendre(p); atheriaHudAction(p, 'minecraft:barrier', 'Cette voiture est en course.', 'rouge') }
  })
  try { if (typeof ralBonusSeconde === 'function') ralBonusSeconde(server, s) } catch (e) { console.error('[Atheria rallye] bonus : ' + e) }
  var reste = RAL.premierFini ? RALLYE.apresPremierSec - (s - RAL.premierFini) : 9999
  // rappels à 60, 30 et 10 s : chacun une seule fois, même si sa seconde exacte est sautée
  var palier = reste <= 10 ? 10 : reste <= 30 ? 30 : reste <= 60 ? 60 : 0
  if (RAL.premierFini && palier && RAL.dits.fin != palier && enCourse) {
    RAL.dits.fin = palier
    RAL.voitures.forEach(q => { if (!q.fini && !q.abandon && !q.retiree) ralBanniere(server, q, 'Plus que ' + palier + ' s', 'La course s\'arrête ' + Math.round(RALLYE.apresPremierSec / 60) + ' minutes après le premier arrivé.', 'info') })
  }
  var dernier = RAL.voitures.reduce((m, q) => q.tFini ? Math.max(m, q.tFini) : m, 0)
  if ((!enCourse && s - dernier >= RALLYE.avantPodiumSec) || reste <= 0 || temps >= RALLYE.courseMaxSec) ralFinCourse(ctx, s)
}

function ralFinCourse(ctx, s) {
  var server = ctx.server, t = ralTrace()
  var l = RAL.voitures.filter(q => (q.fini || !q.retiree) && q.membres.length && q.raison != 'absent')
  l.sort((a, b) => {
    if (a.fini && b.fini) return a.place - b.place
    if (a.fini) return -1
    if (b.fini) return 1
    return b.idx - a.idx
  })
  var podium = []
  l.forEach((q, k) => {
    var points = q.fini ? 1000 - 20 * k : Math.max(50, Math.round(800 * q.idx / t.n))
    q.membres.forEach(nom => ctx.fixerScore(nom, points))
    if (k < 3 && (q.fini || q.idx > RALLYE.grilleIdx + 200)) podium.push(q.membres.slice())
    // ceux qui roulent encore s'arrêtent là
    if (!q.fini && !q.abandon) { q.gel = 99999; ralMusiqueEquipage(server, q, 'rallye_arrivee') }
  })
  ctx.d.podium = podium
  RAL.phase = 'podium'
  RAL.tPodium = s
  // le film du podium : s'il dure plus longtemps que la pause prévue, on l'attend (plus trois secondes)
  var ceremonie = 0
  try { if (typeof rspPodium === 'function') ceremonie = rspPodium(ctx, l) } catch (e) { console.error('[Atheria rallye] podium : ' + e) }
  ralLots('podium', ctx, l)
  RAL.podiumSec = Math.max(RALLYE.podiumSec, Math.ceil(ceremonie + 2))
  // sans cérémonie (spectacle absent ou en panne), chacun lit au moins son résultat
  if (!ceremonie) l.forEach((q, k) => {
    var texte = q.fini ? (k + 1) + (k ? 'e' : 'er') + ' en ' + ralChrono(q.fini) : (k + 1) + 'e, arrêté à ' + Math.round(t.s[q.idx] / 100) / 10 + ' km sur ' + Math.round(t.s[t.n - 1] / 100) / 10
    if (!q.abandon) ralBanniere(server, q, k == 0 && q.fini ? 'Victoire' : 'Course terminée', 'Équipage n° ' + q.n + ' : ' + texte + '. Retour à ton point de départ dans ' + RAL.podiumSec + ' s.', k == 0 ? 'quete' : 'fin')
  })
}

// ---------- remise à zéro ----------
// Tout ce que le rallye a posé ou changé disparaît : voitures, étiquettes, arches, caisses, infectés, passages ouverts,
// objets de bonus, protections. Chaque joueur retrouve l'endroit où il était. Peut être appelée deux fois sans dégât.
function ralRaz(server) {
  try { if (typeof ralBonusFin === 'function') ralBonusFin(server) } catch (e) { console.error('[Atheria rallye] fin des bonus : ' + e) }
  try { if (typeof rspFin === 'function') rspFin(server) } catch (e) { console.error('[Atheria rallye] fin du spectacle : ' + e) }
  ralLots('fin', server)
  ;(RAL.voitures || []).forEach(q => {
    try {
      q.membres.forEach(nom => { var p = ralJoueur(server, nom); if (p) rmtsFaireDescendre(p) })
      if (!q.retiree) ralRetirerVoiture(server, q)
    } catch (e) { console.error('[Atheria rallye] retrait de la voiture ' + q.n + ' : ' + e) }
  })
  try { rmtsPurger(server) } catch (e) { console.error('[Atheria rallye] purge : ' + e) }
  server.players.forEach(p => { try { ralSortir(p) } catch (e) { console.error('[Atheria rallye] sortie de ' + p.username + ' : ' + e) } })
  // retrait direct, pas « kill » : tués, les spectateurs et les infectés des portes restés dans un chunk chargé mais à
  // l'arrêt (loin de tout joueur) gardaient leur corps, et tombaient devant le premier joueur qui passait (essai du 23/12)
  if (RAL.marque) server.overworld().getEntities().forEach(e => { if (e.tags.contains(RAL.marque)) e.discard() })
  server.runCommandSilent('execute in minecraft:overworld run kill @e[type=minecraft:text_display,tag=ral_etiq]')
  ralRefermer(server)
  var a = ralPoint(0, 0), b = ralPoint(RALLYE.grilleIdx + RALLYE.grillePas * 7, 0)
  server.runCommandSilent('execute in minecraft:overworld run forceload remove ' + Math.floor(Math.min(a.x, b.x)) + ' ' + Math.floor(Math.min(a.z, b.z)) + ' ' + Math.floor(Math.max(a.x, b.x)) + ' ' + Math.floor(Math.max(a.z, b.z)))
  rmtsReglages(false)
  RAL = { on: false }
  RAL_V = {}
}

atheriaLiveDeclarer('rallye', {
  titre: 'Le rallye de la RN1',
  radio: 'semaine',
  annonce: 'Ce soir, grand tour de l\'île : la côte nord, Longoni, la côte est et la route du sud. La PAF prête les voitures : seul ou en équipage, avec bonus et pièges.',
  rappel: 'Rendez-vous au bout de la côte nord, ou tape /rallye pour y être conduit. Tu retrouveras ta place après la course.',
  consigne: 'Le paddock est ouvert au bout de la côte nord : monte dans la voiture de ton choix. Tape /rallye pour y être conduit.',
  dureeMin: 50,
  objets: [['atheria:pieces_vehicule', 2], ['atheria:bidon_essence', 1]],
  titreGagnant: ['roi_rn1', 'Roi de la RN1'],
  surPlace: (ctx, p) => ctx.inscrit(p),
  musiqueDe: p => ralMusiqueDe(p),
  podium: ctx => ctx.d.podium || null,
  debut: ctx => {
    var server = ctx.server
    RAL = ralNeuf(ctx.marque)
    RAL_V = {}
    rmtsReglages(true)
    // la grille reste chargée même si personne n'y est encore
    var a = ralPoint(0, 0), b = ralPoint(RALLYE.grilleIdx + RALLYE.grillePas * 7, 0)
    var o = [Math.floor(Math.min(a.x, b.x)), 0, Math.floor(Math.min(a.z, b.z)), Math.floor(Math.max(a.x, b.x)), 0, Math.floor(Math.max(a.z, b.z))]
    ralCharger(server, o, true)
    ralCielClair(server)
    ralOuvrir(server)
    rmtsBalayer(server)   // voitures d'une épreuve coupée net, restées sur la carte
    RALLYE.ordre.forEach(modele => ralPoserVoiture(server, modele))
    try { if (typeof rspDebut === 'function') rspDebut(ctx) } catch (e) { console.error('[Atheria rallye] décor du départ : ' + e) }
    ralLots('debut', ctx)
    ralArche(server, RALLYE.grilleIdx + RALLYE.grillePas * 6, true)   // sans effet si le portique du spectacle est déjà posé
    try { if (typeof ralBonusDebut === 'function') ralBonusDebut(server) } catch (e) { console.error('[Atheria rallye] début des bonus : ' + e) }
    ctx.d.s = RAL
  },
  seconde: (ctx, s) => {
    if (!RAL.on) {
      // scripts rechargés en pleine épreuve : on reprend où on en était
      if (!ctx.d.s || !ctx.d.s.on) return
      RAL = ctx.d.s
      RAL_V = {}
      console.info('[Atheria rallye] reprise après rechargement des scripts, phase ' + RAL.phase)
    }
    RAL.s = s
    if (RAL.phase == 'paddock') ralPaddock(ctx, s)
    else if (RAL.phase == 'grille') ralGrille(ctx, s)
    else if (RAL.phase == 'course') ralCourse(ctx, s)
    else if (RAL.phase == 'podium') {
      RAL.voitures.forEach(q => { if (!q.abandon && (q.fini || !q.retiree || q.cer)) ralEnLigne(ctx.server, q).forEach(p => atheriaCineProteger(p, 3)) })
      try { if (typeof rspPodiumSeconde === 'function') rspPodiumSeconde(ctx, s) } catch (e) { if (s % 10 == 0) console.error('[Atheria rallye] podium : ' + e) }
      if (s - RAL.tPodium >= (RAL.podiumSec || RALLYE.podiumSec)) ctx.terminer()
    }
    if (RAL.on) ralLots('seconde', ctx, s)
    ctx.d.s = RAL
  },
  fin: ctx => {
    if (!RAL.on && ctx.d.s && ctx.d.s.on) { RAL = ctx.d.s; RAL_V = {} }
    ralRaz(ctx.server)
  }
})

ServerEvents.tick(event => {
  var server = event.server, tick = server.tickCount
  if (!RAL.on) {
    // des voitures du rallye restées sur la carte après une coupure : cherchées et retirées. Toutes les 2 s, liste vide
    // ou non, autre soirée en cours ou non : une voiture marquée qui se charge près d'un joueur disparaît avant qu'il
    // l'atteigne (à 20 s, il avait le temps d'y monter). Sauf rallye en cours de reprise : ce sont ses voitures.
    if (tick % 40 == 0) {
      var ev = atheriaLiveEtat(server)
      if (!(ev && ev.nom == 'rallye')) rmtsPurger(server)
    }
    return
  }
  // protection renouvelée à chaque tick, et non chaque seconde de jeu : serveur ralenti, 20 ticks duraient plus que ses 3 s
  // et elle tombait pour tous d'un coup, pilotes vulnérables et renvoyés au hameau par les zones de l'histoire (banc 23/12)
  RAL.voitures.forEach(q => { if (!q.abandon && (q.fini || !q.retiree || q.cer)) q.membres.forEach(nom => { var m = ralJoueur(server, nom); if (m != null) atheriaCineProteger(m, 3) }) })
  try { ralTick(server, tick) } catch (e) { if (tick % 100 == 0) console.error('[Atheria rallye] tick : ' + e) }
  if (RAL.phase == 'grille') try { ralGrilleTick(server) } catch (e) { if (tick % 100 == 0) console.error('[Atheria rallye] grille : ' + e) }
  ralLots('tick', server, tick)
  // voitures retirées de la course mais restées sur la carte (chunk déchargé au moment du retrait) : cherchées et retirées
  if (tick % 40 == 20) {
    try {
      var garder = ralGarder()
      if (rmtsListe(server).length > Object.keys(garder).length) rmtsPurger(server, garder); else rmtsBalayer(server, garder)
    } catch (e) { if (tick % 400 == 20) console.error('[Atheria rallye] purge en course : ' + e) }
  }
})

// Démarrage du serveur : une course coupée par un arrêt ne reprend pas. Tout est remis en état.
ServerEvents.loaded(event => {
  var server = event.server, e = atheriaLiveEtat(server)
  if (e && e.nom == 'rallye') {
    console.warn('[Atheria rallye] course interrompue par un arrêt du serveur : annulée et remise à zéro')
    atheriaLiveTerminer(server, e, false)
  } else if (ralRefermer(server)) console.error('[Atheria rallye] un passage n\'a pas pu être refermé au démarrage')
})

// Connexion : un joueur d'un équipage en course reprend sa place dans la seconde ; tout autre est débarrassé de ce que
// le rallye lui avait laissé (objet de bonus, point de retour) s'il s'était déconnecté en pleine épreuve.
PlayerEvents.loggedIn(event => {
  var p = event.player, nom = p.username
  p.server.scheduleInTicks(60, () => {
    var q = p.server.playerList.getPlayerByName(nom)
    if (q == null) return
    if (RAL.on && ralDe(nom)) return
    var e = atheriaLiveEtat(p.server)
    if (e && e.nom == 'rallye' && e.phase == 'encours' && !RAL.on) return   // scripts en cours de reprise
    ralSortir(q)
  })
})

// ---------- commandes ----------
function ralCmdVenir(p) {
  if (!RAL.on) { atheriaHudActionDemandee(p, 'minecraft:oak_sign', 'Pas de rallye en ce moment.', ''); return }
  if (RAL.phase != 'paddock') {
    atheriaHudActionDemandee(p, 'minecraft:oak_sign', ralDe(p.username) ? '/rallye remettre : revenir sur la route. /rallye abandon : arrêter.' : 'La course est partie. On se retrouve à la prochaine.', '')
    return
  }
  if (ralDe(p.username)) { atheriaHudActionDemandee(p, 'minecraft:oak_sign', 'Tu es déjà dans un équipage. Descends pour changer de voiture, /rallye abandon pour repartir.', ''); return }
  // pas pendant une cinématique, un dialogue, à terre ou en train de porter quelqu'un
  if (!ralValide(p) || (typeof atheriaCoupeursOccupe === 'function' && atheriaCoupeursOccupe(p))) { atheriaHudActionDemandee(p, 'minecraft:barrier', 'Impossible pour le moment. Réessaie dans un instant.', 'rouge'); return }
  var t = ralTrace(), c = ralPoint(2 + Math.floor(Math.random() * 5), (Math.random() - 0.5) * 3)
  var dx = p.x - c.x, dz = p.z - c.z
  if (dx * dx + dz * dz > RALLYE.rayonPaddock * RALLYE.rayonPaddock) {
    if (typeof atheriaEnCombat === 'function' && atheriaEnCombat(p, 30)) { atheriaHudActionDemandee(p, 'minecraft:barrier', 'Pas en plein combat. Réessaie dans 30 s sans être touché.', 'rouge'); return }
    ralOrigine(p)
    rmtsFaireDescendre(p)
    // face aux voitures : il arrivait tourné comme là d'où il venait, parfois dos à la grille (vu sur un vrai jeu, 25/12)
    p.server.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + c.x.toFixed(2) + ' ' + (c.y + 0.2).toFixed(2) + ' ' + c.z.toFixed(2) + ' ' + (-c.lacet).toFixed(1) + ' 0')
    atheriaCineProteger(p, 5)
  }
  atheriaHudBanniere(p, 'info', 'Rallye de la RN1', 'Le paddock', 'Monte dans la voiture de ton choix : au volant tu pilotes, à côté tu es équipier. Atout et défaut sont écrits au-dessus. /rallye abandon pour repartir d\'où tu viens.')
}

function ralCmdRemettre(p) {
  var q = ralDe(p.username)
  if (!q || RAL.phase != 'course' || q.fini) { atheriaHudActionDemandee(p, 'minecraft:barrier', 'Seulement pendant la course.', ''); return }
  if (RAL.s - (q.tRemise || -99) < 10) { atheriaHudActionDemandee(p, 'minecraft:barrier', 'Déjà remis sur la route il y a un instant.', 'ambre'); return }
  q.tRemise = RAL.s
  ralRemettre(p.server, q, 'demande')
}

function ralCmdAbandon(p, confirme) {
  var q = ralDe(p.username)
  if (!RAL.on || (!q && !p.persistentData.contains('atheria_rallye_retour'))) { atheriaHudActionDemandee(p, 'minecraft:barrier', 'Tu n\'es pas dans le rallye.', ''); return }
  if (RAL.phase == 'paddock' || !q) {
    rmtsFaireDescendre(p)
    ralSortir(p)
    atheriaHudActionDemandee(p, 'minecraft:oak_sign', 'Tu as quitté le rallye.', '')
    return
  }
  if (q.fini) { atheriaHudActionDemandee(p, 'minecraft:oak_sign', 'Ta course est finie : tu seras ramené après le podium.', ''); return }
  if (!confirme) { atheriaHudActionDemandee(p, 'minecraft:barrier', 'Arrêter la course ? Confirme avec /rallye abandon oui', 'ambre'); return }
  if (q.membres.length > 1) {
    // un équipier s'en va : les autres continuent
    q.membres = q.membres.filter(n => n != p.username)
    ralMusique(p, 'rallye_arrivee')
    rmtsFaireDescendre(p)
    ralSortir(p)
    atheriaHudBanniere(p, 'fin', 'Rallye de la RN1', 'Course arrêtée', 'Tu as quitté ton équipage. Tu es revenu à ton point de départ.')
    ralBanniere(p.server, q, p.username + ' a quitté l\'équipage', 'Pilote : ' + q.membres[0] + '.', 'info')
  } else ralAbandon(p.server, q, 'demande')
}

ServerEvents.commandRegistry(event => {
  var { commands: Commands, arguments: Arg } = event
  var joueur = ctx => { try { return ctx.source.getPlayer() } catch (e) { return null } }
  var dire = (ctx, s) => { ctx.source.sendSystemMessage(Text.of(s)); return 1 }
  event.register(Commands.literal('rallye')
    .executes(ctx => { var p = joueur(ctx); if (p) ralCmdVenir(p); return 1 })
    .then(Commands.literal('remettre').executes(ctx => { var p = joueur(ctx); if (p) ralCmdRemettre(p); return 1 }))
    .then(Commands.literal('bonus').executes(ctx => { var p = joueur(ctx); if (p && typeof ralBonusUtiliser === 'function') ralBonusUtiliser(p); return 1 }))
    .then(Commands.literal('abandon').executes(ctx => { var p = joueur(ctx); if (p) ralCmdAbandon(p, false); return 1 })
      .then(Commands.literal('oui').executes(ctx => { var p = joueur(ctx); if (p) ralCmdAbandon(p, true); return 1 })))
    // opérateurs
    .then(Commands.literal('depart').requires(src => src.hasPermission(2)).executes(ctx => {
      if (!RAL.on || RAL.phase != 'paddock') return dire(ctx, 'Le paddock n\'est pas ouvert.')
      RAL.finPaddock = Math.min(RAL.finPaddock, RAL.s + 10); RAL.avantAvance = 0
      return dire(ctx, 'Départ avancé : grille dans 10 s.')
    }))
    .then(Commands.literal('lot').requires(src => src.hasPermission(2)).then(Commands.argument('nom', Arg.WORD.create(event)).then(Commands.argument('etat', Arg.WORD.create(event)).executes(ctx => {
      // shortcut: la coupure vaut pour l'épreuve en cours seulement ; à garder d'une épreuve à l'autre si le besoin revient
      var nom = '' + Arg.WORD.getResult(ctx, 'nom'), non = ('' + Arg.WORD.getResult(ctx, 'etat')) == 'non'
      if (!RAL.on) return dire(ctx, 'Pas de rallye en cours.')
      if (!RAL_LOTS[nom]) return dire(ctx, 'Lots : ' + Object.keys(RAL_LOTS).join(', ') + '.')
      ;(RAL.lotsCoupes || (RAL.lotsCoupes = {}))[nom] = non
      if (non) try { if (RAL_LOTS[nom].fin) RAL_LOTS[nom].fin(ctx.source.server) } catch (e) { }
      return dire(ctx, 'Lot ' + nom + (non ? ' coupé.' : ' remis.'))
    }))))
    .then(Commands.literal('etat').requires(src => src.hasPermission(2)).executes(ctx => {
      if (!RAL.on) return dire(ctx, 'Pas de rallye en cours. Voitures encore notées : ' + rmtsListe(ctx.source.server).length + '.')
      var t = ralTrace()
      dire(ctx, 'Rallye : ' + RAL.phase + ', ' + RAL.voitures.filter(q => !q.retiree).length + ' voitures sur la carte.')
      RAL.voitures.forEach(q => {
        if (q.retiree && !q.fini && !q.abandon) return
        dire(ctx, ' n° ' + q.n + ' ' + q.modele + ' [' + q.membres.join(', ') + '] ' + (q.abandon ? 'retiré (' + q.raison + ')' : q.fini ? 'arrivé ' + q.place + (q.place == 1 ? 'er' : 'e') + ' en ' + ralChrono(q.fini) : 'point ' + q.idx + '/' + t.n + ', porte ' + q.porte + ', écart ' + Math.round(q.ecart) + ', remises ' + (q.remises || 0) + (q.stock.length ? ', bonus ' + q.stock.join('+') : '')))
      })
      return 1
    }))
    // essais au banc et dépannage : /rallye essai asseoir <joueur> <n°> [place] | descendre <joueur> | remettre <n°> | abandon <n°> | fin
    .then(Commands.literal('essai').requires(src => src.hasPermission(2)).then(Commands.argument('a', Arg.GREEDY_STRING.create(event)).executes(ctx => {
      var server = ctx.source.server, a = String(Arg.GREEDY_STRING.getResult(ctx, 'a')).split(' ')
      try {
        if (!RAL.on) return dire(ctx, 'Pas de rallye en cours.')
        var parN = n => RAL.voitures.filter(q => q.n == +n)[0]
        if (a[0] == 'asseoir') {
          var q = parN(a[2]), p = ralJoueur(server, a[1]), v = q ? ralV(server, q) : null
          if (!q || !p || !v) return dire(ctx, 'Joueur ou voiture introuvable.')
          return dire(ctx, a[1] + ' -> n° ' + q.n + ' : ' + rmtsAsseoir(v, p, +(a[3] || 0)))
        }
        if (a[0] == 'descendre') { var p2 = ralJoueur(server, a[1]); if (p2) rmtsFaireDescendre(p2); return dire(ctx, 'fait') }
        if (a[0] == 'remettre') { var q2 = parN(a[1]); return dire(ctx, q2 ? 'remise : ' + ralRemettre(server, q2, 'demande') : 'voiture inconnue') }
        if (a[0] == 'abandon') { var q3 = parN(a[1]); if (q3) ralAbandon(server, q3, 'demande'); return dire(ctx, 'fait') }
        if (a[0] == 'fin') { RAL.premierFini = RAL.s - RALLYE.apresPremierSec; return dire(ctx, 'La course s\'arrête à la prochaine seconde.') }
        // aller <n°> <point du tracé | p1..p4 = 60 points avant la porte> : pose la voiture plus loin sur le parcours (essais, dépannage)
        if (a[0] == 'aller') {
          var q4 = parN(a[1]), v4 = q4 ? ralV(server, q4) : null, t4 = ralTrace()
          if (!q4 || !v4) return dire(ctx, 'voiture inconnue')
          var but = ('' + a[2]).charAt(0) == 'p' ? (+('' + a[2]).substring(1) >= t4.portes.length - 1 ? t4.arrivee : t4.portes[+('' + a[2]).substring(1)]) - 60 : +a[2]
          if (isNaN(but)) return dire(ctx, 'point inconnu')
          but = Math.max(RALLYE.grilleIdx, Math.min(t4.arrivee - 5, Math.round(but)))
          var c4 = ralPoint(but, 0)
          ralCharger(server, [Math.floor(c4.x) - 8, 0, Math.floor(c4.z) - 8, Math.floor(c4.x) + 8, 0, Math.floor(c4.z) + 8], false)
          rmtsPlacer(v4, c4.x, c4.y + 0.6, c4.z, c4.lacet)
          q4.idx = but; q4.idxAvant = but; q4.sur = but; q4.ecart = 0; q4.hors = 0; q4.sens = 0; q4.immobile = 0; q4.pousse = 0; q4.gel = 40
          q4.porte = 0
          for (var g4 = 1; g4 < t4.portes.length - 1; g4++) if (t4.portes[g4] <= but) q4.porte = g4
          return dire(ctx, 'n° ' + q4.n + ' au point ' + but + ' (' + Math.round(c4.x) + ' ' + c4.y + ' ' + Math.round(c4.z) + '), porte ' + q4.porte)
        }
        if (a[0] == 'bonus' && typeof ralBonusEssai === 'function') return dire(ctx, '' + ralBonusEssai(server, a))
        return dire(ctx, 'essai : asseoir, descendre, remettre, aller, abandon, fin, bonus')
      } catch (e) { return dire(ctx, 'Erreur : ' + e) }
    }))))
})
