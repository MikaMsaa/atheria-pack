// ESSAI SEULEMENT (instance de test) : v4 avions, puis une voiture et un vélo montés d'un vrai clic droit. Le joueur pilote chaque appareil en vol (pilote automatique du serveur), sans puis avec shader ; images par seconde. INERTE sans kubejs/vpc/plan.json.
// plan : { essai, attente, mesure (ticks), vues: [{ id, x, y, z, yaw, pitch }], etapes: [{ nom, veh, phares, roule, shader, temps, pluie, image }] }
var AMB = { i: -1, etat: 'debut', t: 0, tick: 0, plan: null, mode: '', img: [], gpu: [], q: [], qi: 0, der: 0, mes: false,
  FU: Java.loadClass('org.apache.commons.io.FileUtils'), IA: Java.loadClass('net.irisshaders.iris.api.v0.IrisApi'), GL: Java.loadClass('org.lwjgl.opengl.GL33C'), GLFW: Java.loadClass('org.lwjgl.glfw.GLFW') }
function ambLog(t) { console.info('[VPC] ' + t) }
function ambF(n) { return AMB.FU['getFile(java.lang.String[])'](['kubejs', 'vpc', n]) }
function ambLire(n) { var f = ambF(n); return f.exists() ? String(AMB.FU['readFileToString(java.io.File,java.lang.String)'](f, 'UTF-8')) : null }
function ambCmd(c) {
  var s = Client.getSingleplayerServer()
  if (s) s.execute(() => { s.getCommands().performPrefixedCommand(s.createCommandSourceStack().withSuppressedOutput(), c) })
  else Client.player.connection.sendCommand(c)
}
function ambHeure(h) { var s = Client.getSingleplayerServer(); if (s) s.execute(() => { s.overworld().setDayTime(h) }); else ambCmd('time set ' + h) }
function ambMode(e) {
  var iris = AMB.IA.getInstance(), ch = !!e.shader
  if (iris.isShaderPackInUse() != ch) { iris.getConfig().setShadersEnabledAndApply(ch); Client.levelRenderer.allChanged() }
  if (e.avion != null) ambCmd('aeropc pose ' + e.avion)
  if (e.sol != null) ambCmd('aeropc sol ' + e.sol)
}
NativeEvents.onEvent('net.neoforged.neoforge.client.event.RenderFrameEvent$Pre', e => {
  if (!AMB.mes) return
  try { if (!AMB.q.length) for (var k = 0; k < 16; k++) AMB.q.push(AMB.GL.glGenQueries()); AMB.GL.glQueryCounter(AMB.q[AMB.qi * 2], 0x8E28); AMB.ouvert = true } catch (x) { ambLog('compteur ' + x); AMB.mes = false }
})
NativeEvents.onEvent('net.neoforged.neoforge.client.event.RenderFrameEvent$Post', e => {
  if (!AMB.mes || !AMB.ouvert) return
  try {
    AMB.GL.glQueryCounter(AMB.q[AMB.qi * 2 + 1], 0x8E28); AMB.ouvert = false
    var n = AMB.GLFW.glfwGetTime(); if (AMB.der) AMB.img.push((n - AMB.der) * 1000); AMB.der = n
    AMB.qi = (AMB.qi + 1) % 8
    if (AMB.img.length > 9) AMB.gpu.push((Number(AMB.GL.glGetQueryObjecti64(AMB.q[AMB.qi * 2 + 1], 0x8866)) - Number(AMB.GL.glGetQueryObjecti64(AMB.q[AMB.qi * 2], 0x8866))) / 1e6)
  } catch (x) { ambLog('compteur ' + x); AMB.mes = false }
})
// aucun son pendant la passe : après le réglage imposé par le pack (34 %), dans le même instant
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', e => {
  if (AMB.son && Client.player && AMB.tick % 20) return
  try { if (ambLire('plan.json')) { Client.options.getSoundSourceOptionInstance(Java.loadClass('net.minecraft.sounds.SoundSource').MASTER).set(0); AMB.son = true } } catch (x) { ambLog('son ' + x) }
})
function ambRang(l, p) { var a = l.slice().sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : 0 }
ClientEvents.tick(event => {
  try {
    if (!Client.player || !Client.level) return
    if (Client.getSingleplayerServer()) try { if (Client.mouseHandler.isMouseGrabbed()) Client.mouseHandler.releaseMouse() } catch (e) {}
    AMB.tick++; AMB.t++
    if (AMB.etat == 'debut') {
      if (AMB.tick % 100 != 1) return
      var p = ambLire('plan.json'); if (!p) { AMB.tick = 1; return }
      if (AMB.tick < 200) return
      AMB.plan = JSON.parse(p); var n = Client.player.getGameProfile().getName()
      ;['gamemode creative ' + n, 'gamerule doDaylightCycle false', 'gamerule doWeatherCycle false', 'gamerule doMobSpawning false'].forEach(c => ambCmd(c))
      try { Java.loadClass('dynamic_fps.impl.config.DynamicFPSConfig').INSTANCE.setEnabled(false) } catch (e) { ambLog('dynamic fps ' + e) }
      Client.options.pauseOnLostFocus = false; Client.options.framerateLimit().set(260); Client.options.enableVsync().set(false)
      try { Java.loadClass('fr.atheria.accueil.client.Chargement').arrivee(false) } catch (e) { ambLog('voile ' + e) }
      AMB.etat = 'voile'; AMB.t = 0; ambLog('pret, carte ' + AMB.GL.glGetString(0x1F01)); return
    }
    if (AMB.etat == 'voile') { if (AMB.t > 120) { Client.options.hideGui = false; AMB.etat = 'suivant' } return }
    if (AMB.etat == 'suivant') {
      AMB.i++; var nv = AMB.plan.vues.length, ne = AMB.plan.etapes.length
      if (AMB.i >= nv * ne) { AMB.etat = 'fini'; ambLog('FINI'); return }
      AMB.v = AMB.plan.vues[Math.floor(AMB.i / ne)]; AMB.e = AMB.plan.etapes[AMB.i % ne]; AMB.neuf = AMB.i % ne == 0
      if (Client.screen != null) Client.setScreen(null)
      if (!AMB.e.clic) {
        ambCmd('aeropc vide')
        ambCmd('weather ' + (AMB.e.pluie ? 'rain' : 'clear') + ' 1000000'); ambHeure(AMB.e.temps)
        ambCmd('tp ' + Client.player.getGameProfile().getName() + ' ' + [AMB.v.x, AMB.v.y, AMB.v.z, AMB.v.yaw, AMB.v.pitch].join(' '))
      }
      AMB.change = AMB.shader != !!AMB.e.shader; AMB.shader = !!AMB.e.shader; ambMode(AMB.e); AMB.etat = 'attend'; AMB.t = 0; return
    }
    if (AMB.etat == 'attend') {
      if (AMB.t % 10 == 1) ambHeure(AMB.e.temps)
      if (AMB.t % 100 == 60 && Client.screen != null) Client.setScreen(null)
      // le vrai clic droit du joueur : même chemin que la souris, sans toucher à celle du PC
      if (AMB.e.clic && (AMB.t == 40 || AMB.t == 43)) Client.options.keyUse.setDown(AMB.t == 40)
      if (AMB.e.clic && AMB.t == 60) { ambLog('clic ' + AMB.e.nom + ' assis=' + Client.player.isPassenger()) }
      var a = AMB.plan.attente * (AMB.neuf ? 3 : AMB.change || AMB.e.pluie ? 2 : 1)
      if (AMB.t >= a) { AMB.img = []; AMB.gpu = []; AMB.der = 0; AMB.qi = 0; AMB.mes = AMB.plan.mesure > 0; AMB.etat = 'mesure'; AMB.t = 0 }
      return
    }
    if (AMB.etat == 'mesure' && AMB.t >= AMB.plan.mesure) {
      AMB.mes = false; var s = AMB.img.reduce((x, y) => x + y, 0), nom = AMB.v.id + '-' + AMB.e.nom
      ambLog('mesure ' + nom + ' images/s ' + (AMB.img.length ? (1000 * AMB.img.length / s).toFixed(1) : '?') + ' ; 1 % les plus lentes ' + ambRang(AMB.img, 0.99).toFixed(2) + ' ms ; carte graphique médiane ' + ambRang(AMB.gpu, 0.5).toFixed(3) + ' ms ; ' + AMB.img.length + ' images ; ' + Client.getWindow().getWidth() + 'x' + Client.getWindow().getHeight())
      if (AMB.e.image) Java.loadClass('net.minecraft.client.Screenshot').grab(Client.gameDirectory, 'vpc_' + nom + '.png', Client.getMainRenderTarget(), m => {})
      if (AMB.i + 1 >= AMB.plan.vues.length * AMB.plan.etapes.length) ambCmd('aeropc vide')
      AMB.etat = 'suivant'
    }
  } catch (x) { ambLog('ERREUR ' + x); AMB.etat = 'fini' }
})
