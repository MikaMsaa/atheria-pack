// Atheria - repères d'alliance et corps (Mika 18/12, point 11 « HUD et carte »).
//  - REPÈRE : accroupi + clic droit avec une boussole en main = un repère là où tu regardes (jusqu'à 96 blocs), sinon
//    à tes pieds. Il va sur la boussole et la carte de toute ton alliance, à sa couleur, pendant 2 h. 3 repères par
//    joueur au plus : le 4e remplace le plus ancien. Accroupi + clic droit en regardant le ciel : tu effaces les tiens.
//    Les alliés l'entendent (petit son) et voient qui l'a posé. Aussi au clavier : /repere [nom] et /repere effacer.
//  - TON CORPS : à ta mort, un repère « Ton corps » (pour toi seul) reste sur ta boussole et ta carte jusqu'à ce que
//    tu reviennes à 4 blocs, ou 2 h. Le mod Corpse garde ton sac à cet endroit.
// Envoyé avec les autres balises (atheria_balises.js) : [genre, nom, x, z, couleur, flou].
var REPAL = {
  cle: 'atheria_reperes',
  duree: 2 * 3600000,
  parJoueur: 3,
  portee: 96,
  corpsRayon: 4,
  etat: null
}

function repalEtat(server) {
  if (REPAL.etat) return REPAL.etat
  try { REPAL.etat = JSON.parse(String(server.persistentData.getString(REPAL.cle) || '') || '[]') } catch (e) { REPAL.etat = [] }
  return REPAL.etat
}
function repalEcrire(server) {
  var now = Date.now()
  REPAL.etat = (REPAL.etat || []).filter(r => now - r.t < REPAL.duree)
  server.persistentData.putString(REPAL.cle, JSON.stringify(REPAL.etat))
}

function repalAlliance(p) {
  try { if (typeof atheriaAlliance === 'function') return String(atheriaAlliance(p).id) } catch (e) { }
  return String(p.uuid)
}

function repalCouleur(server, al, p) {
  try { if (typeof atheriaAllianceCouleur === 'function' && al != String(p.uuid)) return atheriaAllianceCouleur(server, al).rvb } catch (e) { }
  return 0x7FD3FF
}

function repalPoser(p, x, z, nom) {
  var server = p.server, l = repalEtat(server), al = repalAlliance(p), qui = String(p.username)
  var miens = l.filter(r => r.j == qui).sort((a, b) => a.t - b.t)
  while (miens.length >= REPAL.parJoueur) { var vieux = miens.shift(); l.splice(l.indexOf(vieux), 1) }
  l.push({ a: al, j: qui, n: (nom || ('Repère de ' + qui)).substring(0, 32), x: Math.round(x), z: Math.round(z), t: Date.now() })
  repalEcrire(server)
  server.players.forEach(o => {
    if (repalAlliance(o) != al) return
    atheriaHudAction(o, 'minecraft:compass', o == p ? 'Repère posé : ton alliance le voit sur la boussole et la carte.' : qui + ' a posé un repère.', 'vert')
    server.runCommandSilent('execute as ' + o.username + ' at @s run playsound minecraft:block.note_block.chime player @s ~ ~ ~ 0.6 1.6')
  })
}

function repalEffacer(p) {
  var server = p.server, l = repalEtat(server), qui = String(p.username), n = l.length
  REPAL.etat = l.filter(r => r.j != qui)
  repalEcrire(server)
  atheriaHudAction(p, 'minecraft:compass', (n - REPAL.etat.length) + ' repère(s) effacé(s).', '')
}

// balises (atheria_balises.js) : repères de l'alliance + corps du joueur
function atheriaReperesBalises(p) {
  var server = p.server, al = repalAlliance(p), now = Date.now(), b = []
  var c = repalCouleur(server, al, p)
  repalEtat(server).forEach(r => { if (r.a == al && now - r.t < REPAL.duree) b.push(['repere', r.n, r.x, r.z, c, 0]) })
  var d = p.persistentData
  if (d.contains('atheria_corps_x')) b.push(['corps', 'Ton corps', d.getInt('atheria_corps_x'), d.getInt('atheria_corps_z'), 0xE04040, 0])
  if (d.contains('atheria_corps2_x')) b.push(['corps', 'Ton premier corps', d.getInt('atheria_corps2_x'), d.getInt('atheria_corps2_z'), 0xE04040, 0])
  return b
}

ItemEvents.rightClicked('minecraft:compass', event => {
  var p = event.player
  if (!p || !p.isShiftKeyDown() || event.hand != 'MAIN_HAND') return
  if (p.getXRot() < -60) { repalEffacer(p); event.cancel(); return }
  var x = p.x, z = p.z
  try {
    var hit = p.rayTrace(REPAL.portee, false)
    if (hit && hit.block) { x = hit.block.x + 0.5; z = hit.block.z + 0.5 }
  } catch (e) { }
  repalPoser(p, x, z, null)
  event.cancel()
})

// corps : posé à la mort, retiré quand on y revient
EntityEvents.death('minecraft:player', event => {
  var p = event.entity
  if (!p || !p.isPlayer() || String(p.level.dimension) != 'minecraft:overworld') return
  var d = p.persistentData
  // 25/12 : sac gardé (attaque de Longoni, nuit du CHM : keepInventory) = rien ne reste sur place. Sans ce test, chaque
  // mort du soir de l'ouverture affichait « Ton sac t'y attend » et un crâne rouge là où il n'y avait rien.
  if (p.server.getGameRules().getBoolean(Java.loadClass('net.minecraft.world.level.GameRules').RULE_KEEPINVENTORY)) { d.remove('atheria_corps_vu'); return }
  // 25/12 : mort de nouveau avant d'avoir retrouvé son sac (le cas courant d'un débutant qui retourne le chercher les
  // mains vides). Le repère unique partait sur la 2e mort, vide : le premier corps, celui qui porte l'équipement,
  // n'était plus montré nulle part. Il reste maintenant affiché à côté du nouveau.
  if (d.contains('atheria_corps_x') && !d.contains('atheria_corps2_x')) {
    d.putInt('atheria_corps2_x', d.getInt('atheria_corps_x'))
    d.putInt('atheria_corps2_y', d.getInt('atheria_corps_y'))
    d.putInt('atheria_corps2_z', d.getInt('atheria_corps_z'))
    d.putLong('atheria_corps2_t', d.getLong('atheria_corps_t'))
  }
  d.putInt('atheria_corps_x', Math.floor(p.x))
  d.putInt('atheria_corps_y', Math.floor(p.y))
  d.putInt('atheria_corps_z', Math.floor(p.z))
  d.putLong('atheria_corps_t', Date.now())
  d.putBoolean('atheria_corps_vu', true)   // le message de réapparition ne vaut que pour une mort qui a laissé un sac
})

PlayerEvents.respawned(event => {
  var p = event.player, d = p.persistentData
  if (!d.getBoolean('atheria_corps_vu')) return
  d.remove('atheria_corps_vu')
  if (d.contains('atheria_corps2_x')) atheriaHudAction(p, 'minecraft:skeleton_skull', 'Tes 2 corps sont sur ta boussole et ta carte (crânes rouges). Tes sacs t\'y attendent.', 'rouge')
  else if (d.contains('atheria_corps_x')) atheriaHudAction(p, 'minecraft:skeleton_skull', 'Ton corps est sur ta boussole et ta carte (crâne rouge). Ton sac t\'y attend.', 'rouge')
})

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 40 != 31) return
  var now = Date.now()
  server.players.forEach(p => {
    var d = p.persistentData
    if (!p.isAlive()) return
    ;['atheria_corps', 'atheria_corps2'].forEach(c => {
      if (!d.contains(c + '_x')) return
      var dx = p.x - d.getInt(c + '_x'), dz = p.z - d.getInt(c + '_z')
      var fini = now - d.getLong(c + '_t') > REPAL.duree
      // 25/12 : à la même hauteur aussi (6 blocs) : passer plusieurs étages au-dessus ou en dessous n'efface plus le repère
      if (!fini && (dx * dx + dz * dz > REPAL.corpsRayon * REPAL.corpsRayon || Math.abs(p.y - d.getInt(c + '_y')) > 6)) return
      ;['_x', '_y', '_z', '_t'].forEach(k => d.remove(c + k))
      if (!fini) atheriaHudAction(p, 'minecraft:skeleton_skull', 'Tu as retrouvé ton corps.', 'vert')
    })
  })
})

ServerEvents.commandRegistry(event => {
  var C = event.commands, A = event.arguments
  event.register(C.literal('repere')
    .executes(ctx => { var p = ctx.source.player; if (p) repalPoser(p, p.x, p.z, null); return 1 })
    .then(C.literal('effacer').executes(ctx => { var p = ctx.source.player; if (p) repalEffacer(p); return 1 }))
    .then(C.argument('nom', A.GREEDY_STRING.create(event)).executes(ctx => {
      var p = ctx.source.player
      if (p) repalPoser(p, p.x, p.z, String(A.GREEDY_STRING.getResult(ctx, 'nom')))
      return 1
    })))
})
