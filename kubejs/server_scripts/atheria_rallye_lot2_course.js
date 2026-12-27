// Rallye de la RN1, lot 2 « course » : ce qui se voit pendant que les voitures roulent.
//  1. La balise de la tête de course : une colonne de lumière dorée et une couronne au-dessus de la voiture de tête. À
//     chaque changement de tête : éclair, son, et la balise saute sur la nouvelle voiture.
//  2. La prochaine porte de chaque équipage en arche de lumière : des particules envoyées à ses seuls joueurs ; elle
//     passe au vert quand il la franchit.
//  3. Une couleur par équipage : la traînée derrière ses roues (sa barre et le podium : atheria_rallye_spectacle.js).
//  4. Le dernier kilomètre : une arche rouge, puis une fusée tous les 50 blocs au passage de la voiture de tête.
// Rien n'est écrit sur la carte : la balise, les nuages de traînée et l'arche rouge sont des entités étiquetées comme
// tout le décor de la soirée (retirées à la fin, refusées au chargement hors soirée) ; le reste : particules et sons.
// État : RAL.course (données simples, repris tel quel après un /reload). Objets du jeu en cache : RL_COURSE (jamais dans
// RAL). Aucun paquet d'interface : un jeu resté en HUD 1.1.31 voit exactement la même chose.
// Coût : rien ne suit les voitures depuis le script. La balise et le nuage de traînée sont PASSAGERS de l'entité de la
// voiture (mts:builder_existing) : le jeu les déplace avec elle, chez chaque joueur, et c'est le jeu du joueur qui
// fabrique les particules de la traînée. Un envoi de particules à un joueur coûte un paquet par joueur : il n'en reste
// que pour l'arche de lumière (7 paquets par joueur, toutes les 1,5 s, à moins de 180 blocs de sa porte).
// shortcut: jamais vu sur un vrai jeu (banc sans écran) ; à vérifier à l'image : la balise et la traînée suivent bien la
// voiture chez le joueur. Lot coupé à la main (/rallye lot course non) : le socle n'appelle plus le lot, la balise reste
// sur la voiture qui la portait jusqu'à la fin de l'épreuve ; les nuages de traînée s'éteignent seuls en 2 minutes.

var RLC = {
  baliseHaut: 3.4,     // bas de la couronne au-dessus du point de la voiture : au-dessus du toit, hors de la vue du pilote
  trainRayon: 0.75,    // rayon du nuage sous la voiture : 2 grains de poudre par tick, laissés derrière elle quand elle roule
  trainTaille: 1.6,    // taille des grains (ils vivent 1 à 3 secondes)
  trainVie: 2400,      // un nuage se retire seul après 2 minutes et est refait : un nuage perdu ne reste jamais longtemps
  archePas: 30,        // arche de lumière : redessinée toutes les 1,5 s (une étincelle vit 3 secondes)
  archeVue: 180,       // blocs de route avant la porte à partir desquels l'équipage voit son arche
  fusees: 19, fuseeTous: 50,   // dernier kilomètre : une fusée tous les 50 blocs, de 950 à 50 blocs de la ligne
  fuseeAvance: 28      // points du tracé avant la fusée où elle part : elle éclate quand la voiture de tête passe
}
var RL_COURSE = { c: null, bal: null, por: {}, tr: {}, poudre: {}, vert: {}, ikm: -1, ifus: null, ms: 0, msF: 0, msS: 0, ticks: 0, java: 0, vu: {}, tetes: [] }

function rlcEtat() { return RAL.on ? (RAL.course || (RAL.course = { tete: 0, km: 0, fus: 0 })) : null }
function rlcClasses() {
  var c = RL_COURSE.c
  if (!c) {
    var T = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
    c = RL_COURSE.c = { D: Java.loadClass('net.minecraft.core.particles.DustParticleOptions'), V: Java.loadClass('org.joml.Vector3f'), rod: T.END_ROD, totem: T.TOTEM_OF_UNDYING }
  }
  return c
}
function rlcPoudre(rgb, taille) {
  var cle = rgb + '/' + taille, o = RL_COURSE.poudre[cle]
  if (!o) { var c = rlcClasses(), D = c.D, V = c.V; o = RL_COURSE.poudre[cle] = new D(new V(((rgb >> 16) & 255) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255), taille) }
  return o
}
// compteurs de contrôle (banc et réglage) : par équipage, arches dessinées, dernière porte, destinataires, éclats verts, nuages posés
function rlcVu(n) { return RL_COURSE.vu[n] || (RL_COURSE.vu[n] = { a: 0, ig: 0, j: 0, v: 0, t: 0 }) }
function rlcEquipage(n) { var V = RAL.voitures || []; for (var k = 0; k < V.length; k++) if (V[k].n == n) return V[k]; return null }
function rlcRoule(q) { return !q.fini && !q.abandon && !q.retiree }
function rlcEnCourse() { var n = 0; (RAL.voitures || []).forEach(q => { if (rlcRoule(q) && q.membres.length) n++ }); return n }
function rlcMarquer(e, tag) { e.addTag('atheria_live'); e.addTag(RAL.marque); e.addTag(tag) }
// L'entité du jeu qui porte la voiture de l'équipage (elle est toujours au point de la voiture). Gardée en cache.
function rlcPorteur(server, q) {
  var v = RAL_V[q.n]
  if (v == null) return null
  var c = RL_COURSE.por[q.n]
  if (c && c.v === v && !c.b.isRemoved()) return c.b
  if (!v.isValid) return null
  var P = v.position, x = P.x, y = P.y, z = P.z, b = null, d2 = 1
  server.overworld().getEntitiesWithin(AABB.of(x - 1, y - 1, z - 1, x + 1, y + 1, z + 1)).forEach(e => {
    if (('' + e.getType()) != 'mts:builder_existing') return
    var d = (e.x - x) * (e.x - x) + (e.z - z) * (e.z - z)
    if (d < d2) { d2 = d; b = e }
  })
  if (b) RL_COURSE.por[q.n] = { v: v, b: b }
  return b
}

// ---------- 1. la balise de la tête de course ----------
// Une colonne de verre doré (la racine, passagère de la voiture) ; son cœur clair, le bandeau et les 4 pointes de la
// couronne sont passagers de la racine. Aucun appel par tick : le jeu les tient au-dessus de la voiture.
function rlcBalisePoser(server, q) {
  rlcBaliseRetirer(server)
  var b = rlcPorteur(server, q)
  if (!b) return false
  var level = server.overworld(), h = RLC.baliseHaut, x = b.x, y = b.y, z = b.z
  var piece = (bloc, ech, dec) => {
    var e = level.createEntity('minecraft:block_display')
    e.setPos(x, y, z)
    e.mergeNbt('{block_state:{Name:"minecraft:' + bloc + '"},transformation:{scale:[' + ech[0] + 'f,' + ech[1] + 'f,' + ech[2] + 'f],translation:[' + rspN(dec[0]) + 'f,' + rspN(dec[1]) + 'f,' + rspN(dec[2]) +
      'f],left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f]},brightness:{sky:15,block:15},view_range:4f}')
    rlcMarquer(e, 'ral_balise')
    e.spawn()
    return e
  }
  // l'hélicoptère de la PAF (lot 6) vole au-dessus et l'éclaire : son faisceau remplace la colonne, qui le traverserait
  var haut = typeof rhlVole === 'function' && rhlVole() ? 0.6 : 44
  var racine = piece('yellow_stained_glass', [0.5, haut, 0.5], [-0.25, h + (haut < 1 ? 0.3 : 1.2), -0.25])
  var pieces = [['ochre_froglight', [0.16, haut, 0.16], [-0.08, h + (haut < 1 ? 0.3 : 1.2), -0.08]], ['gold_block', [1.3, 0.3, 1.3], [-0.65, h, -0.65]]]
  ;[-1, 1].forEach(a => [-1, 1].forEach(c => pieces.push(['gold_block', [0.26, 0.5, 0.26], [a * 0.52 - 0.13, h + 0.3, c * 0.52 - 0.13]])))
  pieces.forEach(p => piece(p[0], p[1], p[2]).startRiding(racine, true))
  racine.startRiding(b, true)
  RL_COURSE.bal = racine
  return true
}
function rlcBaliseRetirer(server) {
  var bal = RL_COURSE.bal
  RL_COURSE.bal = null
  try { if (bal) { bal.getPassengers().forEach(e => e.discard()); bal.discard() } } catch (e) { }
  // filet : une balise d'avant un /reload, dont la référence est perdue avec le script
  server.runCommandSilent('execute in minecraft:overworld run kill @e[type=minecraft:block_display,tag=ral_balise]')
}
// La balise passe à l'équipage n (0 : plus de balise). `avant` : n° de l'ancienne tête, 0 sans annonce.
function rlcTete(server, n, avant) {
  var S = rlcEtat()
  if (!S || S.tete == n) return
  if (!n) { S.tete = 0; rlcBaliseRetirer(server); return }
  var q = rlcEquipage(n)
  if (!q || !rlcBalisePoser(server, q)) return   // voiture pas encore retrouvée : réessayé à la seconde suivante
  S.tete = n
  if (RL_COURSE.tetes.length < 40) RL_COURSE.tetes.push(RAL.s + ':' + avant + '>' + n)
  // tout est tiré au-dessus du toit : rien dans l'axe du pare-brise de la voiture de tête
  var b = RL_COURSE.bal, x = b.x, y = b.y, z = b.z
  rspCmd(server, 'particle minecraft:wax_on ' + rspN(x) + ' ' + rspN(y + RLC.baliseHaut + 2) + ' ' + rspN(z) + ' 0.5 1 0.5 0.3 30 force')
  if (!avant) return
  rspCmd(server, 'particle minecraft:flash ' + rspN(x) + ' ' + rspN(y + 9) + ' ' + rspN(z) + ' 0 0 0 0 1 force')
  rspCmd(server, 'particle minecraft:electric_spark ' + rspN(x) + ' ' + rspN(y + 14) + ' ' + rspN(z) + ' 0.15 5 0.15 0.05 60 force')
  // le tonnerre pour tous ceux qui roulent à moins de 120 points, plus doux pour les autres que pour les deux concernés
  RAL.voitures.forEach(a => {
    if (!rlcRoule(a) || Math.abs(a.idx - q.idx) > 120) return
    ralEnLigne(server, a).forEach(p => {
      ralSon(server, p, 'minecraft:item.trident.thunder', a.n == n || a.n == avant ? 0.55 : 0.3, 1.35)
      if (a.n == n) ralSon(server, p, 'minecraft:block.beacon.power_select', 0.9, 1.5)
      else if (a.n == avant) ralSon(server, p, 'minecraft:block.beacon.deactivate', 0.8, 1.3)
    })
  })
}

// ---------- 2. la prochaine porte en arche de lumière ----------
// quoi : 0 lumière blanche (la porte à franchir), 1 poudre verte, 2 gerbe verte et or (franchie). Les montants sont à
// plus de 4 blocs de l'axe de la route et la barre à 7 blocs de haut : rien devant le pare-brise, même sous l'arche.
// 7 paquets par joueur : 1 par montant (6 étincelles étalées sur la hauteur), 5 points sur la barre.
function rlcArcheDessiner(level, J, t, ig, quoi) {
  var c = rlcClasses(), demi = rspDemi(ig) + 0.6, lx = -t.dz[ig], lz = t.dx[ig], x = t.x[ig], y = t.y[ig], z = t.z[ig]
  var o = quoi == 1 ? rlcPoudre(0x3DFF6E, 3.2) : quoi == 2 ? c.totem : c.rod, v = quoi == 2 ? 0.3 : quoi == 1 ? 0 : 0.004
  for (var j = 0; j < J.length; j++) {
    var p = J[j]
    for (var cote = -1; cote <= 1; cote += 2) level.sendParticles(p, o, true, x + lx * demi * cote, y + 3.3, z + lz * demi * cote, 6, 0.05, 1.5, 0.05, v)
    for (var k = -2; k <= 2; k++) level.sendParticles(p, o, true, x + lx * demi * k / 2, y + 7, z + lz * demi * k / 2, 2, 0.12, 0.05, 0.12, v)
  }
  RL_COURSE.java += J.length * 7
}
function rlcArche(server, q, t) {
  var g = q.porte + 1
  if (g > t.portes.length - 1) return
  var ig = g == t.portes.length - 1 ? t.arrivee : t.portes[g]
  if (q.idx > ig || t.s[ig] - t.s[q.idx] > RLC.archeVue) return
  var J = ralEnLigne(server, q)
  if (!J.length) return
  var u = rlcVu(q.n); u.a++; u.ig = ig; u.j = J.length
  rlcArcheDessiner(server.overworld(), J, t, ig, 0)
}
function rlcVert(q, ig) { RL_COURSE.vert[q.n] = { ig: ig, n: 3, a: 0 } }

// ---------- 3. la traînée aux couleurs de l'équipage ----------
// Un nuage sans effet, passager de la voiture, au ras de la route (le point de la voiture est 0,4 bloc au-dessus du
// sol) : le jeu de chaque joueur y fait naître 2 grains de poudre par tick, que la voiture laisse derrière elle. Sous
// la caisse à l'arrêt, en ruban derrière les roues dès qu'elle roule. Rend 1 si un nuage vient d'être posé ou repris.
function rlcTrainee(server, q) {
  var a = RL_COURSE.tr[q.n]
  if (a && !a.isRemoved() && a.getVehicle() != null) return 0
  if (a && !a.isRemoved()) a.discard()   // voiture remplacée : le nuage était resté sur place
  delete RL_COURSE.tr[q.n]
  var b = rlcPorteur(server, q)
  if (!b) return 0
  var deja = null
  b.getPassengers().forEach(e => { if (e.tags.contains('ral_train')) deja = e })   // revenu avec la voiture (tronçon rechargé, /reload)
  if (!deja) {
    var c = rspCouleurEquipage(q)[1]
    deja = server.overworld().createEntity('minecraft:area_effect_cloud')
    deja.setPos(b.x, b.y, b.z)
    deja.mergeNbt('{Particle:{type:"minecraft:dust",color:[' + rspN((c >> 16 & 255) / 255) + 'f,' + rspN((c >> 8 & 255) / 255) + 'f,' + rspN((c & 255) / 255) + 'f],scale:' + RLC.trainTaille + 'f},Radius:' + RLC.trainRayon +
      'f,RadiusPerTick:0f,RadiusOnUse:0f,Duration:' + RLC.trainVie + ',WaitTime:0}')
    rlcMarquer(deja, 'ral_train')
    deja.spawn()
    deja.startRiding(b, true)
    rlcVu(q.n).t++
  }
  RL_COURSE.tr[q.n] = deja
  return 1
}
function rlcTraineeRetirer(n) {
  var a = RL_COURSE.tr[n]
  delete RL_COURSE.tr[n]
  try { if (a && !a.isRemoved()) a.discard() } catch (e) { }
}

// ---------- 4. le dernier kilomètre ----------
function rlcKm(t) { return RL_COURSE.ikm >= 0 ? RL_COURSE.ikm : (RL_COURSE.ikm = rspIdx(t.s[t.arrivee] - 1000)) }
// L'arche rouge : plus large et plus haute qu'une porte, 3 entités d'affichage, posée à l'approche de la première voiture.
function rlcArcheRouge(server, t, i, S) {
  var c = ralPoint(i, 0), level = server.overworld()
  if (!level.isLoaded(new ATHERIA_BP(Math.floor(c.x), Math.floor(c.y), Math.floor(c.z)))) return
  S.km = 1
  var demi = rspDemi(i) + 1, lx = -t.dz[c.i], lz = t.dx[c.i], a = Math.atan2(-lz, lx)
  var debut = 'summon minecraft:block_display ', bloc = ' {block_state:{Name:"minecraft:red_concrete"},transformation:{scale:['
  var fin = ',right_rotation:[0f,0f,0f,1f]},brightness:{sky:15,block:15},view_range:4f,Tags:["atheria_live","' + RAL.marque + '","ral_km"]}'
  ;[-1, 1].forEach(cote => rspCmd(server, debut + rspN(c.x + lx * demi * cote) + ' ' + rspN(c.y) + ' ' + rspN(c.z + lz * demi * cote) + bloc + '0.5f,7.5f,0.5f],translation:[-0.25f,0f,-0.25f],left_rotation:[0f,0f,0f,1f]' + fin))
  rspCmd(server, debut + rspN(c.x - lx * demi) + ' ' + rspN(c.y + 7) + ' ' + rspN(c.z - lz * demi) + bloc + (demi * 2) + 'f,0.7f,0.5f],translation:[0f,0f,-0.25f],left_rotation:[0f,' + Math.sin(a / 2).toFixed(4) + 'f,0f,' + Math.cos(a / 2).toFixed(4) + 'f]' + fin)
}
// Une fusée à la fois, d'un côté puis de l'autre, aux couleurs de l'équipage de tête et à l'or.
function rlcFusees(server, S, t) {
  if (!RAL.tete || S.fus >= RLC.fusees) return
  var q = rlcEquipage(RAL.tete)
  if (!q) return
  var f = RL_COURSE.ifus
  if (!f || f[0] != S.fus) f = RL_COURSE.ifus = [S.fus, rspIdx(t.s[t.arrivee] - 1000 + (S.fus + 1) * RLC.fuseeTous)]
  if (q.idx < f[1] - RLC.fuseeAvance) return
  var cote = S.fus % 2 ? 1 : -1
  rspFusee(server, rspPos(f[1], cote * (rspDemi(f[1]) + 1), 1, 0), S.fus % 2 ? [16766720, 16777215] : [rspCouleurEquipage(q)[1], 16766720], S.fus % 3 == 2 ? 'star' : 'burst', 12 + S.fus % 3 * 2)
  S.fus++
}

// ---------- chaque tick de la course ----------
// Presque rien : le tour de chaque équipage pour son arche (1 tick sur 30), les éclats verts, la fusée suivante.
function rlcTick(server, tick) {
  var S = RAL.course, V = RAL.voitures
  for (var n = 0; n < V.length; n++) {
    var q = V[n]
    if ((tick + q.n * 7) % RLC.archePas == 0 && rlcRoule(q)) rlcArche(server, q, ralTrace())
  }
  // les arches qui viennent d'être franchies : 3 éclats verts en 10 ticks, pour le seul équipage
  for (var k in RL_COURSE.vert) {
    var g = RL_COURSE.vert[k]
    if (tick < g.a) continue
    var qv = rlcEquipage(+k), J = qv ? ralEnLigne(server, qv) : []
    if (J.length) { rlcArcheDessiner(server.overworld(), J, ralTrace(), g.ig, g.n == 2 ? 2 : 1); rlcVu(+k).v++ }
    g.a = tick + 5
    if (--g.n <= 0) delete RL_COURSE.vert[k]
  }
  if (RAL.dernierKm && tick % 4 == 0 && RAL.tete && S.fus < RLC.fusees) {
    var f0 = S.fus, a0 = Date.now()
    rlcFusees(server, S, ralTrace())
    if (S.fus != f0) RL_COURSE.msF += Date.now() - a0   // mesure : la part des fusées (une commande toutes les 2 secondes)
  }
}

RAL_LOTS.course = {
  debut: ctx => { RAL.course = { tete: 0, km: 0, fus: 0 }; rlcClasses() },   // classes chargées ici, pas au premier tick de course
  depart: server => {
    rlcEtat(); rlcClasses()
    RL_COURSE.vert = {}; RL_COURSE.ikm = -1; RL_COURSE.ifus = null
    RL_COURSE.ms = 0; RL_COURSE.msF = 0; RL_COURSE.msS = 0; RL_COURSE.ticks = 0; RL_COURSE.java = 0; RL_COURSE.vu = {}; RL_COURSE.tetes = []
  },
  tick: (server, tick) => {
    if (RAL.phase != 'course' || !rlcEtat()) return
    var t0 = Date.now()
    try { rlcTick(server, tick) } finally { RL_COURSE.ms += Date.now() - t0; RL_COURSE.ticks++ }
  },
  // Chaque seconde. La balise n'existe que s'il reste au moins 2 équipages en course (seul en piste, on ne mène
  // personne) ; elle est refaite si elle a disparu ou s'est détachée (/reload, voiture remplacée). Les nuages de
  // traînée sont posés ou repris, 4 équipages au plus par seconde. L'arche rouge est posée à l'approche du 1er.
  course: (ctx, s, rangs) => {
    var S = rlcEtat(), server = ctx.server
    if (!S) return
    var t0 = Date.now()
    var n = RAL.tete && rlcEnCourse() >= 2 ? RAL.tete : 0, bal = RL_COURSE.bal
    if (n && n == S.tete && (!bal || bal.isRemoved() || bal.getVehicle() == null)) S.tete = 0
    if (n != S.tete) rlcTete(server, n, 0)
    var poses = 0
    RAL.voitures.forEach(q => { if (!rlcRoule(q)) rlcTraineeRetirer(q.n); else if (poses < 4 && q.membres.length) poses += rlcTrainee(server, q) })
    RL_COURSE.msS += Date.now() - t0   // mesure : la part de la seconde (balise et nuages)
    if (S.km) return
    var t = ralTrace(), i = rlcKm(t)
    for (var k = 0; k < rangs.length; k++) if (!rangs[k].fini && i - rangs[k].idx < 150 && i - rangs[k].idx > -30) { rlcArcheRouge(server, t, i, S); break }
  },
  tete: (server, q, avant) => { rlcTete(server, q && rlcEnCourse() >= 2 ? q.n : 0, avant) },
  // La voiture de tête entre dans le dernier kilomètre : éclair au sommet de l'arche rouge, 2 fusées rouges, corne.
  dernierKm: (server, q) => {
    if (!rlcEtat()) return
    var t = ralTrace(), i = rlcKm(t), c = rspPos(i, 0, 8, 0), demi = rspDemi(i) + 1
    rspCmd(server, 'particle minecraft:flash ' + rspN(c[0]) + ' ' + rspN(c[1]) + ' ' + rspN(c[2]) + ' 0 0 0 0 1 force')
    ;[-1, 1].forEach(cote => rspFusee(server, rspPos(i, cote * (demi + 1), 1, 0), [16711680, 16766720], 'burst', 14))
    rspSon(server, c, 'minecraft:item.goat_horn.sound.5', 130, 8, 1)
  },
  porte: (server, q, tick) => { if (rlcEtat()) rlcVert(q, ralTrace().portes[q.porte]) },
  arrivee: (server, q, tick) => { if (rlcEtat()) rlcVert(q, ralTrace().arrivee); rlcTraineeRetirer(q.n) },
  abandon: (server, q) => { rlcTraineeRetirer(q.n); delete RL_COURSE.por[q.n]; delete RL_COURSE.vert[q.n] },
  // toujours appelé : la balise, les nuages et l'arche rouge sont retirés, les caches vidés
  fin: server => {
    rlcBaliseRetirer(server)
    for (var k in RL_COURSE.tr) rlcTraineeRetirer(k)
    server.runCommandSilent('execute in minecraft:overworld run kill @e[type=minecraft:area_effect_cloud,tag=ral_train]')
    server.runCommandSilent('execute in minecraft:overworld run kill @e[type=minecraft:block_display,tag=ral_km]')
    RL_COURSE.por = {}; RL_COURSE.tr = {}; RL_COURSE.vert = {}; RL_COURSE.ikm = -1; RL_COURSE.ifus = null
    if (RAL) RAL.course = null
  }
}
