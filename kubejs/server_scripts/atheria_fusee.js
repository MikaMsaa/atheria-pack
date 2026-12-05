// Atheria - fusée éclairante (bêta du 05/12, Mika : « beaucoup d'items ne fonctionnent pas, surtout ceux ajoutés »).
// La fusée (vendue par Eniy, fabriquée à la poudre) n'avait aucun effet. Clic droit : elle s'allume là où se tient le
// joueur, éclaire fort pendant 2 minutes, fume rouge, et fait du bruit (les infectés proches viennent voir : son
// infobulle dit « Un peu de lumière, beaucoup de bruit »). La lumière est un bloc invisible posé dans de l'air ; sa place
// est gardée par le serveur, elle est retirée à la fin même après un redémarrage.
var FUSEE = { cle: 'atheria_fusees', duree: 120000, periode: 40, max: 40 }

function fuseeListe(server) {
  var s = '' + server.persistentData.getString(FUSEE.cle)
  return s.length ? s.split(';').map(e => e.split(',')) : []
}
function fuseeGarder(server, l) { server.persistentData.putString(FUSEE.cle, l.map(e => e.join(',')).join(';')) }

ItemEvents.rightClicked('atheria:fusee_eclairante', event => {
  var p = event.player
  if (!p || p.level.isClientSide()) return
  event.success()
  try {
    if (p.getCooldowns().isOnCooldown(event.item.getItem())) return
    var x = Math.floor(p.x), y = Math.floor(p.y) + 1, z = Math.floor(p.z), b = p.level.getBlock(x, y, z)
    if (('' + b.id) != 'minecraft:air') { b = p.level.getBlock(x, y - 1, z); y-- }
    if (('' + b.id) != 'minecraft:air') { atheriaHudAction(p, 'atheria:fusee_eclairante', 'Pas la place de l\'allumer ici.', 'ambre'); return }
    var l = fuseeListe(p.server)
    if (l.length >= FUSEE.max) { atheriaHudAction(p, 'atheria:fusee_eclairante', 'Trop de fusées brûlent déjà sur l\'île. Attends un peu.', 'ambre'); return }
    b.set('minecraft:light', { level: '15' })
    l.push(['' + p.level.dimension, x, y, z, Date.now() + FUSEE.duree])
    fuseeGarder(p.server, l)
    p.getCooldowns().addCooldown(event.item.getItem(), 20)
    if (!p.isCreative()) event.item.shrink(1)
    var u = '' + p.uuid
    p.server.runCommandSilent('execute at ' + u + ' run playsound minecraft:entity.firework_rocket.launch player @a ~ ~ ~ 1.2 0.7')
    atheriaHudAction(p, 'atheria:fusee_eclairante', 'Fusée allumée : 2 minutes de lumière. Elle s\'entend de loin.', 'ambre')
    if (typeof bruitAttirer == 'function') bruitAttirer(p.level, x, y, z, 32, 'explosion')
  } catch (e) { console.warn('[Atheria fusée] ' + e) }
})

function fuseeNiveau(server, dim) {
  var r = null
  server.getAllLevels().forEach(l => { if (('' + l.dimension) == dim) r = l })
  return r
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % FUSEE.periode != 13) return
  var l = fuseeListe(server)
  if (!l.length) return
  var reste = [], t = Date.now()
  l.forEach(e => {
    try {
      var dim = e[0], x = Number(e[1]), y = Number(e[2]), z = Number(e[3]), fin = Number(e[4])
      var niveau = fuseeNiveau(server, dim)
      if (!niveau) return
      var charge = niveau.hasChunk(x >> 4, z >> 4)
      if (t >= fin) {
        // on ne retire que notre lumière ; zone pas chargée : on réessaiera (une semaine au plus)
        if (!charge) { if (t < fin + 7 * 86400000) reste.push(e); return }
        var b = niveau.getBlock(x, y, z)
        if (('' + b.id) == 'minecraft:light') b.set('minecraft:air')
        return
      }
      reste.push(e)
      if (!charge) return
      var pre = 'execute in ' + dim + ' run '
      server.runCommandSilent(pre + 'particle minecraft:dust{color:[1.0,0.15,0.1],scale:2.0} ' + (x + 0.5) + ' ' + (y + 0.3) + ' ' + (z + 0.5) + ' 0.25 0.6 0.25 0 14 force')
      server.runCommandSilent(pre + 'particle minecraft:campfire_cosy_smoke ' + (x + 0.5) + ' ' + (y + 0.8) + ' ' + (z + 0.5) + ' 0.1 0.3 0.1 0.02 2 force')
    } catch (err) { console.warn('[Atheria fusée] ' + err) }
  })
  if (reste.length != l.length) fuseeGarder(server, reste)
})
