// ESSAIS DU 13/12, copie locale du serveur seulement. /zzess ... : pilote automatique et releves, journal [ESS]
var ESS = { auto: null, pts: null, jal: 0 }
function essLog(t) { console.info('[ESS] ' + t) }
function essVoiture(p) { var s = rmtsSiegeDe(p); return s ? s.vehicleOn : null }
function essPoints(nom) {
  if (nom == 'rallye') { var t = ralTrace(), l = []; for (var i = 0; i < t.n; i++) l.push([t.x[i], t.y[i], t.z[i]]); return l }
  var o = JsonIO.read('kubejs/config/zz_route_' + nom + '.json'), r = []
  o.get('p').forEach(q => r.push([+q.get(0), +q.get(1), +q.get(2)]))
  return r
}
ServerEvents.tick(event => {
  var a = ESS.auto; if (!a) return
  var s = event.server
  try {
    var p = s.playerList.getPlayerByName(a.nom), v = p ? essVoiture(p) : null
    if (!v) { if (++a.perdu > 100) { essLog('CONDUITE finie : joueur sans voiture'); ESS.auto = null } return }
    a.perdu = 0; a.t++
    var pts = a.pts, x = v.position.x, z = v.position.z, best = a.i, d = 1e9
    for (var k = Math.max(0, a.i - 3); k < Math.min(pts.length, a.i + 40); k++) { var e = (pts[k][0] - x) * (pts[k][0] - x) + (pts[k][2] - z) * (pts[k][2] - z); if (e < d) { d = e; best = k } }
    a.i = best; d = Math.sqrt(d)
    var vit = rmtsVitesse(v), vise = 7 + vit * 0.55, j = best, c = 0
    while (j < pts.length - 1 && c < vise) { c += Math.sqrt(Math.pow(pts[j + 1][0] - pts[j][0], 2) + Math.pow(pts[j + 1][2] - pts[j][2], 2)); j++ }
    var dx = pts[j][0] - x, dz = pts[j][2] - z, n = Math.sqrt(dx * dx + dz * dz) || 1, cap = rmtsCap(v)
    var croix = cap.x * (dz / n) - cap.z * (dx / n), dot = cap.x * dx / n + cap.z * dz / n, ang = Math.atan2(croix, dot) * 180 / Math.PI
    // virage a venir : on leve le pied
    var loin = Math.min(pts.length - 1, j + 8), vx = pts[loin][0] - pts[j][0], vz = pts[loin][2] - pts[j][2], vn = Math.sqrt(vx * vx + vz * vz) || 1
    var courbe = (dx / n) * (vx / vn) + (dz / n) * (vz / vn), but = a.vmax * (courbe < 0.6 ? 0.4 : courbe < 0.85 ? 0.6 : courbe < 0.95 ? 0.8 : 1)
    if (Math.abs(ang) > 25) but = Math.min(but, a.vmax * 0.5)
    rmtsVar(v, 'input_rudder').setTo(Math.max(-45, Math.min(45, ang * 1.6 * a.signe)), true)
    var m = rmtsMoteur(v)
    if (m != null && !m.running && a.t % 40 == 1) m.autoStartEngine()
    if (a.t == 1) rmtsFreinMain(v, false)
    v.throttleVar.setTo(vit < but ? (but - vit > 4 ? 1 : 0.5) : 0, true)
    rmtsVar(v, 'brake').setTo(vit > but + 3 ? 1 : 0, true)
    if (m != null && m.running && m.currentGearVar.currentValue < 1 && a.t % 10 == 0) m.shiftUp()
    if (a.boite) rmtsBoite(v, a)
    if (a.t % 40 == 0) {
      if (Math.sqrt(Math.pow(x - a.px, 2) + Math.pow(z - a.pz, 2)) < 1) a.immo++; else a.immo = 0
      a.dist += Math.sqrt(Math.pow(x - a.px, 2) + Math.pow(z - a.pz, 2)); a.px = x; a.pz = z
      var pl = -1; try { pl = Math.round(v.fuelTank.getFluidLevel()) } catch (e) { }
      if (a.immo || a.t % 200 == 0) essLog('CONDUITE ' + Math.round(a.t / 20) + ' s point ' + best + '/' + pts.length + ' pos ' + x.toFixed(1) + ' ' + v.position.y.toFixed(1) + ' ' + z.toFixed(1) + ' vitesse ' + vit.toFixed(1) + ' ecart ' + d.toFixed(1) + ' angle ' + ang.toFixed(0) + ' rapport ' + (m ? m.currentGearVar.currentValue + ' ' + (m.running ? Math.round(m.rpm) : 'ARRETE') : '-') + ' essence ' + pl + ' parcouru ' + Math.round(a.dist) + (a.immo ? ' IMMOBILE ' + a.immo * 2 + ' s' : ''))
    }
    if (best >= pts.length - 3) { essLog('CONDUITE arrivee en ' + Math.round(a.t / 20) + ' s, parcouru ' + Math.round(a.dist)); v.throttleVar.setTo(0, true); rmtsVar(v, 'brake').setTo(1, true); ESS.auto = null }
  } catch (x) { essLog('ERREUR conduite ' + x); ESS.auto = null }
})
ServerEvents.commandRegistry(event => {
  var C = event.commands, Arg = event.arguments
  event.register(C.literal('zzess').requires(s => s.hasPermission(2)).then(C.argument('a', Arg.GREEDY_STRING.create(event)).executes(ctx => {
    var a = String(Arg.GREEDY_STRING.getResult(ctx, 'a')).split(' '), s = ctx.source.server, p = ctx.source.player || s.players[0]
    try {
      if (a[0] == 'conduire') {   // conduire <rallye|route> <vmax> [boite 0/1] [signe]
        var v = essVoiture(p); if (!v) { essLog('pas en voiture'); return 0 }
        var pts = essPoints(a[1]), i = 0, d = 1e9; pts.forEach((q, k) => { var e = (q[0] - v.position.x) * (q[0] - v.position.x) + (q[2] - v.position.z) * (q[2] - v.position.z); if (e < d) { d = e; i = k } })
        ESS.auto = { nom: '' + p.username, pts: pts, i: i, vmax: +a[2] || 15, boite: a[3] != '0', signe: +a[4] || 1, t: 0, perdu: 0, immo: 0, dist: 0, px: v.position.x, pz: v.position.z }
        essLog('CONDUITE depart au point ' + i + '/' + pts.length)
      } else if (a[0] == 'stop') { var v2 = essVoiture(p); ESS.auto = null; if (v2) { v2.throttleVar.setTo(0, true); rmtsVar(v2, 'brake').setTo(1, true) } essLog('CONDUITE stop') }
      else if (a[0] == 'asseoir') { var l = taxiVehicules(s), m = null, dm = 400; for (var i2 = 0; i2 < l.size(); i2++) { var q = l.get(i2), e2 = Math.pow(q.position.x - p.x, 2) + Math.pow(q.position.z - p.z, 2); if (e2 < dm) { dm = e2; m = q } } essLog('asseoir ' + (m ? rmtsAsseoir(m, p, 0) : 'aucune voiture')) }
      else if (a[0] == 'placer') { var v4 = essVoiture(p); if (v4) { rmtsPlacer(v4, +a[1], +a[2], +a[3], +a[4]); essLog('placee') } else essLog('pas en voiture') }
      else if (a[0] == 'ouverture') { ACTES.ouverture = Date.now() - 3600000; essLog('ESSAI : le calendrier croit que le serveur a ouvert il y a 1 h') }
      else if (a[0] == 'descendre') { rmtsFaireDescendre(p); essLog('descendu') }
      else if (a[0] == 'live') {   // ce qui reste d'une soiree
        var n = {}, t = 0; s.overworld().getEntities().forEach(e => { if (e.tags.contains('atheria_live')) { t++; var k = '' + e.type; n[k] = (n[k] || 0) + 1 } })
        var aff = 0; s.overworld().getEntities().forEach(e => { if (/_display$/.test('' + e.type)) aff++ })
        essLog('LIVE entites marquees ' + t + ' ' + JSON.stringify(n) + ' ; entites d affichage chargees ' + aff + ' ; barres ' + s.getCustomBossEvents().getIds() + ' ; etat ' + (atheriaLiveEtat(s) ? atheriaLiveEtat(s).nom : 'aucun'))
      } else if (a[0] == 'siege') { var e3 = atheriaLiveEtat(s); if (!e3) essLog('SIEGE aucun'); else { var d3 = e3.data; essLog('SIEGE phase ' + d3.phase + ' vague ' + (d3.v + 1) + ' restants ' + d3.restants + ' a lacher ' + d3.aLacher + ' porte ' + d3.integrite + ' fiches ' + JSON.stringify(d3.j) + ' boss ' + JSON.stringify(d3.boss || null) + ' mission ' + (d3.mission ? d3.mission.cle : '-')) } }
      else if (a[0] == 'tick') essLog('TICK ' + (s.getAverageTickTimeNanos() / 1e6).toFixed(1) + ' ms')
      else if (a[0] == 'tags') essLog('TAGS ' + p.username + ' ' + p.tags)
      else if (a[0] == 'pnj') { var r = +a[1] || 30; p.level.getEntities(p, p.boundingBox.inflate(r)).forEach(e => { if (('' + e.type).indexOf('easy_npc') >= 0) essLog('PNJ ' + (e.customName ? e.customName.string : '-') + ' ' + e.x.toFixed(1) + ' ' + e.y.toFixed(1) + ' ' + e.z.toFixed(1) + ' ' + e.uuid + ' ' + e.tags) }) }
    } catch (x) { essLog('ERREUR ' + a.join(' ') + ' : ' + x) }
    return 1
  })))
})

// joueur d'essai : la soif ne tue pas pendant les releves
ServerEvents.tick(event => { if (event.server.tickCount % 200 != 0 || ESS.soif === false) return; event.server.players.forEach(p => { try { var q = atheriaBaseSoifEss(p); if (q) q.setThirst(20) } catch (e) { } }) })
function atheriaBaseSoifEss(p) { var A = Java.loadClass('dev.ghen.thirst.foundation.common.capability.ModAttachment').PLAYER_THIRST; return p['getData(java.util.function.Supplier)'](A) }
