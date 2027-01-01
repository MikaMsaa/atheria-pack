// ESSAI SEULEMENT (instance de test) : mêmes vues sans le mod d'ambiance, avec lui, puis avec le shader ; images et mesures. INERTE sans kubejs/amb/plan.json.
// plan : { essai, leger, attente, mesure (ticks), vues: [{ id, x, y, z, yaw, pitch }], etapes: [{ nom, mode: coupe|mod|shader, temps, pluie, image, dh }], suite: autre plan, joué ensuite }
var AMB = { i: -1, etat: 'debut', t: 0, tick: 0, plan: null, mode: '', img: [], gpu: [], q: [], qi: 0, der: 0, mes: false, dh: true,
  FU: Java.loadClass('org.apache.commons.io.FileUtils'), IA: Java.loadClass('net.irisshaders.iris.api.v0.IrisApi'), GL: Java.loadClass('org.lwjgl.opengl.GL33C'), GLFW: Java.loadClass('org.lwjgl.glfw.GLFW') }
function ambLog(t) { console.info('[AMB] ' + t) }
function ambF(n) { return AMB.FU['getFile(java.lang.String[])'](['kubejs', 'amb', n]) }
function ambLire(n) { var f = ambF(n); return f.exists() ? String(AMB.FU['readFileToString(java.io.File,java.lang.String)'](f, 'UTF-8')) : null }
function ambCmd(c) {
  var s = Client.getSingleplayerServer()
  if (s) s.execute(() => { s.getCommands().performPrefixedCommand(s.createCommandSourceStack().withSuppressedOutput(), c) })
  else Client.player.connection.sendCommand(c)
}
function ambHeure(h) { var s = Client.getSingleplayerServer(); if (s) s.execute(() => { s.overworld().setDayTime(h) }); else ambCmd('time set ' + h) }
function ambDh() { return Java.loadClass('com.seibel.distanthorizons.api.DhApi').Delayed.configs.graphics() }
// réglages des plus petits PC : palier 0 d'atheria_reglages 1.0.25
function ambLeger() {
  var o = Client.options, I = Java.loadClass('java.lang.Integer'), E = 'com.seibel.distanthorizons.api.enums.config.', g = ambDh()
  o.renderDistance().set(I.valueOf('5')); o.biomeBlendRadius().set(I.valueOf('0')); o.entityDistanceScaling().set(Java.loadClass('java.lang.Double').valueOf('0.5')); o.entityShadows().set(false)
  o.graphicsMode().set(Java.loadClass('net.minecraft.client.GraphicsStatus').FAST); o.cloudStatus().set(Java.loadClass('net.minecraft.client.CloudStatus').OFF); o.particles().set(Java.loadClass('net.minecraft.client.ParticleStatus').MINIMAL)
  g.chunkRenderDistance().setValue(I.valueOf('64')); g.horizontalQuality().setValue(Java.loadClass(E + 'EDhApiHorizontalQuality').LOWEST); g.verticalQuality().setValue(Java.loadClass(E + 'EDhApiVerticalQuality').LOW)
  ambLog('petit PC : ' + [o.renderDistance().get(), o.graphicsMode().get(), o.cloudStatus().get(), g.chunkRenderDistance().getValue(), g.horizontalQuality().getValue(), g.verticalQuality().getValue()].join(' '))
}
function ambMode(m) {
  if (m == AMB.mode) return
  var ch = m == 'shader', iris = AMB.IA.getInstance()
  if (iris.isShaderPackInUse() != ch) iris.getConfig().setShadersEnabledAndApply(ch)
  // plan.essai = false : jar publié, sans réglages d'essai ; seuls les modes mod et shader existent
  if (!ch && AMB.plan.essai !== false) {
    var A = Java.loadClass('fr.atheria.ambiance.Ambiance'), t = ambLire('ambiance.json')
    AMB.FU['writeStringToFile(java.io.File,java.lang.String,java.lang.String)'](ambF('essai.json'), t.replace(/"coupe": *(true|false)/, '"coupe": ' + (m == 'coupe')), 'UTF-8')
    A.essai = String(ambF('essai.json').getAbsolutePath())
    // sans le mod : la brume et l'ombrage du lointain redeviennent ceux du pack
    if (m == 'coupe') { var g = ambDh(), f = g.fog().farFog(); [g.ambientOcclusion().enabled(), f.farFogFalloff(), f.farFogStartDistance(), f.farFogEndDistance(), f.farFogDensity(), f.farFogMaxThickness()].forEach(v => v.clearValue()) }
  }
  Client.levelRenderer.allChanged(); AMB.mode = m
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
      ;['gamemode spectator ' + n, 'gamerule doDaylightCycle false', 'gamerule doWeatherCycle false', 'gamerule doMobSpawning false'].forEach(c => ambCmd(c))
      try { Java.loadClass('dynamic_fps.impl.config.DynamicFPSConfig').INSTANCE.setEnabled(false) } catch (e) { ambLog('dynamic fps ' + e) }
      Client.options.pauseOnLostFocus = false; Client.options.framerateLimit().set(260); Client.options.enableVsync().set(false)
      try { Java.loadClass('fr.atheria.accueil.client.Chargement').arrivee(false) } catch (e) { ambLog('voile ' + e) }
      if (AMB.plan.leger) ambLeger()
      AMB.etat = 'voile'; AMB.t = 0; ambLog('pret, carte ' + AMB.GL.glGetString(0x1F01)); return
    }
    if (AMB.etat == 'voile') { if (AMB.t > 120) { Client.options.hideGui = true; AMB.etat = 'suivant' } return }
    if (AMB.etat == 'suivant') {
      AMB.i++; var nv = AMB.plan.vues.length, ne = AMB.plan.etapes.length
      if (AMB.i >= nv * ne && AMB.plan.suite) { AMB.plan = AMB.plan.suite; AMB.i = -1; if (AMB.plan.leger) ambLeger(); return }
      if (AMB.i >= nv * ne) { AMB.etat = 'fini'; ambLog('FINI'); return }
      AMB.v = AMB.plan.vues[Math.floor(AMB.i / ne)]; AMB.e = AMB.plan.etapes[AMB.i % ne]; AMB.neuf = AMB.i % ne == 0
      if (Client.screen != null) Client.setScreen(null)
      ambCmd('weather ' + (AMB.e.pluie ? 'rain' : 'clear') + ' 1000000'); ambHeure(AMB.e.temps)
      ambCmd('tp ' + Client.player.getGameProfile().getName() + ' ' + [AMB.v.x, AMB.v.y, AMB.v.z, AMB.v.yaw, AMB.v.pitch].join(' '))
      var dh = AMB.e.dh !== false; AMB.change = AMB.mode != AMB.e.mode || AMB.dh != dh
      if (AMB.dh != dh) { ambDh().renderingEnabled().setValue(dh); AMB.dh = dh }
      ambMode(AMB.e.mode); AMB.etat = 'attend'; AMB.t = 0; return
    }
    if (AMB.etat == 'attend') {
      if (AMB.t % 10 == 1) ambHeure(AMB.e.temps)
      if (AMB.t % 100 == 60 && Client.screen != null) Client.setScreen(null)
      var a = AMB.plan.attente * (AMB.neuf ? 3 : AMB.change || AMB.e.pluie ? 2 : 1)
      if (AMB.t >= a) { AMB.img = []; AMB.gpu = []; AMB.der = 0; AMB.qi = 0; AMB.mes = AMB.plan.mesure > 0; AMB.etat = 'mesure'; AMB.t = 0 }
      return
    }
    if (AMB.etat == 'mesure' && AMB.t >= AMB.plan.mesure) {
      AMB.mes = false; var s = AMB.img.reduce((x, y) => x + y, 0), nom = AMB.v.id + '-' + AMB.e.nom + '-' + AMB.e.mode
      ambLog('mesure ' + nom + ' images/s ' + (AMB.img.length ? (1000 * AMB.img.length / s).toFixed(1) : '?') + ' ; 1 % les plus lentes ' + ambRang(AMB.img, 0.99).toFixed(2) + ' ms ; carte graphique médiane ' + ambRang(AMB.gpu, 0.5).toFixed(3) + ' ms ; ' + AMB.img.length + ' images ; ' + Client.getWindow().getWidth() + 'x' + Client.getWindow().getHeight())
      if (AMB.e.image) Java.loadClass('net.minecraft.client.Screenshot').grab(Client.gameDirectory, 'amb_' + nom + '.png', Client.getMainRenderTarget(), m => {})
      AMB.etat = 'suivant'
    }
  } catch (x) { ambLog('ERREUR ' + x); AMB.etat = 'fini' }
})
