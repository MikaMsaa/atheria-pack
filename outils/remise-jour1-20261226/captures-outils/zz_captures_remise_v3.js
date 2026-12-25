// 25/12 v3 : vues fixes avant/après de la carte sur monde-test (solo, aucune donnée serveur). Copie allégée de zz_captures_remise_v2.js (23/12).
// INERTE sans kubejs/capt/cmd.json. Champs d'une prise : id, n, dim, x y z (pieds), yaw, pitch, temps, attente (ticks avant la capture), fov,
// mesures ("x,y,z;x,y,z" : lumière des blocs vue par le jeu, écrite dans le journal).
var CAPT = { n: -1, etat: 'attente', t: 0, init: false, tick: 0, cmd: null, pretA: 0 }
var BP = Java.loadClass('net.minecraft.core.BlockPos')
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
function captDim() { try { return '' + Client.level.dimension().location() } catch (e) { return '' + Client.level.dimension } }
// toujours « execute in » : sans lui, tp ramène le joueur dans le monde normal
function captTp(c) {
  captCmd('execute in ' + S(c.get('dim')) + ' run tp ' + Client.player.getGameProfile().getName() + ' ' + Number(c.get('x')).toFixed(2) + ' ' + Number(c.get('y')).toFixed(2) + ' ' + Number(c.get('z')).toFixed(2) + ' ' + Number(c.get('yaw')).toFixed(1) + ' ' + Number(c.get('pitch')).toFixed(1))
}
// voile d'arrivée du pack : il attend la vidéo d'intro, que personne n'envoie ici, et reste figé si l'interface est masquée avant sa fin
function captVoile() { try { Java.loadClass('fr.atheria.accueil.client.Chargement').arrivee(false) } catch (e) { console.info('[CAPT] voile : ' + e) } }
function captHeure(c) { var srv = Client.getSingleplayerServer(), t = Number(c.get('temps')); srv.execute(() => { srv.overworld().setDayTime(t) }) }
function captMesures(c) {
  return S(c.get('mesures') || '').split(';').filter(m => m.length > 0).map(m => { var p = m.split(','); return m + '=' + Client.level.getBrightness(LL.BLOCK, new BP(Number(p[0]), Number(p[1]), Number(p[2]))) }).join(' ')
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
    captVoile(); CAPT.pretA = CAPT.tick + 100   // 5 s interface visible : le voile finit son fondu
    CAPT.init = true
    console.info('[CAPT] pret')
  }
  if (CAPT.tick % 20 == 0 && CAPT.etat == 'attente' && CAPT.tick > CAPT.pretA) {
    var c = null
    try { c = JsonIO.read('kubejs/capt/cmd.json') } catch (e) { c = null }
    if (c != null && c.get('n') != null && c.get('id') != null && Number(c.get('n')) != CAPT.n) {
      CAPT.n = Number(c.get('n')); CAPT.cmd = c
      captHeure(c); captCmd('weather clear'); captCmd('gamemode spectator ' + Client.player.getGameProfile().getName()); captTp(c); captVoile()
      Client.options.hideGui = true
      Client.options.fov().set(Math.round(Number(c.get('fov') || 70)))
      Client.options.setCameraType(Java.loadClass('net.minecraft.client.CameraType').FIRST_PERSON)
      if (Client.screen != null) { console.info('[CAPT] ecran ferme ' + Client.screen); Client.setScreen(null) }
      CAPT.etat = 'charge'; CAPT.t = 0
      console.info('[CAPT] cmd ' + CAPT.n + ' ' + S(c.get('id')))
    }
  }
  if (CAPT.etat == 'charge') {
    CAPT.t++
    var c1 = CAPT.cmd, ici = captDim() == S(c1.get('dim'))
    if (CAPT.t > 40 && ici && captPret(Number(c1.get('x')), Number(c1.get('z')), 6)) { CAPT.etat = 'pose'; CAPT.t = 0 }
    else if (CAPT.t > 2400) { CAPT.etat = 'pose'; CAPT.t = 0; console.info('[CAPT] chargement incomplet ' + S(c1.get('id')) + ' dimension ' + captDim()) }
  } else if (CAPT.etat == 'pose') {
    CAPT.t++
    if (Client.screen != null) { if (CAPT.t % 20 == 1) console.info('[CAPT] ecran ferme (pose) ' + Client.screen); Client.setScreen(null) }
    // atheria_cycle.js avance l'heure : on la refige ; et on tient la caméra
    if (CAPT.t % 10 == 1) captHeure(CAPT.cmd)
    if (CAPT.t % 100 == 1) { captTp(CAPT.cmd); captVoile() }
    if (CAPT.t >= Number(CAPT.cmd.get('attente') || 600)) {
      var id = S(CAPT.cmd.get('id')), p = Client.player
      Java.loadClass('net.minecraft.client.Screenshot').grab(Client.gameDirectory, 'capt_' + id + '.png', Client.getMainRenderTarget(), msg => {})
      console.info('[CAPT] lumiere ' + id + ' ' + captDim() + ' ' + captMesures(CAPT.cmd))
      console.info('[CAPT] fini ' + CAPT.n + ' ' + id + ' fps ' + Client.getFps() + ' position ' + p.getX().toFixed(1) + ' ' + p.getY().toFixed(1) + ' ' + p.getZ().toFixed(1))
      CAPT.etat = 'attente'
    }
  }
})
