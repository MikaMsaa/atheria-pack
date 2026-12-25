// Atheria - rallye de la RN1, lot 1 : la grille et le départ.
// Inscrit dans les lots du rallye (RAL_LOTS, atheria_live_rallye.js) : absent, coupé (/rallye lot grille non) ou en
// erreur, la course se déroule sans lui.
//  1. Film de la grille : les équipages présentés un par un (rlgPresentation, appelée par rspGrille). La caméra s'arrête
//     devant chaque voiture, une carte donne son numéro, son modèle et ses équipiers ; au-delà de 6 voitures, une rangée
//     de 2 par plan. Placé avant le titre du film : la musique part toujours sur le titre.
//  2. Projecteurs de ciel le long de la grille et au portique, dès l'ouverture du paddock. À chaque feu rouge ils se
//     resserrent au-dessus de la grille et la fumée des échappements s'épaissit.
//  3. Feu vert : jets de flammes de 6 blocs sur les pylônes, pluie de confettis, fumée de pneus, le starter abaisse son
//     drapeau, fusées en éventail, projecteurs qui s'ouvrent ; la consigne de départ reste 5 s à l'écran.
// Rien n'est écrit sur la carte : entités d'affichage marquées (retirées avec l'épreuve) et particules. L'état
// (RAL.grille) n'est fait que de nombres : repris tel quel après un /reload.

var RL_GRILLE = {
  planSec: 3.0,       // film : secondes devant chaque voiture (jusqu'à 6 voitures)
  rangSec: 3.6,       // film : secondes devant chaque rangée de 2 (au-delà)
  faisceau: 26,       // longueur d'un faisceau, en blocs
  // projecteurs : [points du tracé après le dernier rang de la grille, côté], entre les spectateurs (rspPublicDepart) ;
  // les 2 derniers encadrent le portique
  projecteurs: [[10, -1], [10, 1], [32, -1], [32, 1], [54, -1], [54, 1], [76, -1], [76, 1]],
  verres: ['minecraft:white_stained_glass', 'minecraft:light_blue_stained_glass', 'minecraft:yellow_stained_glass'],
  confettis: ['red', 'yellow', 'lime', 'light_blue', 'white'],
  souffle: [0, 14, 12, 10, 8, 6], // feux rouges allumés -> un souffle d'échappement par voiture tous les n ticks
  consigneSec: 5,     // la consigne de départ reste 5 s en ligne du bas
  explosionTicks: 48, // durée des jets de flammes
  rangerSec: 25       // les projecteurs sont retirés 25 s après le feu vert (la grille est vide)
}

function rlgActif() { return !!(RAL.on && RAL.grille && !(RAL.lotsCoupes && RAL.lotsCoupes.grille)) }
function rlgStarter(server, quoi) { rspCmd(server, 'execute as @e[tag=ral_starter,tag=' + RAL.marque + ',limit=1] run ' + quoi) }
function rlgCible() { return rspPos(RALLYE.grilleIdx + RALLYE.grillePas * 3, 0, 15, 0) }   // au-dessus du milieu de la grille

// ---------- film de la grille ----------
// Les plans de présentation, du dernier rang vers le premier : le film finit sous le portique, là où il montre ensuite
// les feux. Chaque plan : { duree, pts, regard, ns (numéros des équipages montrés) }. Mêmes règles que les autres plans
// (rspPlansGrille) : le point visé est en l'air, au-dessus du capot, jamais sur une voiture ni sur un équipier.
function rlgPresentation(server, equipages) {
  if (!rlgActif() || !equipages.length) return null
  var level = server.overworld(), groupes = [], parRang = {}
  var l = equipages.slice().sort((a, b) => b.caseK - a.caseK)
  if (l.length <= 6) l.forEach(q => groupes.push([q]))
  else l.forEach(q => { var r = q.caseK >> 1; if (!parRang[r]) { parRang[r] = []; groupes.push(parRang[r]) } parRang[r].push(q) })
  var duree = 0
  var plans = groupes.map(gq => {
    var c = ralCase(gq[0].caseK), deux = gq.length > 1, cote = gq[0].caseK % 2 ? 1 : -1, lat = deux ? 0 : cote * RALLYE.grilleEcart
    var D = (av, la, h) => rspPos(c.i, la, h, av)
    // devant la voiture, côté bord de route, en légère plongée ; sinon côté milieu de la route, sinon plus haut
    var essais = deux
      ? [[2.6, 3.4], [3.8, 4.6]].map(e => ({ pts: [D(8.2, 0, e[0]), D(6.8, 0, e[1])], regard: D(1.5, 0, 2.0) }))
      : [[1.7, 2.6, 3.3], [-1.6, 2.6, 3.3], [1.7, 3.8, 4.6]].map(e => ({ pts: [D(7.4, lat + cote * e[0], e[1]), D(6.2, lat + cote * (e[0] + (e[0] > 0 ? 0.3 : -0.3)), e[2])], regard: D(1.5, lat, 2.0) }))
    var pl = rspTrajet(level, essais), d = deux ? RL_GRILLE.rangSec : RL_GRILLE.planSec
    duree += d
    return { duree: d, pts: pl.pts, regard: pl.regard, ns: gq.map(q => q.n) }
  })
  RAL.grille.pres = duree
  return { plans: plans, duree: duree }
}

// La carte d'un plan pour le joueur p : numéro et modèle en titre, équipiers dessous. Son propre équipage est nommé
// « ton équipage », avec sa place sur la grille (dite nulle part ailleurs depuis que le film remplace la bannière).
function rlgCarte(p, plan, equipages) {
  var nom = '' + p.username, nb = equipages.length
  var qs = plan.ns.map(n => equipages.find(q => q.n == n))
  var moi = q => q.membres.indexOf(nom) >= 0
  var modele = q => RALLYE.modeles[q.modele].nom
  var place = q => 'départ ' + rspRang(equipages.indexOf(q) + 1)
  if (qs.length == 1) {
    var q = qs[0]
    return { titre: 'N° ' + q.n + ' · ' + modele(q), icone: ralObjet(q), lignes: [moi(q)
      ? 'Ton équipage' + (q.membres.length > 1 ? ' (' + rspNomCourt(q, 24) + ')' : '') + (nb > 1 ? ' · ' + place(q) + ' sur ' + nb : ' · seul sur la grille')
      : rspNomCourt(q, 36)] }
  }
  return { titre: 'N° ' + qs[0].n + ' et n° ' + qs[1].n, icone: ralObjet(qs.find(moi) || qs[0]),
    lignes: [qs.map(q => modele(q) + ' : ' + (moi(q) ? 'ton équipage, ' + place(q) : rspNomCourt(q, 20))).join(' · ')] }
}

// ---------- projecteurs de ciel ----------
function rlgPoser(server) {
  var g = RAL.grille, level = server.overworld()
  g.proj = []
  RL_GRILLE.projecteurs.forEach((d, k) => {
    var i = RALLYE.grilleIdx + d[0], c = rspPos(i, d[1] * (rspDemi(i) + 2.2), 0, 0), y = rspSol(level, c[0], c[2], c[1])
    if (y == null) y = Math.floor(c[1])
    var x = Math.floor(c[0]) + 0.5, z = Math.floor(c[2]) + 0.5
    rspBloc(server, [x - 0.45, y, z - 0.45], 'minecraft:polished_blackstone', [0.9, 0.55, 0.9], ['ral_proj'])
    rspBloc(server, [x - 0.3, y + 0.55, z - 0.3], 'minecraft:sea_lantern', [0.6, 0.25, 0.6], ['ral_proj'])
    // le faisceau pivote autour de son pied (left_rotation) ; le décalage le centre sur la lampe
    rspBloc(server, [x, y + 0.8, z], RL_GRILLE.verres[k % RL_GRILLE.verres.length], [0.44, RL_GRILLE.faisceau, 0.44], ['ral_proj', 'ral_proj_' + k], 'interpolation_duration:40,', [-0.22, 0, -0.22])
    g.proj.push([x, y + 0.8, z])
  })
}
function rlgRanger(server) {
  rspCmd(server, 'kill @e[type=minecraft:block_display,tag=ral_proj]')
  if (RAL.grille) RAL.grille.proj = null
}

// Direction du faisceau k à la seconde s : un cône qui tourne, chaque projecteur avec sa phase et son sens. « serre »
// (0 à 1) le ramène vers la cible, au-dessus de la grille. Tout se calcule depuis s : un /reload reprend le mouvement.
function rlgDirection(k, s, serre, pied, cible) {
  var phi = k * 2.4 + (k % 2 ? -1 : 1) * s * 0.42, incl = (27 + 9 * Math.sin(s * 0.23 + k * 1.3)) * Math.PI / 180
  var dx = Math.sin(incl) * Math.cos(phi), dy = Math.cos(incl), dz = Math.sin(incl) * Math.sin(phi)
  if (serre > 0) {
    var cx = cible[0] - pied[0], cy = cible[1] - pied[1], cz = cible[2] - pied[2], l = Math.sqrt(cx * cx + cy * cy + cz * cz) || 1
    dx += (cx / l - dx) * serre; dy += (cy / l - dy) * serre; dz += (cz / l - dz) * serre
  }
  var n = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1
  return [dx / n, dy / n, dz / n]
}
// tourne le faisceau k vers d en « ticks » ticks (le jeu de chaque joueur lisse le mouvement)
function rlgViser(server, k, d, ticks) {
  var b = RAL.grille.proj[k], h = Math.sqrt(d[0] * d[0] + d[2] * d[2]), a = Math.acos(Math.max(-1, Math.min(1, d[1]))) / 2, si = h > 0.0001 ? Math.sin(a) / h : 0
  rspCmd(server, 'execute as @e[type=minecraft:block_display,tag=ral_proj_' + k + ',x=' + rspN(b[0]) + ',y=' + rspN(b[1]) + ',z=' + rspN(b[2]) + ',distance=..2] run data merge entity @s {start_interpolation:0,interpolation_duration:' + ticks +
    ',transformation:{left_rotation:[' + (d[2] * si).toFixed(4) + 'f,0f,' + (-d[0] * si).toFixed(4) + 'f,' + Math.cos(a).toFixed(4) + 'f]}}')
}
// moitie (0 ou 1) : seulement un côté de la route, pour étaler les commandes d'une seconde sur l'autre ; sans : tous
function rlgBalayer(server, s, serre, ticks, moitie) {
  var g = RAL.grille, cible = rlgCible()
  if (g && g.proj) g.proj.forEach((b, k) => { if (moitie == null || k % 2 == moitie) rlgViser(server, k, rlgDirection(k, s, serre, b, cible), ticks) })
}

// ---------- feu vert ----------
function rlgEventail(server, angles, couleurs, vol) {
  var depart = RALLYE.grilleIdx + RALLYE.grillePas * 6, t = ralTrace(), c = rspPos(depart, 0, 8.2, 0), v = 0.9
  angles.forEach((a, k) => {
    var r = a * Math.PI / 180, lat = Math.sin(r) * v
    rspCmd(server, 'summon minecraft:firework_rocket ' + rspN(c[0]) + ' ' + rspN(c[1]) + ' ' + rspN(c[2]) + ' {LifeTime:' + vol + ',ShotAtAngle:1b,Motion:[' + (-t.dz[depart] * lat).toFixed(3) + 'd,' + (Math.cos(r) * v).toFixed(3) + 'd,' + (t.dx[depart] * lat).toFixed(3) +
      'd],FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:1,explosions:[{shape:"' + (k % 2 ? 'small_ball' : 'star') + '",has_twinkle:1b,has_trail:1b,colors:[I;' + couleurs[k % couleurs.length] + '],fade_colors:[I;16777215]}]}}}}')
  })
}
// dt : ticks écoulés depuis le feu vert. Les commandes sont étalées : 3 par tick au plus (coût mesuré sur le banc).
function rlgExplosion(server, dt) {
  var g = RAL.grille, depart = RALLYE.grilleIdx + RALLYE.grillePas * 6, demi = rspDemi(depart)
  // 2 colonnes de flammes de 6 blocs au-dessus des pylônes : tous les 4 ticks, 44 flammes réparties sur la hauteur
  // (une commande par pylône), et entre deux une flamme lancée droit vers le haut, pour le mouvement
  if (dt % 2 == 0) [-1, 1].forEach(cote => {
    var b = rspPos(depart, cote * (demi + 0.5), 7.1, 0)
    if (dt % 4) rspCmd(server, 'particle minecraft:flame ' + rspN(b[0]) + ' ' + rspN(b[1]) + ' ' + rspN(b[2]) + ' 0 1 0 ' + rspN(0.4 + Math.random() * 0.12) + ' 0 force')
    else rspCmd(server, 'particle minecraft:flame ' + rspN(b[0]) + ' ' + rspN(b[1] + 3) + ' ' + rspN(b[2]) + ' 0.14 1.5 0.14 0.012 44 force')
  })
  if (dt == 0 || dt == 14) rspSon(server, rspPos(depart, 0, 6, 0), 'minecraft:item.firecharge.use', 120, 1.6, dt ? 0.7 : 0.9)
  // pluie de confettis : une couleur par tick, tour à tour sur les premiers rangs et sur le milieu de la grille
  if (dt <= 40 && dt % 6 < RL_GRILLE.confettis.length) {
    var c = rspPos(depart - (Math.floor(dt / 6) % 2 ? 44 : 10), 0, 8.5, 0)
    rspCmd(server, 'particle minecraft:falling_dust{block_state:{Name:"minecraft:' + RL_GRILLE.confettis[dt % 6] + '_concrete_powder"}} ' + rspN(c[0]) + ' ' + rspN(c[1]) + ' ' + rspN(c[2]) + ' 7 1.2 7 0 30 force')
  }
  // fumée de pneus là où chaque voiture a démarré : une voiture par tick, un panache puis un nuage au sol
  if (g.ech && dt < 24) for (var j = dt % 12; j < g.ech.length; j += 12) {
    var e = g.ech[j]
    rspCmd(server, 'particle minecraft:' + (dt < 12 ? 'campfire_cosy_smoke ' : 'cloud ') + e[0] + ' ' + rspN(e[1] - 0.15) + ' ' + e[2] + (dt < 12 ? ' 0.7 0.1 0.7 0.012 4' : ' 0.6 0.08 0.6 0.04 6'))
  }
  if (dt == 12) rlgEventail(server, [-50, -30, -10, 10, 30, 50], [16766720, 16777215], 20)
}

RAL_LOTS.grille = {
  debut: ctx => {
    RAL.grille = { proj: null, ech: null, pres: 0 }
    rlgPoser(ctx.server)
  },
  grille: (ctx, equipages, avant) => {
    var g = RAL.grille, t = ralTrace(), r = v => Math.round(v * 100) / 100
    if (!g) return
    g.avant = avant
    // l'échappement de chaque voiture, 2,5 blocs derrière le milieu de sa case
    g.ech = equipages.map(q => { var c = ralCase(q.caseK); return [r(c.x - t.dx[c.i] * 2.5), r(c.y + 0.35), r(c.z - t.dz[c.i] * 2.5)] })
    rlgStarter(ctx.server, 'data merge entity @s {HandItems:[{id:"minecraft:lime_banner",count:1},{}]}')
  },
  compte: (server, n) => {
    var g = RAL.grille
    if (!g) return
    if (n == 1) rlgStarter(server, 'atheria_emote @s sp_bras_tendus 140')   // le drapeau levé jusqu'au vert
    rlgBalayer(server, RAL.s || 0, 0.92 * n / 5, 10)   // les faisceaux se resserrent d'un cran au-dessus de la grille
  },
  depart: server => {
    var g = RAL.grille
    if (!g) return
    rlgStarter(server, 'atheria_emote @s sp_montrer_devant 80')   // le drapeau s'abaisse
    rlgEventail(server, [-60, -40, -20, 0, 20, 40, 60], [65280, 16777215], 16)
    rlgBalayer(server, (RAL.s || 0) * 3, 0, 8)                    // les faisceaux s'ouvrent d'un coup
  },
  tick: (server, tick) => {
    var g = RAL.grille
    if (!g) return
    if (RAL.phase == 'grille') {
      // fumée d'échappement, plus dense à chaque feu rouge ; les voitures passent tour à tour (2 commandes par tick au
      // plus à 12 voitures). Dès le 3e feu, un souffle sur trois est un panache qui reste en l'air.
      var n = RAL.feux || 0, pas = RL_GRILLE.souffle[n]
      if (!pas || !g.ech) return
      for (var j = (pas - tick % pas) % pas; j < g.ech.length; j += pas) {
        var e = g.ech[j], p = e[0] + ' ' + e[1] + ' ' + e[2]
        rspCmd(server, 'particle minecraft:' + (n >= 3 && ((tick + j) / pas) % 3 == 0 ? 'campfire_cosy_smoke ' + p + ' 0.1 0.05 0.1 0.008 1' : 'large_smoke ' + p + ' 0.12 0.08 0.12 0.015 ' + (1 + n)))
      }
    } else if (RAL.phase == 'course' && tick - RAL.tickDepart <= RL_GRILLE.explosionTicks) rlgExplosion(server, tick - RAL.tickDepart)
  },
  seconde: (ctx, s) => {
    var g = RAL.grille, server = ctx.server
    if (!g) return
    var course = RAL.phase == 'course', depuis = course ? (server.tickCount - RAL.tickDepart) / 20 : 0   // secondes depuis le feu vert
    // La consigne de départ tient 5 s : la course vient d'envoyer la ligne du chrono, qui la remplaçait dans la seconde.
    if (course && depuis <= RL_GRILLE.consigneSec + 0.5 && RAL.consigneDepart) RAL.voitures.forEach(q => {
      if (!q.retiree && !q.abandon && !q.fini) ralEnLigne(server, q).forEach(p => atheriaHudAction(p, ralObjet(q), RAL.consigneDepart, 'vert'))
    })
    if (!g.proj) return
    if (RAL.phase == 'podium' || (course && depuis >= RL_GRILLE.rangerSec)) { rlgRanger(server); return }
    // Chaque seconde, un côté de la route : chaque faisceau reçoit un nouveau cap toutes les 2 s et le jeu du joueur
    // lisse le mouvement. Sur la grille, resserré selon les feux ; après le vert, 3 fois plus vif.
    rlgBalayer(server, course ? s * 3 : s, RAL.phase == 'grille' ? 0.92 * (RAL.feux || 0) / 5 : 0, 42, s % 2)
  },
  fin: server => { rlgRanger(server) }
}
