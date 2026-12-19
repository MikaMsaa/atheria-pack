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
  p.persistentData.putInt('atheria_corps_x', Math.floor(p.x))
  p.persistentData.putInt('atheria_corps_y', Math.floor(p.y))
  p.persistentData.putInt('atheria_corps_z', Math.floor(p.z))
  p.persistentData.putLong('atheria_corps_t', Date.now())
})

PlayerEvents.respawned(event => {
  var p = event.player
  if (p.persistentData.contains('atheria_corps_x')) atheriaHudAction(p, 'minecraft:skeleton_skull', 'Ton corps est sur ta boussole et ta carte (crâne rouge). Ton sac t\'y attend.', 'rouge')
})

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 40 != 31) return
  var now = Date.now()
  server.players.forEach(p => {
    var d = p.persistentData
    if (!d.contains('atheria_corps_x') || !p.isAlive()) return
    var dx = p.x - d.getInt('atheria_corps_x'), dz = p.z - d.getInt('atheria_corps_z')
    var fini = now - d.getLong('atheria_corps_t') > REPAL.duree
    if (!fini && dx * dx + dz * dz > REPAL.corpsRayon * REPAL.corpsRayon) return
    ;['atheria_corps_x', 'atheria_corps_y', 'atheria_corps_z', 'atheria_corps_t'].forEach(k => d.remove(k))
    if (!fini) atheriaHudAction(p, 'minecraft:skeleton_skull', 'Tu as retrouvé ton corps.', 'vert')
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
