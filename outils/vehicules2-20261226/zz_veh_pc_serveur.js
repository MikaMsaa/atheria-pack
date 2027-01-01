// ESSAI SEULEMENT (instance de test, monde solo) : v2 : pose 4 deux-roues, une berline, et une berline « recette » (posée telle quelle, jamais aidée) devant la caméra. vehpc vide | pose x y z | phares 0/1 | roule 0/1
var VP = { l: [], roule: false }
function vpVar(v, n, x) { v.getOrCreateVariable(n).setTo(x, true) }
function vpPose(server, x, y, z) {
  var W = Java.loadClass('mcinterface1211.WrapperWorld').getWrapperFor(server.overworld()), P = Java.loadClass('minecrafttransportsimulator.packloading.PackParser')
  var V = Java.loadClass('minecrafttransportsimulator.entities.instances.EntityVehicleF_Physics'), P3 = Java.loadClass('minecrafttransportsimulator.baseclasses.Point3D')
  ;[['velo', '', -3, -8], ['moto_route', '', -3, -15], ['moto_scooter', '', 0, -8], ['moto_trail', '', 0, -15], ['berline', '', 3, -10], ['berline', 'recette', 3, -18]].forEach(m => {
    try {
      var bx = Math.floor(x + m[2]), bz = Math.floor(z + m[3]), sol = null, lv = server.overworld()
      for (var k = 2; k > -14 && sol == null; k--) if (!lv.getBlock(bx, Math.floor(y) + k, bz).blockState.isAir() && lv.getBlock(bx, Math.floor(y) + k + 1, bz).blockState.isAir()) sol = Math.floor(y) + k + 1
      var id = null; P.getAllItemsForPack('atheriavh', false).forEach(i => { try { var n = String(i.getRegistrationName()); if (n.indexOf('atheriavh.' + m[0] + '_') == 0 && n.indexOf('rouille') < 0 && n.indexOf('brul') < 0 && !id) id = i } catch (e) { } })
      if (!id || sol == null) { console.info('[VPC] manque ' + m[0] + ' sol=' + sol); return }
      var v = new V(W, null, id, null)
      v.position.set(x + m[2], sol + 0.8, z + m[3]); v.prevPosition.set(v.position); v.orientation.setToAngles(new P3(0, 180, 0)); v.prevOrientation.set(v.orientation)
      W.spawnEntity(v); v.addPartsPostAddition(null, null); vpVar(v, 'p_brake', 1); VP.l.push({ v: v, nom: m[1] || m[0], x: x + m[2], y: sol + 0.8, z: z + m[3] })
      console.info('[VPC] moteurs a la pose, sans aide : ' + (m[1] || m[0]) + ' = ' + v.engines.size() + (v.engines.size() ? ' ' + v.engines.get(0).cachedItem.getRegistrationName() : ''))
      console.info('[VPC] pose ' + id.getRegistrationName() + ' sol ' + sol)
    } catch (e) { console.info('[VPC] ERREUR pose ' + m[0] + ' ' + e) }
  })
}
function vpMoteur(v) {
  if (v.engines.size()) return
  var d = v.definition.parts, P = Java.loadClass('minecrafttransportsimulator.packloading.PackParser')
  for (var i = 0; i < d.size(); i++) if (String(d.get(i).types).indexOf('engine') >= 0 && v.partsInSlots.get(i) == null) { var n = String(d.get(i).defaultPart).split(':'); v.addPartFromStack(P.getItem(n[0], n[1]).getNewStack(null), null, i, true, false) }
}
function vpPlein(o) { var v = o.v; try { if (o.nom != 'recette') vpMoteur(v); var t = v.fuelTank, m = v.engines.size() ? v.engines.get(0) : null; if (!m) return; if (t.getMaxLevel() > 0) t.fill(String(m.definition.engine.fuelType), Java.loadClass('minecrafttransportsimulator.entities.instances.EntityFluidTank').WILDCARD_FLUID_MOD, t.getMaxLevel() - t.getFluidLevel(), true); if (!m.running) m.autoStartEngine() } catch (e) { console.info('[VPC] moteur ' + e) } }
// retour au depart, position envoyee aux clients (copie de rmtsPlacer, atheria_rallye_mts.js)
function vpPlacer(o) {
  var P3 = Java.loadClass('minecrafttransportsimulator.baseclasses.Point3D'), v = o.v, d = new P3(o.x - v.position.x, o.y - v.position.y, o.z - v.position.z), av = v.orientation.convertToAngles().copy()
  v.position.set(o.x, o.y, o.z); v.prevPosition.set(o.x, o.y, o.z); v.motion.set(0, 0, 0); v.prevMotion.set(0, 0, 0)
  v.orientation.setToAngles(new P3(0, 180, 0)); v.prevOrientation.set(v.orientation)
  var t = v.orientation.convertToAngles().copy().subtract(av).clamp180(); v.addToServerDeltas(d, t, 0)
  Java.loadClass('minecrafttransportsimulator.mcinterface.InterfaceManager').packetInterface.sendToAllClients(new (Java.loadClass('minecrafttransportsimulator.packets.instances.PacketVehicleServerMovement'))(v, d, t, 0))
}
ServerEvents.commandRegistry(e => {
  const { commands: C, arguments: A } = e
  var F = n => C.argument(n, A.FLOAT.create(e))
  e.register(C.literal('vehpc').requires(s => s.hasPermission(2))
    .then(C.literal('vide').executes(c => { VP.roule = false; VP.l.forEach(o => { try { o.v.remove() } catch (x) { } }); VP.l = []; return 1 }))
    .then(C.literal('pose').then(F('x').then(F('y').then(F('z').executes(c => { vpPose(c.source.server, A.FLOAT.getResult(c, 'x'), A.FLOAT.getResult(c, 'y'), A.FLOAT.getResult(c, 'z')); return 1 })))))
    .then(C.literal('phares').then(F('k').executes(c => { var k = A.FLOAT.getResult(c, 'k'); VP.l.forEach(o => { vpPlein(o); ['headlight', 'headlights', 'running_light'].forEach(n => vpVar(o.v, n, k)); vpVar(o.v, 'electric_power', 12) }); console.info('[VPC] phares ' + k + ' sur ' + VP.l.length); return 1 })))
    .then(C.literal('roule').then(F('k').executes(c => { VP.roule = A.FLOAT.getResult(c, 'k') > 0; VP.t = 0; VP.l.forEach(o => { vpVar(o.v, 'p_brake', VP.roule ? 0 : 1); vpVar(o.v, 'brake', 0); vpPlein(o) }); return 1 }))))
})
// roule : tout droit, gaz a moitie, premiere passee ; 6 s puis retour au depart, en boucle
ServerEvents.tick(e => {
  if (!VP.roule) return
  var t = VP.t++ - 40; if (t < 0) return
  VP.l.forEach(o => { try {
    var v = o.v, m = v.engines.size() ? v.engines.get(0) : null
    if (t % 120 == 0 && t > 0) vpPlacer(o)
    vpVar(v, 'throttle', 0.5); vpVar(v, 'rudder', 0); vpVar(v, 'brake', 0); vpVar(v, 'p_brake', 0)
    if (m && m.running && m.currentGearVar.currentValue < 1) m.shiftUp()
  } catch (x) { if (t % 60 == 0) console.info('[VPC] roule ' + o.nom + ' ' + x) } })
  if (t % 40 == 39) console.info('[VPC] roule t' + t % 120 + ' ' + VP.l.map(o => { var v = o.v, m = v.engines.size() ? v.engines.get(0) : null; return o.nom + ' ' + Math.hypot(v.position.x - o.x, v.position.z - o.z).toFixed(1) + ' m ' + (v.motion.length() * 20 * 3.6).toFixed(0) + ' km/h ' + (m ? 'g' + m.currentGearVar.currentValue + ' ' + m.rpm.toFixed(0) + ' tr' : 'SANS MOTEUR') }).join(' | '))
})
