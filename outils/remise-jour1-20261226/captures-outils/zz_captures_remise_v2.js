// 23/12 v2 : hauteur avec MOTION_BLOCKING (MOTION_BLOCKING_NO_LEAVES n'existe pas cote client : -64 -> camera sous terre en v1).
// 23/12 remise a neuf du 26/12 : vues de controle sur monde-test (solo, aucune donnee serveur).
// Copie de zz_captures_accueil-ciel.js (07/12) + placement automatique de la camera. INERTE sans kubejs/capt/cmd.json.
// Champs d'une prise : id, n, temps, place (regard | dedans | rue | haut | autorue | fixe), tx ty tz (point vise), yaw, pitch,
// cle (meme placement pour la prise de jour et celle de nuit), rayon (chunks a attendre), charge (ticks apres chargement), attente (ticks avant la capture), fov.
var CAPT = { n: -1, etat: 'attente', t: 0, init: false, tick: 0, cmd: null, cam: null, places: {}, rues: null }
var BP = Java.loadClass('net.minecraft.core.BlockPos')
var HM = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
var LL = Java.loadClass('net.minecraft.world.level.LightLayer')
function S(v) { return ('' + v).replace(/^"|"$/g, '') }
function captCmd(c) {
  var srv = Client.getSingleplayerServer(); if (!srv) return
  srv.execute(() => { srv.getCommands().performPrefixedCommand(srv.createCommandSourceStack().withSuppressedOutput(), c) })
}
function captPret(x, z, R) {
  var cs = Client.level.getChunkSource(), cx = Math.floor(x) >> 4, cz = Math.floor(z) >> 4
  for (var dx = -R; dx <= R; dx++) for (var dz = -R; dz <= R; dz++) if (!cs.hasChunk(cx + dx, cz + dz)) return false
  return true
}
function plein(x, y, z) { return Client.level.getBlockState(new BP(Math.floor(x), Math.floor(y), Math.floor(z))).blocksMotion() }
function hauteur(x, z) { return Client.level.getHeight(HM.MOTION_BLOCKING, Math.floor(x), Math.floor(z)) }
// y des pieds : premier bloc plein avec 2 blocs libres au-dessus, en descendant depuis yh
function sol(x, z, yh) {
  for (var y = Math.floor(yh); y > Math.floor(yh) - 24; y--) if (plein(x, y, z) && !plein(x, y + 1, z) && !plein(x, y + 2, z)) return y + 1
  return null
}
function libre(ax, ay, az, bx, by, bz) {
  var d = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay) + (bz - az) * (bz - az)), n = Math.ceil(d * 4)
  for (var i = 1; i < n - 4; i++) { var f = i / n; if (plein(ax + (bx - ax) * f, ay + (by - ay) * f, az + (bz - az) * f)) return false }
  return true
}
function angles(ex, ey, ez, tx, ty, tz) {
  var dx = tx - ex, dy = ty - ey, dz = tz - ez
  return { yaw: Math.atan2(-dx, dz) * 180 / Math.PI, pitch: -Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)) * 180 / Math.PI }
}
// distance libre a hauteur des yeux dans la direction yaw (40 blocs max)
function portee(x, ey, z, yaw) {
  var r = yaw * Math.PI / 180, dx = -Math.sin(r), dz = Math.cos(r)
  for (var d = 0.5; d <= 40; d += 0.5) if (plein(x + dx * d, ey, z + dz * d)) return d
  return 40
}
function meilleurYaw(x, ey, z) {
  var best = 0, bd = -1
  for (var k = 0; k < 8; k++) { var y = k * 45, d = portee(x, ey, z, y); if (d > bd) { bd = d; best = y } }
  return { yaw: best, d: bd }
}
var DIRS = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]]
function choisirRues() {
  if (CAPT.rues) return CAPT.rues
  var cands = []
  for (var x = 2400; x <= 2600; x += 3) for (var z = -3100; z <= -2960; z += 3) {
    var h = hauteur(x, z); if (h < 60 || h > 72) continue
    var l = Client.level.getBrightness(LL.BLOCK, new BP(x, h, z)); if (l >= 9) cands.push({ x: x, z: z, h: h, l: l, s: 0 })
  }
  cands.forEach(a => { cands.forEach(b => { var dx = a.x - b.x, dz = a.z - b.z; if (dx * dx + dz * dz < 100) a.s += b.l }) })
  cands.sort((a, b) => b.s - a.s)
  var pris = []
  for (var i = 0; i < cands.length && pris.length < 2; i++) {
    var a = cands[i], ok = (a.x - 2485) * (a.x - 2485) + (a.z + 2955) * (a.z + 2955) >= 1600
    pris.forEach(p => { if ((a.x - p.x) * (a.x - p.x) + (a.z - p.z) * (a.z - p.z) < 2500) ok = false })
    if (ok) pris.push(a)
  }
  console.info('[CAPT] rues candidates ' + cands.length + ' choisies ' + pris.map(p => p.x + ',' + p.h + ',' + p.z + ' score ' + p.s).join(' ; '))
  CAPT.rues = pris; return pris
}
function placer(c) {
  var m = S(c.get('place') || 'fixe')
  if (m == 'fixe') return { x: Number(c.get('x')), y: Number(c.get('y')), z: Number(c.get('z')), yaw: Number(c.get('yaw')), pitch: Number(c.get('pitch')), note: 'fixe' }
  var tx = Number(c.get('tx')), tz = Number(c.get('tz')), ty = c.get('ty') != null ? Number(c.get('ty')) : hauteur(tx, tz)
  if (m == 'autorue') {
    var r = choisirRues()[Number(c.get('rang') || 0)]
    if (!r) return null
    tx = r.x; tz = r.z; ty = r.h; m = 'rue'
  }
  if (m == 'regard') {
    var cx0 = tx + 0.5, cy0 = ty + 1.0, cz0 = tz + 0.5, reculs = [10, 8, 6, 12, 5, 4]
    for (var i = 0; i < reculs.length; i++) for (var k = 0; k < 8; k++) {
      var d = DIRS[k], nn = Math.sqrt(d[0] * d[0] + d[1] * d[1]), cx = cx0 + d[0] / nn * reculs[i], cz = cz0 + d[1] / nn * reculs[i], f = sol(cx, cz, ty + 5)
      if (f == null || Math.abs(f - ty) > 4) continue
      if (!libre(cx, f + 1.62, cz, cx0, cy0, cz0)) continue
      var a = angles(cx, f + 1.62, cz, cx0, cy0, cz0)
      return { x: cx, y: f, z: cz, yaw: a.yaw, pitch: a.pitch, note: 'recul ' + reculs[i] }
    }
    var a2 = angles(cx0, ty + 1.62, cz0 + 3, cx0, cy0, cz0)
    return { x: cx0, y: ty, z: cz0 + 3, yaw: a2.yaw, pitch: a2.pitch, note: 'repli sans vue degagee' }
  }
  if (m == 'dedans' || m == 'rue') {
    var f2 = m == 'dedans' ? ty : (sol(tx + 0.5, tz + 0.5, ty + 3) || ty)
    if (c.get('yaw') != null) return { x: tx + 0.5, y: f2, z: tz + 0.5, yaw: Number(c.get('yaw')), pitch: Number(c.get('pitch') || 0), note: m + ' yaw impose' }
    var b = meilleurYaw(tx + 0.5, f2 + 1.62, tz + 0.5)
    return { x: tx + 0.5, y: f2, z: tz + 0.5, yaw: b.yaw, pitch: Number(c.get('pitch') || 0), note: m + ' portee ' + b.d }
  }
  if (m == 'haut') return { x: tx + 0.5, y: hauteur(tx, tz) + Number(c.get('dessus') || 40), z: tz + 0.5, yaw: Number(c.get('yaw')), pitch: Number(c.get('pitch') || 8), note: 'haut, sol ' + hauteur(tx, tz) }
  return null
}
ClientEvents.tick(event => {
  if (!Client.player || !Client.level || !Client.getSingleplayerServer()) return
  // 06/12 : jamais la souris de Mika
  try { if (Client.mouseHandler.isMouseGrabbed()) Client.mouseHandler.releaseMouse() } catch (e) {}
  CAPT.tick++
  if (!CAPT.init) {
    if (CAPT.tick % 100 != 1) return
    var f = null
    try { f = JsonIO.read('kubejs/capt/cmd.json') } catch (e) { f = null }
    if (f == null) { CAPT.tick = 0; return }
    if (CAPT.tick < 200) return
    var nom0 = Client.player.getGameProfile().getName()
    ;['gamemode spectator ' + nom0, 'gamerule doDaylightCycle false', 'gamerule doWeatherCycle false', 'weather clear', 'gamerule doMobSpawning false'].forEach(c => captCmd(c))
    Client.options.pauseOnLostFocus = false
    CAPT.init = true
    console.info('[CAPT] pret')
  }
  if (CAPT.tick % 20 == 0 && CAPT.etat == 'attente') {
    var c = null
    try { c = JsonIO.read('kubejs/capt/cmd.json') } catch (e) { c = null }
    if (c != null && c.get('n') != null && c.get('id') != null && Number(c.get('n')) != CAPT.n) {
      CAPT.n = Number(c.get('n')); CAPT.cmd = c
      if (c.get('stop') != null) { Client.stop(); return }
      var nom = Client.player.getGameProfile().getName(), srv = Client.getSingleplayerServer(), temps = Number(c.get('temps') || 6000)
      srv.execute(() => { srv.overworld().setDayTime(temps) })
      captCmd('weather clear')
      captCmd('gamemode spectator ' + nom)
      var vx = c.get('tx') != null ? Number(c.get('tx')) : Number(c.get('x')), vz = c.get('tz') != null ? Number(c.get('tz')) : Number(c.get('z'))
      var vy = c.get('ty') != null ? Number(c.get('ty')) + 1 : (c.get('y') != null ? Number(c.get('y')) : 120)
      captCmd('tp ' + nom + ' ' + vx + ' ' + vy + ' ' + vz)
      Client.options.hideGui = true
      Client.options.fov().set(Math.round(Number(c.get('fov') || 70)))
      Client.options.setCameraType(Java.loadClass('net.minecraft.client.CameraType').FIRST_PERSON)
      if (Client.screen != null) { console.info('[CAPT] ecran ferme ' + Client.screen); Client.setScreen(null) }
      CAPT.etat = 'charge'; CAPT.t = 0
      console.info('[CAPT] cmd ' + CAPT.n + ' ' + c.get('id'))
    }
  }
  if (CAPT.etat == 'charge') {
    CAPT.t++
    var c1 = CAPT.cmd, vx1 = c1.get('tx') != null ? Number(c1.get('tx')) : Number(c1.get('x')), vz1 = c1.get('tz') != null ? Number(c1.get('tz')) : Number(c1.get('z'))
    if (CAPT.t > 40 && captPret(vx1, vz1, Number(c1.get('rayon') || 6))) { CAPT.etat = 'apres'; CAPT.t = 0 }
    if (CAPT.t > 2400) { CAPT.etat = 'apres'; CAPT.t = 0; console.info('[CAPT] chargement incomplet ' + c1.get('id')) }
  } else if (CAPT.etat == 'apres') {
    CAPT.t++
    if (CAPT.t >= Number(CAPT.cmd.get('charge') || 100)) {
      var cle = S(CAPT.cmd.get('cle') || CAPT.cmd.get('id')), p = CAPT.places[cle]
      if (!p) { try { p = placer(CAPT.cmd) } catch (e) { console.info('[CAPT] erreur placement ' + cle + ' ' + e); p = null } }
      if (!p) { console.info('[CAPT] fini ' + CAPT.n + ' ' + CAPT.cmd.get('id') + ' SANS_PLACE'); CAPT.etat = 'attente'; return }
      CAPT.places[cle] = p; CAPT.cam = p
      var nom2 = Client.player.getGameProfile().getName()
      captCmd('tp ' + nom2 + ' ' + p.x.toFixed(2) + ' ' + p.y.toFixed(2) + ' ' + p.z.toFixed(2) + ' ' + p.yaw.toFixed(1) + ' ' + p.pitch.toFixed(1))
      console.info('[CAPT] place ' + cle + ' ' + p.x.toFixed(2) + ' ' + p.y.toFixed(2) + ' ' + p.z.toFixed(2) + ' ' + p.yaw.toFixed(1) + ' ' + p.pitch.toFixed(1) + ' (' + p.note + ')')
      CAPT.etat = 'pose'; CAPT.t = 0
    }
  } else if (CAPT.etat == 'pose') {
    CAPT.t++
    if (Client.screen != null) { if (CAPT.t % 20 == 1) console.info('[CAPT] ecran ferme (pose) ' + Client.screen); Client.setScreen(null) }
    // atheria_cycle.js avance l'heure : on la refige
    if (CAPT.t % 10 == 1) { var sv = Client.getSingleplayerServer(), tp = Number(CAPT.cmd.get('temps') || 6000); sv.execute(() => { sv.overworld().setDayTime(tp) }) }
    if (CAPT.t % 100 == 50) { var q = CAPT.cam, nom3 = Client.player.getGameProfile().getName(); captCmd('tp ' + nom3 + ' ' + q.x.toFixed(2) + ' ' + q.y.toFixed(2) + ' ' + q.z.toFixed(2) + ' ' + q.yaw.toFixed(1) + ' ' + q.pitch.toFixed(1)) }
    if (CAPT.t >= Number(CAPT.cmd.get('attente') || 600)) {
      var Ecran = Java.loadClass('net.minecraft.client.Screenshot'), id = S(CAPT.cmd.get('id'))
      Ecran.grab(Client.gameDirectory, 'capt_' + id + '.png', Client.getMainRenderTarget(), msg => {})
      console.info('[CAPT] fini ' + CAPT.n + ' ' + id + ' fps ' + Client.getFps())
      CAPT.etat = 'attente'
    }
  }
})
