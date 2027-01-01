// ESSAI SEULEMENT (instance de test, monde solo) : v4 avions. aeropc vide | aeropc pose k : appareil k en vol à 60 blocs au-dessus du joueur, plein fait, moteurs lancés, joueur au poste de pilotage ; pilote automatique simple.
var APC = { l: [], m: [['mtsofficialpack', 'bell206', 'helico'], ['mtsofficialpack', 'comanche', 'avion'], ['mtsofficialpack', 'pzl37los', 'bombardier'], ['atheriavh', 'helico_guerre', 'guerre']] }
function rmtsC() { return { Pack: Java.loadClass('minecrafttransportsimulator.packloading.PackParser') } }
var AERO_MONTE = {
  engine_aircraft_horizontal: 'enginelycomingo360', engine_aircraft_radial: 'enginebristolmercury', engine_helicopter_flat: 'enginefranklin0335', engine_helicopter_turboshaft: 'engineallison250',
  engine_jet: 'enginepw610f', ground_skid_helicopter: 'skidhelicopter', gun_fixed: 'gunm1919', gun_observer: 'gunobserver'
}
var AERO_CADRANS = ['airspeed', 'altimeter', 'attitude', 'heading', 'tachometer', 'fuelqty', 'verticalspeed', 'turncoord', 'oilpressure', 'enginetemp', 'electric', 'flaps', 'trim', 'clock']
function aeroPiecePour(d, cl) {
  var t = String(d.types.get(0)), min = Number(d.minValue) || 0, max = Number(d.maxValue) || 0
  if (d.defaultPart != null || (d.customTypes != null && t == 'seat')) return null
  if (t == 'seat') return ['seat', 'black']
  if (t == 'ground_wheel') return [0.5 >= min && 0.5 <= max ? 'wheelsmall' : 0.75 >= min && 0.75 <= max ? 'wheelmedium' : 'wheellarge', '']
  if (t == 'propeller') return [max >= 110 ? 'propellerlarge2blade' : 'propellersmall2blade', '']
  if (t == 'propeller_rotor') return [min >= 500 ? 'propellerrotor206' : 'propellerrotor', '']
  if (/^gun_/.test(t) && cl != 'ancien') return null
  return AERO_MONTE[t] ? [AERO_MONTE[t], ''] : null
}
function aeroEquiper(hote, cl) {
  var defs = hote.definition.parts, Pack = rmtsC().Pack
  if (defs == null) return
  for (var i = 0; i < defs.size(); i++) {
    var n = hote.partsInSlots.get(i) == null ? aeroPiecePour(defs.get(i), cl) : null, it = n ? Pack.getItem('mtsofficialpack', n[0], n[1]) : null
    if (it == null) continue
    var q = hote.addPartFromStack(it.getNewStack(null), null, i, true, false)
    if (q != null) aeroEquiper(q, cl)
  }
}
function aeroCadrans(v) {
  var l = v.definition.instruments, n = 0, mo = {}
  if (l == null) return
  for (var i = 0; i < l.size(); i++) {
    if (v.instruments.get(i) != null) continue
    var k = l.get(i).optionalPartNumber | 0, nom
    if (k) { mo[k] = (mo[k] | 0) + 1; nom = ['tachometer', 'oilpressure', 'enginetemp', 'fuelflow'][mo[k] - 1] } else nom = AERO_CADRANS[n++]
    var it = nom ? rmtsC().Pack.getItem('mtsofficialpack', 'instrument_aircraft_' + nom) : null
    if (it != null) v.addInstrument(it, i)
  }
}
function apcVar(v, n, x) { v.getOrCreateVariable(n).setTo(x, true) }
function apcVide() { APC.l.forEach(o => { try { o.v.remove() } catch (x) { } }); APC.l = [] }
function apcPose(server, k) {
  apcVide()
  server.getCommands().performPrefixedCommand(server.createCommandSourceStack().withSuppressedOutput(), 'gamemode creative @a')
  var p = server.players.get(0), M = APC.m[k], P = Java.loadClass('minecrafttransportsimulator.packloading.PackParser'), P3 = Java.loadClass('minecrafttransportsimulator.baseclasses.Point3D')
  var W = Java.loadClass('mcinterface1211.WrapperWorld').getWrapperFor(server.overworld()), V = Java.loadClass('minecrafttransportsimulator.entities.instances.EntityVehicleF_Physics')
  var it = null; P.getAllItemsForPack(M[0], false).forEach(i => { var n = String(i.getRegistrationName()); if (!it && n.indexOf(M[0] + '.' + M[1]) == 0 && !/rouille|brul/.test(n)) it = i })
  if (!it) { console.info('[VPC] ERREUR appareil absent ' + M[1]); return }
  var v = new V(W, null, it, null), y0 = p.y + 60
  v.position.set(p.x, y0, p.z); v.prevPosition.set(v.position); v.orientation.setToAngles(new P3(0, 180, 0)); v.prevOrientation.set(v.orientation)
  if (M[0] == 'mtsofficialpack') aeroCadrans(v)
  W.spawnEntity(v); v.addPartsPostAddition(null, null); if (M[0] == 'mtsofficialpack') aeroEquiper(v, 'ancien')
  var t = v.fuelTank, ft = String(v.engines.get(0).definition.engine.fuelType), f = Java.loadClass('minecrafttransportsimulator.systems.ConfigSystem').settings.fuel.fuels.get(ft), fl = f ? String(f.keySet().iterator().next()) : 'gasoline'
  t.fill(fl, Java.loadClass('minecrafttransportsimulator.entities.instances.EntityFluidTank').WILDCARD_FLUID_MOD, t.getMaxLevel(), true)
  apcVar(v, 'p_brake', 0); apcVar(v, 'electric_power', 12)
  if (M[2] == 'avion' || M[2] == 'bombardier') { v.motion.set(new P3(0, 0, 2.0).rotate(v.orientation)); v.prevMotion.set(v.motion) }
  var s = null; v.allParts.forEach(q => { if (!s && q.placementDefinition.isController && q instanceof Java.loadClass('minecrafttransportsimulator.entities.instances.PartSeat')) s = q })
  if (s) s.setRider(Java.loadClass('mcinterface1211.WrapperPlayer').getWrapperFor(p), true)
  APC.l.push({ v: v, n: M[1], heli: /helico|guerre/.test(M[2]), y0: y0, t: 0 })
  console.info('[VPC] pose ' + it.getRegistrationName() + ' a ' + y0.toFixed(0) + ' pieces ' + v.allParts.size() + ' moteurs ' + v.engines.size() + ' carburant ' + fl + ' ' + t.getFluidLevel().toFixed(0) + ' pilote ' + (s != null))
}
// véhicule au sol, 5 blocs devant le joueur tourné vers lui ; batterie presque vide, réservoir plein ; complet par ses seules pièces d'origine
var APC_SOL = [['oamp', 'camaro', '_yellow', 1.0], ['atheriavh', 'velo', '_rouge', 0.8]]
function apcSol(server, k) {
  apcVide()
  var p = server.players.get(0), M = APC_SOL[k], P = Java.loadClass('minecrafttransportsimulator.packloading.PackParser'), P3 = Java.loadClass('minecrafttransportsimulator.baseclasses.Point3D')
  var W = Java.loadClass('mcinterface1211.WrapperWorld').getWrapperFor(server.overworld()), V = Java.loadClass('minecrafttransportsimulator.entities.instances.EntityVehicleF_Physics')
  var z = Math.floor(p.z) - 4.5, T = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types').MOTION_BLOCKING_NO_LEAVES
  var y = server.overworld().getHeight(T, Math.floor(p.x), Math.floor(z)), v = new V(W, null, P.getItem(M[0], M[1], M[2]), null)
  v.position.set(p.x, y + 1, z); v.prevPosition.set(v.position); v.orientation.setToAngles(new P3(0, 90, 0)); v.prevOrientation.set(v.orientation)
  W.spawnEntity(v); v.addPartsPostAddition(null, null)
  if (k == 0) { v.fuelTank.fill('gasoline', Java.loadClass('minecrafttransportsimulator.entities.instances.EntityFluidTank').WILDCARD_FLUID_MOD, v.fuelTank.getMaxLevel(), true) }
  APC.l.push({ v: v, n: M[1], sol: true, t: 0 })
  var n = p.getGameProfile().getName(), c = t => server.getCommands().performPrefixedCommand(server.createCommandSourceStack().withSuppressedOutput(), t)
  c('gamemode survival ' + n); c('clear ' + n); c('tp ' + n + ' ' + p.x + ' ' + y + ' ' + (z + 4.5) + ' facing ' + p.x + ' ' + (y + M[3] - 1.62) + ' ' + z)   // tp vise depuis les pieds
  console.info('[VPC] sol ' + M[1] + ' y ' + y + ' pieces ' + v.allParts.size() + ' moteurs ' + v.engines.size() + ' sieges ' + v.allParts.stream().filter(q => q instanceof Java.loadClass('minecrafttransportsimulator.entities.instances.PartSeat')).count())
}
ServerEvents.commandRegistry(e => {
  const { commands: C, arguments: A } = e
  e.register(C.literal('aeropc').requires(s => s.hasPermission(2))
    .then(C.literal('sol').then(C.argument('k', A.INTEGER.create(e)).executes(c => { try { apcSol(c.source.server, A.INTEGER.getResult(c, 'k')) } catch (x) { console.info('[VPC] ERREUR sol ' + x) } return 1 })))
    .then(C.literal('vide').executes(c => { apcVide(); return 1 }))
    .then(C.literal('pose').then(C.argument('k', A.INTEGER.create(e)).executes(c => { try { apcPose(c.source.server, A.INTEGER.getResult(c, 'k')) } catch (x) { console.info('[VPC] ERREUR pose ' + x) } return 1 }))))
})
ServerEvents.tick(e => { APC.l.forEach(o => { try {
  var v = o.v; o.t++; if (!v.isValid) { if (!o.fin) console.info('[VPC] ' + o.n + ' DETRUIT apres ' + o.t + ' ticks'); o.fin = 1; return }
  if (o.sol) {
    if (o.t % 100 == 0) console.info('[VPC] au sol ' + o.n + ' t' + o.t / 20 + ' s ' + (v.motion.length() * 72).toFixed(0) + ' km/h moteur ' + (v.engines.size() ? v.engines.get(0).running : 'aucun') + ' x ' + v.position.x.toFixed(0) + ' z ' + v.position.z.toFixed(0))
    return
  }
  if (o.t == 2) v.engines.forEach(m => { if (!m.running) m.autoStartEngine() })
  var y = v.position.y; v.orientation.convertToAngles(); var pit = v.orientation.angles.x
  apcVar(v, 'throttle', 1)
  if (o.heli) { apcVar(v, 'auto_level', 1); apcVar(v, 'throttle', y < o.y0 ? 0.85 : 0.65) }
  else apcVar(v, 'input_elevator', Math.max(-25, Math.min(25, (y < o.y0 ? 6 : 0) + pit * 2)))
  if (o.t % 100 == 0) console.info('[VPC] vol ' + o.n + ' t' + o.t / 20 + ' s y ' + y.toFixed(0) + ' ' + (v.motion.length() * 72).toFixed(0) + ' km/h moteurs ' + v.engines.stream().filter(m => m.running).count() + '/' + v.engines.size())
} catch (x) { if (!o.err) console.info('[VPC] vol ' + o.n + ' ' + x); o.err = 1 } }) })
