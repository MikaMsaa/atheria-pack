// ESSAI SEULEMENT (instance de test, monde solo) : pose 4 véhicules devant la caméra. vehpc vide | pose x y z | phares 0/1 | roule 0/1
var VP = { l: [], roule: false }
function vpVar(v, n, x) { v.getOrCreateVariable(n).setTo(x, true) }
function vpPose(server, x, y, z) {
  var W = Java.loadClass('mcinterface1211.WrapperWorld').getWrapperFor(server.overworld()), P = Java.loadClass('minecrafttransportsimulator.packloading.PackParser')
  var V = Java.loadClass('minecrafttransportsimulator.entities.instances.EntityVehicleF_Physics'), P3 = Java.loadClass('minecrafttransportsimulator.baseclasses.Point3D')
  ;[['berline', '', -3, -9], ['pickup', '', 3, -9], ['moto_route', '', -3, -18], ['camion', '', 3, -20]].forEach(m => {
    try {
      var bx = Math.floor(x + m[2]), bz = Math.floor(z + m[3]), sol = null, lv = server.overworld()
      for (var k = 2; k > -14 && sol == null; k--) if (!lv.getBlock(bx, Math.floor(y) + k, bz).blockState.isAir() && lv.getBlock(bx, Math.floor(y) + k + 1, bz).blockState.isAir()) sol = Math.floor(y) + k + 1
      var id = null; P.getAllItemsForPack('atheriavh', false).forEach(i => { try { var n = String(i.getRegistrationName()); if (n.indexOf('atheriavh.' + m[0] + '_') == 0 && n.indexOf('rouille') < 0 && n.indexOf('brul') < 0 && !id) id = i } catch (e) { } })
      if (!id || sol == null) { console.info('[VPC] manque ' + m[0] + ' sol=' + sol); return }
      var v = new V(W, null, id, null)
      v.position.set(x + m[2], sol + 0.8, z + m[3]); v.prevPosition.set(v.position); v.orientation.setToAngles(new P3(0, 180, 0)); v.prevOrientation.set(v.orientation)
      W.spawnEntity(v); v.addPartsPostAddition(null, null); vpVar(v, 'p_brake', 1); VP.l.push(v)
      console.info('[VPC] pose ' + id.getRegistrationName() + ' sol ' + sol)
    } catch (e) { console.info('[VPC] ERREUR pose ' + m[0] + ' ' + e) }
  })
}
function vpMoteur(v) {
  if (v.engines.size()) return
  var d = v.definition.parts, P = Java.loadClass('minecrafttransportsimulator.packloading.PackParser')
  for (var i = 0; i < d.size(); i++) if (String(d.get(i).types).indexOf('engine') >= 0 && v.partsInSlots.get(i) == null) { var n = String(d.get(i).defaultPart).split(':'); v.addPartFromStack(P.getItem(n[0], n[1]).getNewStack(null), null, i, true, false) }
}
function vpPlein(v) { try { vpMoteur(v); var t = v.fuelTank, m = v.engines.size() ? v.engines.get(0) : null; t.fill(m ? String(m.definition.engine.fuelType) : 'gasoline', Java.loadClass('minecrafttransportsimulator.entities.instances.EntityFluidTank').WILDCARD_FLUID_MOD, t.getMaxLevel() - t.getFluidLevel(), true); if (m && !m.running) m.autoStartEngine() } catch (e) { console.info('[VPC] moteur ' + e) } }
ServerEvents.commandRegistry(e => {
  const { commands: C, arguments: A } = e
  var F = n => C.argument(n, A.FLOAT.create(e))
  e.register(C.literal('vehpc').requires(s => s.hasPermission(2))
    .then(C.literal('vide').executes(c => { VP.roule = false; VP.l.forEach(v => { try { v.remove() } catch (x) { } }); VP.l = []; return 1 }))
    .then(C.literal('pose').then(F('x').then(F('y').then(F('z').executes(c => { vpPose(c.source.server, A.FLOAT.getResult(c, 'x'), A.FLOAT.getResult(c, 'y'), A.FLOAT.getResult(c, 'z')); return 1 })))))
    .then(C.literal('phares').then(F('k').executes(c => { var k = A.FLOAT.getResult(c, 'k'); VP.l.forEach(v => { vpPlein(v); vpVar(v, 'electric_power', 12); vpVar(v, 'headlight', k); vpVar(v, 'running_light', k) }); console.info('[VPC] phares ' + k + ' sur ' + VP.l.length); return 1 })))
    .then(C.literal('roule').then(F('k').executes(c => { VP.roule = A.FLOAT.getResult(c, 'k') > 0; VP.l.forEach(v => { vpVar(v, 'p_brake', VP.roule ? 0 : 1); vpVar(v, 'brake', 0); vpPlein(v) }); return 1 }))))
})
ServerEvents.tick(e => {
  if (!VP.roule) return
  VP.l.forEach(v => { try { vpVar(v, 'throttle', 0.5); vpVar(v, 'input_rudder', 45); vpVar(v, 'brake', 0); vpVar(v, 'p_brake', 0); var m = v.engines.size() ? v.engines.get(0) : null; if (m && m.running && m.currentGearVar.currentValue < 1) m.shiftUp() } catch (x) { } })
  if (e.server.tickCount % 60 == 0) console.info('[VPC] roule ' + VP.l.map(v => v.position.x.toFixed(1) + ',' + v.position.y.toFixed(1) + ',' + v.position.z.toFixed(1) + ' ' + (v.engines.size() ? v.engines.get(0).running + ' g' + v.engines.get(0).currentGearVar.currentValue + ' ' + v.engines.get(0).rpm.toFixed(0) : '-') + ' cap ' + v.orientation.angles.y.toFixed(0)).join(' | '))
})
