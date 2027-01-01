// Atheria - rallye de la RN1, lot 4 : « ceux qui ne courent pas » (inscrit par RAL_LOTS.public, socle de atheria_live_rallye.js).
// Mika 24/12 : Hodina FM commente la course pour tous les joueurs de l'île, « ne pas gêner ceux qui font autre chose » ;
// le classement en direct pour les spectateurs près du départ et de l'arrivée ; un tableau vivant par lieu traversé.
//
// 1. Hodina FM. La course dit déjà : le rappel du paddock, la grille, chaque porte franchie en tête, chaque arrivée, chaque
//    retrait. Ce lot ajoute ce qui manquait, et rien d'autre : le feu vert, les changements de tête, le dernier kilomètre.
//    Ses cartes vont à ceux qui ne courent pas (les pilotes ont leurs propres interfaces pour ces moments : jamais deux
//    fois la même information à l'écran). Personne n'en reçoit en pleine cinématique, retenu à l'ouverture ou à l'arrivée
//    protégée de sa connexion ; par rlpRadioBase, les phrases de la course suivent la même règle pour ceux qui ne courent pas.
//    Cadence : un changement de tête n'est dit que 25 s au moins après la carte précédente du rallye, quelle qu'elle soit.
//    Une carte se lit en 5 à 6 s : il reste au moins 3 quarts du temps sans rien à l'écran, et jamais plus de 2 cartes de
//    ce lot par minute. Un changement tombé dans ce délai n'est pas mis en file : à la fin du délai, la radio dit qui mène
//    à ce moment-là, si ce n'est pas l'équipage déjà nommé (jamais de nouvelle périmée, jamais deux fois le même nom).
// 2. Le direct. Pendant la course, les joueurs qui ne courent pas, à moins de 90 blocs de la grille (le rayon de la barre
//    du compte à rebours) ou de 130 blocs de la ligne d'arrivée (le rayon du film du podium), voient les interfaces du
//    HUD 1.1.32 : en haut la route avec ses 5 lieux et un point par équipage, à droite le classement. Envoyées chaque
//    seconde ; elles s'effacent seules 3,5 s après le dernier envoi (joueur qui s'éloigne, épreuve finie ou arrêtée,
//    serveur coupé). Un jeu resté en HUD 1.1.31 ignore ces paquets.
// 3. Les tableaux, joués une fois chacun à l'approche de la voiture de tête : fusées de couleur à la station Total,
//    barrière levée au dernier moment au péage de Bacar, fusées éclairantes au camp de la RN1, pétales à Coconi.
//    Entités d'affichage marquées comme celles du spectacle (retirées avec la soirée, jamais rechargées après elle),
//    particules et fusées d'artifice : aucun bloc, aucun texte, aucune collision.
var RLP = {
  ecart: 25,            // secondes entre une carte du rallye et un changement de tête dit par ce lot
  rayonDepart: 90,      // le direct : autour du milieu de la grille
  rayonArrivee: 130,    // le direct : autour de la ligne d'arrivée
  lieux: ['Nord', 'Longoni', 'Hameau', 'Forêt', 'Arrivée'],   // repères de la barre (courts : Bacar et RN1 sont à 15 points d'écran l'un de l'autre)
  avant: ['', 'avant la porte du district de Longoni', 'avant le hameau de la rivière', 'avant la forêt du sud', 'avant l\'arrivée'],
  // tableaux : avant = points du tracé entre la voiture de tête et le lieu au déclenchement (1 point = 1,17 bloc), duree en secondes
  tableaux: { 1: { avant: 100, duree: 12 }, 2: { avant: 150, duree: 0 }, 3: { avant: 120, duree: 6 }, 4: { avant: 130, duree: 14 } },
  // fusées à main de la station Total : une couleur par variante de spectateur [bloc de la tige, rouge, vert, bleu]
  fusees: [['minecraft:redstone_block', 1, 0.15, 0.1], ['minecraft:emerald_block', 0.2, 1, 0.3], ['minecraft:gold_block', 1, 0.85, 0.15], ['minecraft:diamond_block', 0.25, 0.8, 1]],
  barriere: { recul: 8, long: 5, haut: 1.05, leve: 48, angle: 84 },   // posée 8 points avant le péage ; levée quand la tête est à 48 points (2,2 s à pleine vitesse)
  Instant: null, zones: null, reperes: null
}
try { RLP.Instant = Java.loadClass('java.time.Instant') } catch (e) { RLP.Instant = null }

// État du lot : données simples, dans RAL (recopié chaque seconde dans l'état de la soirée, repris après un /reload).
// RAL.public est déjà pris par le spectacle (les groupes de spectateurs posés) : celui-ci s'appelle RAL.pub4.
function rlpEtat() {
  if (!RAL.pub4) RAL.pub4 = { dernier: -99, annonce: 0, n: 0, avant: 0, teteS: -1, tab: {}, pose: {}, bar: 0, barS: 0, cartes: 0, dest: 0, vus: 0, env: 0, us: 0, app: 0 }
  return RAL.pub4
}

// nom -> n° d'équipage de tous ceux qui courent ou ont couru jusqu'au bout (les arrivés attendent le podium avec leurs propres interfaces)
function rlpEquipiers() {
  var m = {}
  ;(RAL.voitures || []).forEach(q => { if (!q.abandon) q.membres.forEach(nom => { m['' + nom] = q.n }) })
  return m
}

// Pas disponible pour une carte ou une interface : film (mod Récit), cinématique ou vidéo scriptée, cabane de la cérémonie
// d'ouverture, arrivée protégée et vidéo d'introduction de la connexion. À n'appeler que pour ceux qui ne courent pas :
// la course protège ses équipiers par le même moyen que les cinématiques.
function rlpOccupe(p) {
  try {
    if (p.tags.contains('atheria_ouverture_retenu')) return true
    var nom = '' + p.username
    if (typeof ARRIVEE !== 'undefined' && ARRIVEE.attente && ARRIVEE.attente[nom]) return true
    if (typeof INTRO_VIDEO !== 'undefined' && INTRO_VIDEO.attente && INTRO_VIDEO.attente[nom]) return true
    if (typeof CINE_PROT === 'object' && CINE_PROT.Protection.protege(p)) return true
    if (typeof atheriaCineProtege === 'function' && atheriaCineProtege(p)) return true
  } catch (e) { }
  return false
}

function rlpDist(m) { return m >= 1000 ? (Math.round(m / 100) / 10 + ' km').replace('.', ',') : Math.max(10, Math.round(m / 10) * 10) + ' m' }
function rlpNoms(q) { return q.membres.join(', ') }

// ---------- 1. Hodina FM ----------
// Une carte de ce lot : à ceux qui ne courent pas et qui sont disponibles, et la même copie Discord que les phrases de la course.
function rlpCarte(server, texte) {
  var st = rlpEtat(), eq = rlpEquipiers(), n = 0
  server.players.forEach(p => {
    if (eq['' + p.username] || rlpOccupe(p)) return
    atheriaHud(p, { t: 'radio', src: 'semaine', texte: texte, accent: 'Rallye :', tous: true })
    n++
  })
  if (typeof atheriaDiscord === 'function') atheriaDiscord(D => D.radio('semaine', 'Rallye :', texte))
  st.dernier = RAL.s; st.cartes++; st.dest = n
  console.info('[Atheria rallye] Hodina FM, carte ' + st.cartes + ' du lot public à la seconde ' + RAL.s + ' pour ' + n + ' joueurs')
}

// Les phrases de la course (ralRadio) : les équipiers les reçoivent toujours, les autres seulement s'ils sont disponibles.
// Rend faux si le lot est coupé ou en panne : la course les envoie alors elle-même à tout le monde, comme avant.
function rlpRadioBase(server, texte) {
  try {
    if (!RAL.on || (RAL.lotsCoupes && RAL.lotsCoupes.public)) return false
    var eq = rlpEquipiers(), l = []
    server.players.forEach(p => { if (eq['' + p.username] || !rlpOccupe(p)) l.push(p) })
    l.forEach(p => atheriaHud(p, { t: 'radio', src: 'semaine', texte: texte, accent: 'Rallye :', tous: true }))
    if (typeof atheriaDiscord === 'function') atheriaDiscord(D => D.radio('semaine', 'Rallye :', texte))
    rlpEtat().dernier = RAL.s
    return true
  } catch (e) { return false }
}

// Qui mène : dit quand la tête a changé depuis la dernière fois qu'un équipage a été nommé en tête, et que le délai est passé.
function rlpTete(server, s, rangs, st) {
  var cur = RAL.tete || 0
  if (!cur || cur == st.annonce || RAL.arrivees || s - st.dernier < RLP.ecart) return
  var q = rangs.find(x => x.n == cur && !x.fini)
  if (!q) return
  // la tête sera à la prochaine porte avant la fin du délai (21 points du tracé par seconde à pleine vitesse) : la course
  // y nommera elle-même l'équipage en tête, le lot se tait plutôt que de le dire quelques secondes avant elle
  if (q.porte < 3 && ralTrace().portes[q.porte + 1] - q.idx < RLP.ecart * 21) return
  var qui = 'l\'équipage n° ' + q.n + ' (' + rlpNoms(q) + ')', lieu = RLP.avant[Math.max(1, Math.min(4, q.porte + 1))], texte
  var depasse = st.teteS == s && st.avant && st.avant == st.annonce && rangs.find(x => x.n == st.avant && !x.fini)
  if (!st.annonce) texte = 'L\'équipage n° ' + q.n + ' (' + rlpNoms(q) + ') mène la course ' + lieu + '.'
  else if (depasse) texte = 'L\'équipage n° ' + q.n + ' (' + rlpNoms(q) + ') double le n° ' + st.avant + ' et prend la tête ' + lieu + '.'
  else texte = ['Changement en tête : ' + qui + ' passe devant ' + lieu + '.', 'L\'équipage n° ' + q.n + ' (' + rlpNoms(q) + ') prend la tête de la course ' + lieu + '.',
    'Nouveau leader ' + lieu + ' : ' + qui + '.'][st.n++ % 3]
  st.annonce = cur
  rlpCarte(server, texte)
}

// ---------- 2. le direct des spectateurs ----------
function rlpNomCourt(q) {
  var n = q.membres.join(', ')
  return n.length <= 14 || q.membres.length < 2 ? n : ('' + q.membres[0]).substring(0, 10) + ' +' + (q.membres.length - 1)
}

// En haut : la route, ses 5 lieux, un point par équipage à sa couleur (celui de tête plus gros). Avant la première arrivée,
// le chrono et l'écart entre les 2 premiers ; ensuite le temps laissé aux autres, comme sur la barre des équipages arrivés.
function rlpBarre(server, s, rangs, t) {
  var enCourse = rangs.filter(q => !q.fini), arrives = rangs.length - enCourse.length, tete = enCourse[0] || null
  if (!RLP.reperes) RLP.reperes = RLP.lieux.map((nom, g) => ({ f: g == 4 ? 1 : t.portes[g] / t.arrivee, nom: nom }))
  var b = { q: 'barre', jeu: 'Rallye de la RN1', reperes: RLP.reperes,
    points: rangs.map(q => ({ f: q.fini ? 1 : Math.max(0, Math.min(1, q.idx / t.arrivee)), c: rspHexa(rspCouleurEquipage(q)[1]), moi: q == tete && rangs.length > 1 })) }
  if (arrives) {
    b.total = RALLYE.apresPremierSec
    if (enCourse.length) b.reste = Math.max(0, RALLYE.apresPremierSec - (s - RAL.premierFini))
    b.devant = arrives + (arrives > 1 ? ' arrivés' : ' arrivé')
    b.derriere = enCourse.length ? enCourse.length + ' en course' : 'Tous arrivés'
    b.obj = enCourse.length ? 'Podium quand tous sont là, ou à 0:00' : 'Le podium commence'
  } else {
    b.rang = rspTemps(Math.max(0, (server.tickCount - RAL.tickDepart) / 20))
    b.devant = enCourse.length + ' en course'
    // l'écart entre les 2 premiers : le classement, à droite, dit déjà qui mène et ce qui lui reste
    if (enCourse.length > 1) {
      var ici = q => t.s[Math.max(0, Math.min(t.arrivee, q.idx))], ecart = ici(tete) - ici(enCourse[1])
      b.obj = ecart < 10 ? 'N° ' + tete.n + ' et n° ' + enCourse[1].n + ' roue contre roue' : 'N° ' + enCourse[1].n + ' à ' + rlpDist(ecart) + ' derrière le n° ' + tete.n
    } else if (tete) b.obj = 'N° ' + tete.n + ' seul en course'
  }
  return b
}

// À droite : une ligne par équipage, sa couleur (la même que son point sur la route), ce qui lui reste jusqu'à Coconi, ou son temps.
function rlpClassement(rangs, t) {
  return { q: 'classement', titre: 'Course en direct', mode: 'complet', l: rangs.slice(0, 12).map((q, k) => ({
    r: '' + (k + 1), c: rspHexa(rspCouleurEquipage(q)[1]), n: 'n° ' + q.n + ' ' + rlpNomCourt(q),
    d: q.fini ? rspTemps(q.fini) : rlpDist(t.s[t.arrivee] - t.s[Math.max(0, Math.min(t.arrivee, q.idx))]) })) }
}

function rlpDirect(server, s, rangs, st) {
  if (typeof rspHud !== 'function' || !rangs.length) { st.vus = 0; return }
  var t = ralTrace(), eq = null, barre = null, liste = null, n = 0
  if (!RLP.zones) {
    var a = ralPoint(RALLYE.grilleIdx + RALLYE.grillePas * 3, 0), b = ralPoint(t.arrivee, 0)
    RLP.zones = [[a.x, a.z, RLP.rayonDepart * RLP.rayonDepart], [b.x, b.z, RLP.rayonArrivee * RLP.rayonArrivee]]
  }
  var z = RLP.zones
  server.players.forEach(p => {
    var x = p.x, pz = p.z, da = (x - z[0][0]) * (x - z[0][0]) + (pz - z[0][1]) * (pz - z[0][1]), db = (x - z[1][0]) * (x - z[1][0]) + (pz - z[1][1]) * (pz - z[1][1])
    if (da > z[0][2] && db > z[1][2]) return
    if (!eq) eq = rlpEquipiers()
    if (eq['' + p.username] || ('' + p.level.dimension) != 'minecraft:overworld' || rlpOccupe(p)) return
    if (!barre) { barre = rlpBarre(server, s, rangs, t); barre.t = 'epreuve'; barre.da = 'course'; liste = rlpClassement(rangs, t); liste.t = 'epreuve'; liste.da = 'course' }
    // les deux à chaque seconde (le chrono avance seconde par seconde) : 11 µs par envoi pour 12 équipages, mesuré au banc
    atheriaHud(p, barre)
    atheriaHud(p, liste)
    n++
  })
  st.vus = n; st.env += 2 * n
}

// ---------- 3. les tableaux des lieux traversés ----------
// Sélecteur des entités de la soirée, borné à « rayon » blocs autour de c : sans borne, chaque commande parcourait toutes
// les entités chargées (5 ms par seconde pendant les fusées de la station Total, mesuré au banc).
function rlpSel(tags, c, rayon) { return '@e[' + tags + ',tag=' + RAL.marque + ',x=' + Math.floor(c[0]) + ',y=' + Math.floor(c[1]) + ',z=' + Math.floor(c[2]) + ',distance=..' + rayon + ']' }
function rlpF(v) { return (Math.round(v * 10000) / 10000) + 'f' }

// La barrière du péage : 5 tronçons rouges et blancs qui tournent autour du pied, à gauche de la voie. Rend, pour un angle
// (0 = fermée, à l'horizontale), la rotation commune et le décalage de chaque tronçon.
function rlpBarrierePose(i, angle) {
  var t = ralTrace(), lx = -t.dz[i], lz = t.dx[i], a = Math.atan2(-lz, lx), th = angle * Math.PI / 180
  var sy = Math.sin(a / 2), cy = Math.cos(a / 2), sz = Math.sin(th / 2), cz = Math.cos(th / 2), tr = []
  for (var k = 0; k < RLP.barriere.long; k++) {
    var X = k, Y = -0.11, Z = -0.11, x1 = X * Math.cos(th) - Y * Math.sin(th), y1 = X * Math.sin(th) + Y * Math.cos(th)
    tr.push([x1 * Math.cos(a) + Z * Math.sin(a), y1, -x1 * Math.sin(a) + Z * Math.cos(a)])
  }
  return { rot: '[' + rlpF(sy * sz) + ',' + rlpF(sy * cz) + ',' + rlpF(cy * sz) + ',' + rlpF(cy * cz) + ']', tr: tr }
}
function rlpBarriereNbt(pose, k) {
  return 'transformation:{scale:[1f,0.22f,0.22f],translation:[' + rlpF(pose.tr[k][0]) + ',' + rlpF(pose.tr[k][1]) + ',' + rlpF(pose.tr[k][2]) + '],left_rotation:' + pose.rot + ',right_rotation:[0f,0f,0f,1f]}'
}
function rlpBarrierePoser(server) {
  var B = RLP.barriere, i = ralTrace().portes[2] - B.recul, c = rspPos(i, -B.long / 2, B.haut, 0), pose = rlpBarrierePose(i, 0)
  for (var k = 0; k < B.long; k++) rspCmd(server, 'summon minecraft:block_display ' + rspN(c[0]) + ' ' + rspN(c[1]) + ' ' + rspN(c[2]) + ' {block_state:{Name:"' + (k % 2 ? 'minecraft:white_concrete' : 'minecraft:red_concrete') + '"},' +
    rlpBarriereNbt(pose, k) + ',brightness:{sky:15,block:15},view_range:3f,Tags:["atheria_live","' + RAL.marque + '","rlp","rlp_bar","rlp_bar_' + k + '"]}')
  rspPiece(server, i, -B.long / 2, 0, 0, 'minecraft:black_concrete', [0.4, B.haut + 0.25, 0.4], ['rlp', 'rlp_bar'])
}
function rlpBarriereAngle(server, angle, ticks) {
  var B = RLP.barriere, pose = rlpBarrierePose(ralTrace().portes[2] - B.recul, angle)
  var c = rspPos(ralTrace().portes[2] - B.recul, -B.long / 2, B.haut, 0)
  for (var k = 0; k < B.long; k++) rspCmd(server, 'execute as ' + rlpSel('type=minecraft:block_display,tag=rlp_bar_' + k, c, 6) + ' run data merge entity @s {start_interpolation:0,interpolation_duration:' + ticks + ',' + rlpBarriereNbt(pose, k) + '}')
}
// Levée en deux temps de 10 ticks : le jeu fait glisser chaque tronçon en ligne droite entre deux poses, et d'un seul
// coup la barre semblait raccourcir d'un quart à mi-course.
function rlpBarriereLever(server, st) {
  var B = RLP.barriere, c = rspPos(ralTrace().portes[2] - B.recul, -B.long / 2, B.haut, 0)
  st.bar = 2; st.barS = RAL.s
  rlpBarriereAngle(server, B.angle / 2, 10)
  server.scheduleInTicks(10, () => { try { if (RAL.on && RAL.pub4 && RAL.pub4.bar == 2) rlpBarriereAngle(server, B.angle, 10) } catch (e) { } })
  rspSon(server, c, 'minecraft:block.iron_trapdoor.open', 70, 1.8, 0.6)
  rspSon(server, c, 'minecraft:block.chain.break', 70, 1.4, 0.7)
  rspCmd(server, 'particle minecraft:poof ' + rspN(c[0]) + ' ' + rspN(c[1]) + ' ' + rspN(c[2]) + ' 0.3 0.3 0.3 0.02 12 force')
  rspCmd(server, 'execute as ' + rlpSel('tag=ral_public,tag=ral_g2', c, 48) + ' run atheria_emote @s sp_provoquer 0')
}

// Une seconde d'un tableau : k = secondes depuis son début.
function rlpTableau(server, g, ig, k, st) {
  var demi = rspDemi(ig), ici = rspPos(ig - 5, 0, 0, 0)
  if (g == 1) {
    // station Total : chaque survivant lève une fusée à main, qui fume à sa couleur et se balance
    if (!st.pose[1]) {
      st.pose[1] = 1
      RLP.fusees.forEach((f, v) => rspCmd(server, 'execute at ' + rlpSel('tag=ral_public,tag=ral_g1,tag=ral_v' + v, ici, 48) + ' run summon minecraft:block_display ~ ~2.2 ~ {block_state:{Name:"' + f[0] + '"},' +
        'transformation:{scale:[0.12f,0.6f,0.12f],translation:[-0.06f,0f,-0.06f],left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f]},brightness:{sky:15,block:15},view_range:2f,' +
        'Tags:["atheria_live","' + RAL.marque + '","rlp","rlp_fusee","rlp_f' + v + '"]}'))
      rspSon(server, rspPos(ig, 0, 2, 0), 'minecraft:item.firecharge.use', 80, 1.6, 0.8)
    }
    RLP.fusees.forEach((f, v) => {
      var sel = rlpSel('type=minecraft:block_display,tag=rlp_f' + v, ici, 48), sens = (k + v) % 2 ? 1 : -1
      rspCmd(server, 'execute at ' + sel + ' run particle minecraft:dust{color:[' + f[1].toFixed(2) + ',' + f[2].toFixed(2) + ',' + f[3].toFixed(2) + '],scale:1.8} ~ ~0.8 ~ 0.14 0.4 0.14 0 12 force')
      rspCmd(server, 'execute as ' + sel + ' run data merge entity @s {start_interpolation:0,interpolation_duration:18,transformation:{left_rotation:[0f,0f,' + rlpF(sens * 0.19) + ',0.9816f]}}')
    })
    if (k % 4 == 0) rspCmd(server, 'execute as ' + rlpSel('tag=ral_public,tag=ral_g1', ici, 48) + ' run atheria_emote @s sp_bras_tendus 80')
  } else if (g == 3) {
    // camp de la RN1 : la patrouille salue et tire ses fusées éclairantes, 3 d'un côté puis 2 de l'autre
    var tir = (j, cote, dans) => server.scheduleInTicks(dans, () => {
      try { if (RAL.on) rspFusee(server, rspPos(ig - 14 + j * 9, cote * (demi + 4), 1, 0), [16777215, 16774560], j % 2 ? 'small_ball' : 'large_ball', 34 + j * 2) } catch (e) { }
    })
    if (k == 0) { for (var j = 0; j < 3; j++) tir(j, 1, j * 8); rspCmd(server, 'execute as ' + rlpSel('tag=ral_public,tag=ral_g3', ici, 48) + ' run atheria_emote @s sp_salut_militaire 80') }
    if (k == 3) for (var j2 = 0; j2 < 2; j2++) tir(j2, -1, j2 * 10)
    // la lueur qui redescend après chaque salve
    if (k == 2 || k == 5) { var h = rspPos(ig - 5, (k == 2 ? 1 : -1) * (demi + 4), 34, 0); rspCmd(server, 'particle minecraft:end_rod ' + rspN(h[0]) + ' ' + rspN(h[1]) + ' ' + rspN(h[2]) + ' 5 2.5 5 0.02 60 force') }
  } else if (g == 4) {
    // Coconi : les habitants lancent des pétales, qui tombent sur les 45 derniers blocs de la route
    ;[-40, -22, -6].forEach(d => { var c = rspPos(ig + d, 0, 6, 0); rspCmd(server, 'particle minecraft:cherry_leaves ' + rspN(c[0]) + ' ' + rspN(c[1]) + ' ' + rspN(c[2]) + ' ' + (demi + 3) + ' 1 ' + (demi + 3) + ' 0 45 force') })
    rspCmd(server, 'execute at ' + rlpSel('tag=ral_public,tag=ral_g4', ici, 48) + ' run particle minecraft:cherry_leaves ~ ~2.5 ~ 0.5 0.4 0.5 0 6 force')
    if (k % 3 == 0) rspCmd(server, 'execute as ' + rlpSel('tag=ral_public,tag=ral_g4', ici, 48) + ' run atheria_emote @s sp_bras_tendus 60')
  }
}

function rlpTableaux(server, s, rangs, st) {
  var t = ralTrace(), tete = rangs.find(q => !q.fini) || null
  for (var g = 1; g <= 4; g++) {
    var ig = g == 4 ? t.arrivee : t.portes[g], T = RLP.tableaux[g], d = st.tab[g]
    if (d == null) {
      // le groupe du lieu est posé par le spectacle quand ses chunks sont chargés : sans lui, pas de tableau
      if (!tete || !RAL.public || !RAL.public[g] || ig - tete.idx > T.avant || ig - tete.idx < -10) continue
      st.tab[g] = d = s
      if (g == 2) { if (ig - tete.idx > RLP.barriere.leve + 20) { rlpBarrierePoser(server); st.bar = 1 } else st.bar = 3 }
    }
    if (g == 2) {
      // la pose finale est redonnée une fois, une seconde après la levée (un /reload a pu perdre son deuxième temps)
      if (st.bar == 2 && s > st.barS) { rlpBarriereAngle(server, RLP.barriere.angle, 5); st.bar = 4 }
    } else if (s - d <= T.duree) rlpTableau(server, g, ig, s - d, st)
    else if (g == 1 && st.pose[1] == 1) { st.pose[1] = 2; rspCmd(server, 'kill ' + rlpSel('type=minecraft:block_display,tag=rlp_fusee', rspPos(ig - 5, 0, 0, 0), 48)) }
  }
}

RAL_LOTS.public = {
  debut: ctx => { RAL.pub4 = null; rlpEtat() },
  // les phrases que la course dit elle-même : seule leur heure est notée, pour la cadence (et qui elles nomment en tête)
  grille: (ctx, equipages, avantMs) => { rlpEtat().dernier = RAL.s },
  arrivee: (server, q, tick) => { rlpEtat().dernier = RAL.s },
  abandon: (server, q) => { if (RAL.phase == 'course') rlpEtat().dernier = RAL.s },
  porte: (server, q, tick) => { if (RAL.premiers[q.porte] == q.n) { var st = rlpEtat(); st.dernier = RAL.s; st.annonce = q.n } },
  depart: server => {
    var t = ralTrace(), n = RAL.voitures.filter(q => !q.abandon && !q.retiree && q.membres.length).length
    rlpCarte(server, 'Feu vert sur la côte nord : ' + (n > 1 ? n + ' équipages s\'élancent' : '1 équipage s\'élance seul') + ' pour le grand tour, ' +
      ('' + Math.round(t.s[t.arrivee] / 100) / 10).replace('.', ',') + ' km jusqu\'au plateau du sud.')
  },
  tete: (server, q, avant) => { var st = rlpEtat(); st.avant = avant || 0; st.teteS = RAL.s },
  dernierKm: (server, q) => {
    var st = rlpEtat(), t = ralTrace(), second = null
    RAL.voitures.forEach(o => { if (o.n != q.n && !o.abandon && !o.retiree && !o.fini && (!second || o.idx > second.idx)) second = o })
    st.annonce = q.n
    rlpCarte(server, second ? 'Dernier kilomètre : l\'équipage n° ' + q.n + ' (' + rlpNoms(q) + ') est en tête, le n° ' + second.n + ' à ' + rlpDist(Math.max(0, t.s[q.idx] - t.s[second.idx])) + ' derrière.'
      : 'Dernier kilomètre pour l\'équipage n° ' + q.n + ' (' + rlpNoms(q) + '), seul en course vers l\'arrivée.')
  },
  // La barrière du péage se lève au tick près (le reste du lot vit à la seconde). Tant qu'elle n'est pas fermée et en
  // attente, ce sont 3 lectures de variables ; ensuite une boucle sur les équipages, sans aucun appel au jeu.
  tick: (server, tick) => {
    var st = RAL.pub4
    if (!st || st.bar != 1 || tick % 2 || RAL.phase != 'course') return
    var ig = ralTrace().portes[2], m = -1
    for (var i = 0; i < RAL.voitures.length; i++) { var q = RAL.voitures[i]; if (!q.abandon && !q.retiree && !q.fini && q.idx > m && q.idx < ig + 20) m = q.idx }
    if (m >= ig - RLP.barriere.leve) rlpBarriereLever(server, st)
  },
  course: (ctx, s, rangs) => {
    var server = ctx.server, st = rlpEtat(), a = RLP.Instant ? RLP.Instant.now() : null
    rlpTete(server, s, rangs, st)
    rlpDirect(server, s, rangs, st)
    rlpTableaux(server, s, rangs, st)
    // coût du lot, lu au banc : RAL.pub4.us / RAL.pub4.app = microsecondes par seconde de course
    if (a) { var b = RLP.Instant.now(); st.us += Math.round(((b.getEpochSecond() - a.getEpochSecond()) * 1e9 + (b.getNano() - a.getNano())) / 1000); st.app++ }
  },
  // les interfaces s'effacent seules (et le spectacle envoie « fin » à tous) ; les entités du lot partent ici, puis avec la purge de la soirée
  fin: server => { if (RAL.marque) rspCmd(server, 'kill @e[type=minecraft:block_display,tag=rlp,tag=' + RAL.marque + ']') }
}
