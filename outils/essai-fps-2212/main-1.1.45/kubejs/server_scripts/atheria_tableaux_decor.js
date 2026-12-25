// Atheria - les deux tableaux de Longoni en grand (Mika 11/12 : « le tableau d'échange c'est qu'un minuscule bloc, pas
// très visible et en plus il ne ressemble pas à un tableau, faudrait vraiment le rendre attirant visuellement » ;
// « Agrandis le largement parce que la taille d'un bloc ce n'est pas assez »). Le panneau des exécutions du quai avait
// le même défaut : un bloc sur un poteau.
// La carte est gelée : aucun bloc n'est posé ni retiré. Chaque tableau est un décor d'entités d'affichage (planches,
// feuilles, objets épinglés) monté autour du bloc d'origine, qui reste en place et reste cliquable. Des zones de clic
// invisibles couvrent toute la surface : on clique n'importe où sur le grand tableau. Aucun texte lisible : des objets
// et des pictogrammes (bon CAF, flèches, marchandises ; feuilles lignées et cachets pour les exécutions).
// Le décor se pose tout seul quand un joueur approche, et se repose s'il manque une pièce ou si TABLO.version monte.
// /atheria_tableaux refaire | retirer | remettre (opérateurs) : « retirer » enlève tout et le décor ne revient plus
// jusqu'à « remettre » (gardé dans les données du serveur).
var TABLO = {
  version: 2,
  rayon: 48,
  vus: {},
  defs: {}
}

// repère d'un tableau : u vers la droite de celui qui le regarde, v vers le haut, d vers lui (en sortant du mur)
function tabloMonde(t, u, v, d) {
  if (t.face == 'sud') return [t.o[0] + u, t.o[1] + v, t.o[2] + d]
  return [t.o[0] - d, t.o[1] + v, t.o[2] + u]   // face 'ouest'
}
function tabloN(x) { return (Math.round(x * 1000) / 1000).toFixed(3) }
function tabloTags(t, plus) {
  var l = ['atheria_tableau', 'atheria_tableau_' + t.id].concat(plus || [])
  return 'Tags:[' + l.map(x => '"' + x + '"').join(',') + ']'
}

// une boîte pleine (bloc étiré), entre deux coins du repère ; penche : degrés autour de l'axe du regard
function tabloBoite(t, bloc, u1, v1, d1, u2, v2, d2, penche, plus) {
  var a = tabloMonde(t, u1, v1, d1), b = tabloMonde(t, u2, v2, d2)
  var x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), z = Math.min(a[2], b[2])
  var sx = Math.abs(a[0] - b[0]), sy = Math.abs(a[1] - b[1]), sz = Math.abs(a[2] - b[2])
  var q = '[0f,0f,0f,1f]'
  if (penche) {
    var r = penche * Math.PI / 360, s = tabloN(Math.sin(r)), c = tabloN(Math.cos(r))
    q = t.face == 'sud' ? '[0f,0f,' + s + 'f,' + c + 'f]' : '[' + s + 'f,0f,0f,' + c + 'f]'
  }
  return 'summon minecraft:block_display ' + tabloN(x) + ' ' + tabloN(y) + ' ' + tabloN(z) + ' {block_state:{Name:"' + bloc + '"},' +
    'transformation:{translation:[0f,0f,0f],scale:[' + tabloN(sx) + 'f,' + tabloN(sy) + 'f,' + tabloN(sz) + 'f],left_rotation:' + q + ',right_rotation:[0f,0f,0f,1f]},' +
    'brightness:{sky:15,block:15},' + tabloTags(t, plus) + '}'
}

// un objet à plat, face à celui qui regarde ; tourne : degrés dans le plan du tableau ; dos : vu de derrière
function tabloObjet(t, objet, u, v, d, taille, tourne, dos) {
  var p = tabloMonde(t, u, v, d)
  var lacet = (t.face == 'sud' ? 180 : -90) + (dos ? 180 : 0)
  var r = (tourne || 0) * Math.PI / 360
  return 'summon minecraft:item_display ' + tabloN(p[0]) + ' ' + tabloN(p[1]) + ' ' + tabloN(p[2]) + ' {item:{id:"' + objet + '",count:1},' +
    'Rotation:[' + lacet + 'f,0f],transformation:{translation:[0f,0f,0f],scale:[' + tabloN(taille) + 'f,' + tabloN(taille) + 'f,' + tabloN(taille) + 'f],' +
    'left_rotation:[0f,0f,' + tabloN(Math.sin(r)) + 'f,' + tabloN(Math.cos(r)) + 'f],right_rotation:[0f,0f,0f,1f]},' +
    'brightness:{sky:15,block:15},' + tabloTags(t) + '}'
}

// une zone de clic invisible (colonne carrée). Pas de nom : il flotterait en toutes lettres devant le tableau.
function tabloClic(t, u, v, d, largeur, hauteur) {
  var p = tabloMonde(t, u, v, d)
  return 'summon minecraft:interaction ' + tabloN(p[0]) + ' ' + tabloN(p[1]) + ' ' + tabloN(p[2]) + ' {width:' + tabloN(largeur) + 'f,height:' + tabloN(hauteur) + 'f,response:1b,' +
    tabloTags(t, ['atheria_tableau_clic']) + '}'
}

// le pictogramme « échange » : un bon CAF, deux flèches tête-bêche, une marchandise
function tabloEmbleme(t, l, u, v, d, k, dos) {
  l.push(tabloObjet(t, 'atheria:bon_caf', u - 0.62 * k, v, d, 0.52 * k, 0, dos))
  l.push(tabloObjet(t, 'minecraft:spectral_arrow', u, v + 0.11 * k, d, 0.42 * k, dos ? -45 : 45, dos))
  l.push(tabloObjet(t, 'minecraft:spectral_arrow', u, v - 0.11 * k, d, 0.42 * k, dos ? 135 : -135, dos))
  l.push(tabloObjet(t, 'minecraft:chest', u + 0.62 * k, v, d, 0.5 * k, 0, dos))
}

// ---- tableau d'échange : mur sud du conteneur orange, entre la porte et la fenêtre, sous l'auvent ----
TABLO.defs.echange = {
  id: 'echange', nom: 'Tableau d\'échange', face: 'sud', centre: [2503.5, 66.5, -3117],
  o: [2502, 65, -3117],
  pieces: function (t) {
    var l = [], B = 'minecraft:dark_oak_planks', i, j
    // cadre
    l.push(tabloBoite(t, B, 0.08, 2.72, 0, 2.92, 2.88, 0.09, 0, ['atheria_tableau_echange_v' + TABLO.version]))
    l.push(tabloBoite(t, B, 0.08, 0.18, 0, 2.92, 0.34, 0.09))
    l.push(tabloBoite(t, B, 0.02, 0, 0, 2.98, 0.18, 0.22))   // une tablette au pied, qui cache aussi le bas du bloc d'origine
    l.push(tabloBoite(t, B, 0.08, 0.34, 0, 0.24, 2.72, 0.09))
    l.push(tabloBoite(t, B, 2.76, 0.34, 0, 2.92, 2.72, 0.09))
    // bandeau aux couleurs de la PAF, avec le pictogramme de l'échange
    l.push(tabloBoite(t, 'minecraft:blue_concrete', 0.24, 2.2, 0, 2.76, 2.72, 0.05))
    l.push(tabloBoite(t, 'minecraft:yellow_concrete', 0.24, 2.13, 0, 2.76, 2.2, 0.055))
    tabloEmbleme(t, l, 1.5, 2.46, 0.075, 0.72, false)
    // fond de liège, en six carreaux
    for (i = 0; i < 3; i++) for (j = 0; j < 2; j++) {
      l.push(tabloBoite(t, 'minecraft:packed_mud', 0.24 + i * 0.84, 0.34 + j * 0.895, 0, 0.24 + (i + 1) * 0.84, 0.34 + (j + 1) * 0.895, 0.04))
    }
    // six annonces : une feuille, une punaise, la marchandise et son prix en bons
    var annonces = [
      ['minecraft:bread', 1, 2], ['firstaid:bandage', 2, -3], ['atheria:ration', 2, 1.5],
      ['minecraft:iron_ingot', 3, -2], ['trydeas_meleez:knife', 3, 3], ['minecraft:cooked_beef', 1, -1.5]
    ]
    annonces.forEach((a, n) => {
      var cu = 0.66 + (n % 3) * 0.84, cv = n < 3 ? 1.66 : 0.8
      l.push(tabloBoite(t, 'minecraft:smooth_quartz', cu - 0.3, cv - 0.36, 0.04, cu + 0.3, cv + 0.36, 0.055, a[2]))
      l.push(tabloBoite(t, 'minecraft:red_concrete', cu - 0.035, cv + 0.27, 0.055, cu + 0.035, cv + 0.34, 0.09))
      l.push(tabloObjet(t, a[0], cu, cv + 0.06, 0.075, 0.36, 0, false))
      for (var k = 0; k < a[1]; k++) l.push(tabloObjet(t, 'atheria:bon_caf', cu - (a[1] - 1) * 0.08 + k * 0.16, cv - 0.24, 0.075, 0.17, 0, false))
    })
    // l'enseigne suspendue au bord de l'auvent, côté rue, entre deux piliers : on la voit en arrivant
    var e = { id: t.id, nom: t.nom, face: 'sud', o: [2504, 67, -3114.5] }
    l.push(tabloBoite(e, B, 0.06, 0.2, -0.05, 2.94, 1, 0.05))
    l.push(tabloBoite(e, 'minecraft:blue_concrete', 0.16, 0.36, -0.06, 2.84, 0.9, 0.06))
    l.push(tabloBoite(e, 'minecraft:yellow_concrete', 0.16, 0.3, -0.06, 2.84, 0.36, 0.06))
    tabloEmbleme(e, l, 1.5, 0.63, 0.08, 0.9, false)
    tabloEmbleme(e, l, 1.5, 0.63, -0.08, 0.9, true)
    // zones de clic sur toute la largeur du tableau
    for (i = 0; i < 5; i++) l.push(tabloClic(t, 0.38 + i * 0.56, 0.18, 0.3, 0.56, 2.7))
    return l
  }
}

// ---- panneau des exécutions : sur le quai, face à l'ouest, autour du bloc d'origine et de son poteau ----
TABLO.defs.executions = {
  id: 'executions', nom: 'Panneau des exécutions', face: 'ouest', centre: [2543, 67.5, -3063.5],
  o: [2543, 66, -3065],
  pieces: function (t) {
    var l = [], B = 'minecraft:dark_oak_planks', i
    // le panneau (il enveloppe le bloc d'origine), son chapeau et ses deux poteaux
    l.push(tabloBoite(t, B, -0.25, 0.9, -1.06, 3.25, 3.9, 0.04, 0, ['atheria_tableau_executions_v' + TABLO.version]))
    l.push(tabloBoite(t, 'minecraft:dark_oak_log', -0.4, 3.9, -1.16, 3.4, 4.04, 0.16))
    l.push(tabloBoite(t, 'minecraft:dark_oak_log', -0.12, 0, -0.62, 0.06, 0.9, -0.44))
    l.push(tabloBoite(t, 'minecraft:dark_oak_log', 2.94, 0, -0.62, 3.12, 0.9, -0.44))
    // bandeau de la PAF et crâne : on comprend de loin de quel panneau il s'agit
    l.push(tabloBoite(t, 'minecraft:blue_concrete', -0.13, 2.7, 0.04, 3.13, 3.8, 0.07))
    l.push(tabloBoite(t, 'minecraft:yellow_concrete', -0.13, 2.63, 0.04, 3.13, 2.7, 0.075))
    l.push(tabloObjet(t, 'minecraft:skeleton_skull', 1.5, 3.25, 0.12, 1.0, 0, false))
    // six feuilles, une par nom. La quatrième (Rayade) n'a ni date ni cachet : une seule ligne.
    for (i = 0; i < 6; i++) {
      var cu = 0.25 + i * 0.5, bas = 1.18 + (i % 2) * 0.05, haut = bas + 1.25
      l.push(tabloBoite(t, 'minecraft:smooth_quartz', cu - 0.21, bas, 0.04, cu + 0.21, haut, 0.055, i % 2 ? 1.2 : -1))
      l.push(tabloBoite(t, 'minecraft:iron_block', cu - 0.03, haut - 0.09, 0.055, cu + 0.03, haut - 0.03, 0.085))
      l.push(tabloBoite(t, 'minecraft:black_concrete', cu - 0.15, haut - 0.36, 0.055, cu + 0.15, haut - 0.31, 0.062))
      if (i != 3) {
        l.push(tabloBoite(t, 'minecraft:gray_concrete', cu - 0.15, haut - 0.56, 0.055, cu + 0.1, haut - 0.53, 0.062))
        l.push(tabloBoite(t, 'minecraft:gray_concrete', cu - 0.15, haut - 0.7, 0.055, cu + 0.05, haut - 0.67, 0.062))
        l.push(tabloBoite(t, 'minecraft:red_concrete', cu + 0.02, bas + 0.12, 0.055, cu + 0.14, bas + 0.24, 0.064))
      }
    }
    for (i = 0; i < 7; i++) l.push(tabloClic(t, i * 0.5, 0.9, 0.32, 0.52, 3.0))
    return l
  }
}

function tabloCoupe(server) { return server.persistentData.getBoolean('atheria_tableaux_retires') }

function tabloRetirer(server, id) {
  server.runCommandSilent('execute in minecraft:overworld run kill @e[tag=atheria_tableau_' + id + ']')
}
function tabloPoser(server, id) {
  var t = TABLO.defs[id], l = t.pieces(t)
  tabloRetirer(server, id)
  l.forEach(c => server.runCommandSilent('execute in minecraft:overworld run ' + c))
  console.info('[Atheria tableaux] ' + id + ' : ' + l.length + ' pièces posées (version ' + TABLO.version + ')')
  return l.length
}

// un joueur est près du tableau depuis deux contrôles (10 s : ses entités sont chargées) : le décor est-il complet ?
function tabloVeiller(server, id, coupe) {
  var t = TABLO.defs[id], c = t.centre, pres = false
  server.players.forEach(p => {
    if (String(p.level.dimension) != 'minecraft:overworld') return
    var dx = p.x - c[0], dz = p.z - c[2]
    if (dx * dx + dz * dz <= TABLO.rayon * TABLO.rayon) pres = true
  })
  if (!pres) { TABLO.vus[id] = 0; return }
  TABLO.vus[id] = (TABLO.vus[id] || 0) + 1
  if (TABLO.vus[id] < 2 || TABLO.vus[id] % 6 != 2) return   // à l'arrivée, puis toutes les 30 s
  if (t.attendu == null) t.attendu = t.pieces(t).length
  var AABB = Java.loadClass('net.minecraft.world.phys.AABB')
  var boite = new AABB(c[0] - 8, c[1] - 6, c[2] - 8, c[0] + 8, c[1] + 6, c[2] + 8)
  var n = 0, marque = false, tag = 'atheria_tableau_' + id, v = tag + '_v' + TABLO.version
  server.overworld().getEntities(null, boite).forEach(x => {
    if (!x.tags.contains(tag)) return
    n++
    if (x.tags.contains(v)) marque = true
  })
  // décor retiré par le staff alors que la zone n'était pas chargée : on finit de l'enlever à la première visite
  if (coupe) { if (n > 0) tabloRetirer(server, id); return }
  if (marque && n == t.attendu) return
  tabloPoser(server, id)
}

ServerEvents.tick(event => {
  var s = event.server
  if (s.tickCount % 100 != 37) return
  var coupe = tabloCoupe(s)
  Object.keys(TABLO.defs).forEach(id => {
    try { tabloVeiller(s, id, coupe) } catch (e) { console.error('[Atheria tableaux] ' + id + ' : ' + e) }
  })
})

// clic droit sur une zone de clic : le même effet que le bloc d'origine
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$EntityInteract', event => {
  var fait = false
  try {
    var p = event.getEntity(), c = event.getTarget()
    if (!c || p.level.isClientSide() || String(event.getHand()) != 'MAIN_HAND') return
    if (!c.tags.contains('atheria_tableau_clic')) return
    if (c.tags.contains('atheria_tableau_echange')) { atheriaEchOuvrir(p, 'marche'); fait = true }
    else if (c.tags.contains('atheria_tableau_executions')) { atheriaPanneauClic(p); fait = true }
  } catch (e) {
    console.error('[Atheria tableaux] clic : ' + e)
  }
  if (fait) event.setCanceled(true)
})

ServerEvents.commandRegistry(event => {
  var Commands = event.commands
  var ids = () => Object.keys(TABLO.defs)
  event.register(Commands.literal('atheria_tableaux').requires(s => s.hasPermission(2))
    .then(Commands.literal('refaire').executes(ctx => {
      var s = ctx.source.server
      s.persistentData.putBoolean('atheria_tableaux_retires', false)
      ids().forEach(id => tabloPoser(s, id))
      ctx.source.sendSystemMessage(Text.yellow('Tableaux reposés (il faut être à côté : un décor loin de tout joueur se posera à la prochaine visite).'))
      return 1
    }))
    .then(Commands.literal('retirer').executes(ctx => {
      var s = ctx.source.server
      s.persistentData.putBoolean('atheria_tableaux_retires', true)
      ids().forEach(id => tabloRetirer(s, id))
      ctx.source.sendSystemMessage(Text.yellow('Décor des tableaux retiré. Il ne reviendra qu\'avec /atheria_tableaux remettre.'))
      return 1
    }))
    .then(Commands.literal('remettre').executes(ctx => {
      ctx.source.server.persistentData.putBoolean('atheria_tableaux_retires', false)
      TABLO.vus = {}
      ctx.source.sendSystemMessage(Text.yellow('Le décor des tableaux se reposera à l\'approche d\'un joueur.'))
      return 1
    })))
})
