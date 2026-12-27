// Rallye de la RN1, lot 6 « helico » : l'hélicoptère de la PAF (choix de Mika du 25/12, maquette 1).
//  - au paddock, il est posé près du portique, pilote à bord ;
//  - pendant le film de la grille, son rotor démarre, il décolle et vient éclairer les voitures sous le titre ;
//  - au feu vert il part avec la course : il vole au-dessus de la voiture de tête, projecteur sur elle, et passe à l'autre
//    voiture dès que la tête change ;
//  - à l'arrivée il éclaire la ligne, puis se met en toile de fond du podium, derrière son mur, lampe allumée.
//
// L'appareil est celui du mod Jurassic Reborn (jurassicreborn:arrival_helicopter), avec son rotor et son bruit d'origine.
// Il ne vole pas avec la physique du mod : il est PASSAGER d'une entité d'affichage vide que ce script déplace à chaque
// tick, et que le jeu de chaque joueur lisse (teleport_duration). Son pilote, un garde de la PAF
// assis à la place 0, fait tourner le rotor au bon régime (sans pilote, le mod coupe le moteur). Le faisceau, la tache au sol et l'éclat de la lampe sont 3 caractères
// de la police atheria:rallye (sources/atheria-rallye/lumieres.py) : aucune lumière dynamique, rien à recalculer chez les
// joueurs. Tout porte la marque de la soirée (retiré à la fin, refusé au chargement hors soirée), rien n'est écrit sur la carte.
// Rien dans RAL : après un /reload, l'appareil est refait à la seconde suivante, près de la voiture de tête.
var RHL = {
  haut: 13,             // blocs entre la route, sous la voiture de tête, et l'appareil
  marge: 5,             // blocs libres au-dessus du plus haut obstacle du trajet (arbres, immeubles, pylônes)
  avance: 2,            // ticks d'avance : le retard que prend le lissage chez les joueurs
  raideur: 0.12, accel: 0.07, vitMax: 2.4,   // poursuite : ressort sans rebond, blocs par tick
  pilote: 'garde_13_chauffeur_convoi',
  sol: [2476.5, 68, -2863.5], solLacet: -90, // esplanade plate à droite de la grille, juste avant le portique
  grille: 56,           // point du tracé au-dessus duquel il éclaire la grille
  podSud: 13, podHaut: 19,   // au podium : blocs derrière la marche des vainqueurs, hauteur au-dessus du sol
  tache: 3.6,           // taille de la tache de lumière (1 = 2 blocs de large)
  cone: 2.7             // largeur du faisceau (1 = 2,5 blocs en bas)
}
var RHL_S = null   // l'appareil et son vol ; objets du jeu, jamais dans RAL
var RHL_MS = { ms: 0, n: 0, max: 0, vu: [] }   // mesure du banc : temps passé, pire tick, changements de voiture

function rhlVole() { return !!(RHL_S && RHL_S.phase == 'suit') }
function rhlTexte(car) { return 'text:\'{"text":"' + car + '","font":"atheria:rallye"}\',background:0,shadow:0b,see_through:0b,default_background:0b,brightness:{sky:15,block:15},view_range:4f' }
function rhlForme(dec, ech, rot) {
  return 'transformation:{translation:[' + dec.map(v => rspN(v) + 'f').join(',') + '],scale:[' + ech.map(v => rspN(v) + 'f').join(',') + '],left_rotation:[' + (rot || [0, 0, 0, 1]).map(v => v.toFixed(4) + 'f').join(',') + '],right_rotation:[0f,0f,0f,1f]}'
}
// la tache de lumière couchée sur la route : lacet et pente en radians
function rhlCouchee(cap, pente) {
  var a = -Math.PI / 4 - pente / 2, b = cap / 2, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b)
  return [cb * sa, sb * ca, -sb * sa, cb * ca]
}

function rhlPoser(server, p, lacet) {
  rhlRetirer(server)
  var level = server.overworld()
  var creer = (type, tag, nbt) => {
    var e = level.createEntity(type)
    if (e == null) return null
    e.setPos(p[0], p[1], p[2])
    e.mergeNbt(nbt)
    e.addTag('atheria_live'); e.addTag(RAL.marque); e.addTag('ral_helico'); e.addTag(tag)
    return e
  }
  var heli = creer('jurassicreborn:arrival_helicopter', 'ral_heli', '{Health:40f,Invulnerable:1b}')
  if (heli == null) return null
  heli.setYaw(lacet)
  var porteur = creer('minecraft:item_display', 'ral_heli_porteur', '{teleport_duration:3}')
  var cone = creer('minecraft:text_display', 'ral_heli_cone', '{' + rhlTexte('\ue901') + ',billboard:"vertical",' + rhlForme([0, 0.4, 0], [0, 0, 0]) + '}')
  var lampe = creer('minecraft:text_display', 'ral_heli_lampe', '{' + rhlTexte('\ue903') + ',billboard:"center",' + rhlForme([0, 0.3, 0], [0, 0, 0]) + '}')
  var tache = creer('minecraft:text_display', 'ral_heli_tache', '{teleport_duration:3,' + rhlTexte('\ue902') + ',billboard:"fixed",' + rhlForme([0, 0, 0], [0, 0, 0]) + '}')
  ;[porteur, heli, cone, lampe, tache].forEach(e => e.spawn())
  ;[heli, cone, lampe].forEach(e => e.startRiding(porteur, true))
  // le pilote : un garde de la PAF, assis à la place 0
  var pilote = null
  rspPnj(server, p, lacet, RHL.pilote, 'Pilote de la PAF', ['ral_helico', 'ral_heli_pilote'])
  level.getEntitiesWithin(AABB.of(p[0] - 2, p[1] - 2, p[2] - 2, p[0] + 2, p[1] + 3, p[2] + 2)).forEach(e => { if (e.tags.contains('ral_heli_pilote') && e.tags.contains(RAL.marque)) pilote = e })
  if (pilote != null) {
    pilote.startRiding(heli, true)
    heli.tryPutInSeat(pilote, 0, false)
    // les 4 autres places sont prises aussi : posé au paddock, un clic y ferait monter le joueur
    for (var k = 1; k < 5; k++) heli.setSeat('' + k, '' + pilote.getId())
  }
  RHL_S = { phase: 'pose', porteur: porteur, heli: heli, pilote: pilote, cone: cone, lampe: lampe, tache: tache,
    x: p[0], y: p[1], z: p[2], vx: 0, vy: 0, vz: 0, lacet: lacet, tx: p[0], ty: p[1], tz: p[2], feu: false, long: 0, pente: 0, cap: 0, but: 0, plafond: 0, i: 0 }
  return RHL_S
}
function rhlRetirer(server) {
  RHL_S = null
  server.overworld().getEntities().forEach(e => { if (e.tags.contains('ral_helico')) e.discard() })
}

// La plus haute surface (arbres compris) autour d'un point ; -999 si le tronçon n'est pas chargé
function rhlSurface(level, x, z) {
  if (!RHL.H) RHL.H = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types').MOTION_BLOCKING
  x = Math.floor(x); z = Math.floor(z)
  return level.hasChunk(x >> 4, z >> 4) ? level.getHeight(RHL.H, x, z) : -999
}
// Le plus haut obstacle du trajet : autour de l'appareil, puis le long de la route devant la voiture suivie
function rhlObstacle(level, S, i) {
  var t = ralTrace(), h = -999, voir = (x, z) => { h = Math.max(h, rhlSurface(level, x, z)) }
  ;[[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]].forEach(d => voir(S.x + d[0], S.z + d[1]))
  for (var k = 8; i >= 0 && k <= 56; k += 8) { var j = Math.min(t.n - 1, i + k); [-4, 0, 4].forEach(l => voir(t.x[j] - t.dz[j] * l, t.z[j] + t.dx[j] * l)) }
  return h
}
// hauteur moyenne de la route autour du point i du tracé
function rhlRoute(i) {
  var t = ralTrace(), s = 0, n = 0
  for (var j = Math.max(0, i - 3); j <= Math.min(t.n - 1, i + 3); j++) { s += t.y[j]; n++ }
  return s / n
}

// Où l'appareil doit aller : { x, z, sol, vx, vz, i (point du tracé, -1 hors de la route), haut, cap (nez à l'arrêt), large (lumière) }
function rhlBut(server, S) {
  var t = ralTrace(), c
  if (S.phase == 'pose') return { x: RHL.sol[0], z: RHL.sol[2], sol: RHL.sol[1], vx: 0, vz: 0, i: -1, haut: 0 }
  if (S.phase == 'grille') { c = ralPoint(RHL.grille, 0); return { x: c.x, z: c.z, sol: c.y, vx: 0, vz: 0, i: RHL.grille, cap: 0, haut: RHL.haut + 2, large: 1.3 } }
  if (RAL.phase == 'podium') {
    // derrière le mur du podium, en toile de fond des plans des vainqueurs, nez vers le public. Faisceau éteint : chaque
    // marche a déjà sa colonne de lumière, et le trophée attend au-dessus des vainqueurs ; la lampe reste allumée
    c = rspPod(0, 0, RHL.podSud)
    return { x: c[0], z: c[2], sol: c[1], vx: 0, vz: 0, i: -1, cap: 180, haut: RHL.podHaut, eteint: true }
  }
  var q = RAL.tete ? RAL.voitures.find(o => o.n == RAL.tete) : null
  if (!q && !RAL.arrivees) RAL.voitures.forEach(o => { if (o.membres.length && !o.retiree && !o.abandon && (!q || o.idx > q.idx)) q = o })
  var v = q ? ralV(server, q) : null
  if (v != null) {
    var f = RMTS.K / 20, vx = v.motion.x * f, vz = v.motion.z * f
    if (S.but != q.n) { if (RHL_MS.vu.length < 60) RHL_MS.vu.push(RAL.s + ':' + S.but + '>' + q.n); S.but = q.n }
    return { x: v.position.x + vx * RHL.avance, z: v.position.z + vz * RHL.avance, sol: rhlRoute(q.idx), vx: vx, vz: vz, i: q.idx, haut: RHL.haut }
  }
  if (!RAL.arrivees) return { x: S.x, z: S.z, sol: S.sol, vx: 0, vz: 0, i: -1, haut: RHL.haut }   // voiture introuvable : il attend sur place
  c = ralPoint(t.arrivee, 0)
  return { x: c.x, z: c.z, sol: c.y, vx: 0, vz: 0, i: t.arrivee, haut: RHL.haut + 2, large: 1.3 }
}

function rhlTick(server, tick) {
  var S = RHL_S, level = server.overworld()
  if (S.heli.isRemoved() || S.porteur.isRemoved()) { rhlRetirer(server); return }
  if (S.phase == 'pose') return
  S.heli.isFlying = true   // au sol, le mod l'éteint à chaque tick : rallumé ici, le rotor tourne avant le décollage
  if (S.phase == 'moteur') return
  var b = rhlBut(server, S), borne = (v, m) => v > m ? m : v < -m ? -m : v
  // de loin, il ne plonge pas vers la route de la voiture suivante avant d'y être : l'altitude suit l'obstacle le plus haut
  if (tick % 4 == 0 || !S.plafond) S.plafond = rhlObstacle(level, S, b.i)
  var ty = Math.max(b.sol + b.haut, S.plafond + RHL.marge) + 0.4 * Math.sin(tick / 23)
  var tx = b.x + Math.sin(tick / 37), tz = b.z + Math.cos(tick / 41), w = RHL.raideur
  var ax = w * w * (tx - S.x) + 2 * w * (b.vx - S.vx), az = w * w * (tz - S.z) + 2 * w * (b.vz - S.vz), a = Math.sqrt(ax * ax + az * az)
  if (a > RHL.accel) { ax *= RHL.accel / a; az *= RHL.accel / a }
  S.vx += ax; S.vz += az
  var vit = Math.sqrt(S.vx * S.vx + S.vz * S.vz)
  if (vit > RHL.vitMax) { S.vx *= RHL.vitMax / vit; S.vz *= RHL.vitMax / vit }
  S.vy = borne(S.vy + borne(0.01 * (ty - S.y) - 0.2 * S.vy, 0.05), 0.7)
  S.x += S.vx; S.y += S.vy; S.z += S.vz
  S.porteur.setPos(S.x, S.y, S.z)
  // le nez suit la marche ; à l'arrêt, il se tourne vers son sujet (b.cap). 4 degrés par tick au plus
  if (vit > 0.3 || b.cap != null) {
    var dl = (((vit > 0.3 ? Math.atan2(-S.vx, S.vz) * 180 / Math.PI : b.cap) - S.lacet) % 360 + 540) % 360 - 180
    S.lacet += borne(dl * 0.12, 4)
    S.heli.setYaw(S.lacet)
  }
  // la lumière : la tache reste sur la route, à la verticale de l'appareil ; le faisceau s'étire jusqu'à elle
  var sol = b.sol, i = b.i, pente = 0, cap = 0
  if (i >= 0) {
    var t = ralTrace(), d2 = 1e9
    for (var j = Math.max(0, b.i - 40); j <= Math.min(t.n - 1, b.i + 40); j += 2) { var dx = t.x[j] - S.x, dz = t.z[j] - S.z, d = dx * dx + dz * dz; if (d < d2) { d2 = d; i = j } }
    var p0 = Math.max(0, i - 6), p1 = Math.min(t.n - 1, i + 6)
    sol = rhlRoute(i)
    pente = Math.atan2(rhlRoute(p1) - rhlRoute(p0), Math.max(1, t.s[p1] - t.s[p0]))
    cap = Math.atan2(t.dx[i], t.dz[i])
  }
  S.sol = S.sol == null ? sol : S.sol + borne(sol - S.sol, 0.5)
  S.tache.setPos(S.x, S.sol + 0.1, S.z)
  if (tick % 4) return
  var long = S.feu && !b.eteint ? S.y + 0.4 - S.sol : 0, large = b.large || 1
  if (Math.abs(long - S.long) > 0.3 || large != S.large)
    S.cone.mergeNbt('{start_interpolation:0,interpolation_duration:5,' + rhlForme([0, 0.4, 0], long ? [RHL.cone * large, long / 5, RHL.cone * large] : [0, 0, 0]) + '}')
  if (S.feu != S.lampeVue) { S.lampeVue = S.feu; S.lampe.mergeNbt('{start_interpolation:0,interpolation_duration:5,' + rhlForme([0, 0.3, 0], S.feu ? [2.4, 2.4, 2.4] : [0, 0, 0]) + '}') }
  if (!S.long != !long || large != S.large || Math.abs(pente - S.pente) > 0.03 || Math.abs(cap - S.cap) > 0.15) {
    var e = long ? RHL.tache * large : 0
    S.tache.mergeNbt('{start_interpolation:0,interpolation_duration:5,' + rhlForme([0, 0, 0], [e, e, e], rhlCouchee(cap, pente)) + '}')
    S.pente = pente; S.cap = cap
  }
  S.long = long; S.large = large
}

RAL_LOTS.helico = {
  debut: ctx => { RHL_MS = { ms: 0, n: 0, max: 0, vu: [] }; rhlPoser(ctx.server, RHL.sol, RHL.solLacet) },
  // le film de la grille : le rotor démarre pendant la présentation des équipages, puis il décolle pour être au-dessus des
  // voitures quand le titre tombe (avantMs : du début de la grille à la première note, donc au titre)
  grille: (ctx, equipages, avantMs) => {
    var server = ctx.server, S = RHL_S, a = (ms, fn) => server.scheduleInTicks(Math.max(1, Math.round(ms / 50)), () => { if (RAL.on && RHL_S === S && S && RAL.phase == 'grille') fn() })
    if (!S) return
    a((avantMs || 6000) - 9000, () => { S.phase = 'moteur' })
    a((avantMs || 6000) - 5500, () => { S.phase = 'grille' })
    a((avantMs || 6000) - 2500, () => { S.feu = true })
  },
  tick: (server, tick) => {
    if (!RHL_S || RAL.phase == 'paddock') return
    var t0 = Date.now()
    rhlTick(server, tick)
    var d = Date.now() - t0
    RHL_MS.ms += d; RHL_MS.n++; if (d > RHL_MS.max) RHL_MS.max = d
  },
  // chaque seconde de course : il suit ; refait près de la voiture de tête s'il a disparu (/reload, tronçon déchargé)
  course: (ctx, s, rangs) => {
    var S = RHL_S
    if (!S) {
      var q = rangs.find(o => !o.fini && o.px != null)
      if (!q) return
      var c = ralPoint(Math.max(0, q.idx - 20), 0)
      S = rhlPoser(ctx.server, [c.x, Math.max(c.y + RHL.haut, rhlSurface(ctx.server.overworld(), c.x, c.z) + RHL.marge), c.z], 0)
      if (!S) return
    }
    S.phase = 'suit'; S.feu = true
    if (S.heli.getHealth() < 40) S.heli.setHealth(40)   // pales contre un feuillage : le mod l'abîme, il ne doit jamais tomber
  },
  fin: server => { rhlRetirer(server) }
}
