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
// v5 : plan.mires = distance, taille, écarts ; chaque vue est un axe, les heures défilent d'abord. Les blocs n'existent que dans l'image du client : le monde ne change pas.
var MIRES = [[4, 1, 0, -0.55], [8, 1, -0.4, -0.2], [16, 1, 0, -0.2], [28, 2, 0.3, -0.2], [44, 2, -0.32, 0.02], [64, 3, -0.12, 0.02], [84, 3, 0.19, 0.02], [104, 4, 0.3, 0.02]]
function ambAxe(v) { var a = v.yaw * Math.PI / 180; return { f: [Math.round(-Math.sin(a)), Math.round(Math.cos(a))], d: [Math.round(-Math.cos(a)), Math.round(-Math.sin(a))], o: [v.x, v.y + 1.62, v.z] } }
function ambPanneau(v, m) {
  var A = ambAxe(v), b = [A.o[0] + A.f[0] * m[0] + A.d[0] * m[0] * m[2], A.o[1] + m[0] * m[3], A.o[2] + A.f[1] * m[0] + A.d[1] * m[0] * m[2]].map(Math.floor)
  return { b: b, A: A, s: m[1] }
}
function ambPoserMires() {
  var BP = Java.loadClass('net.minecraft.core.BlockPos'), B = Java.loadClass('net.minecraft.world.level.block.Blocks'), n = 0
  if (AMB.plan.panneaux) MIRES = AMB.plan.panneaux
  AMB.plan.vues.forEach(v => MIRES.forEach(m => { var p = ambPanneau(v, m)
    for (var c = 0; c < 2; c++) for (var i = 0; i < p.s; i++) for (var j = 0; j < p.s; j++) {
      var q = new BP(p.b[0] + p.A.d[0] * (i + c * p.s), p.b[1] + j, p.b[2] + p.A.d[1] * (i + c * p.s))
      if (Client.level['setBlock(net.minecraft.core.BlockPos,net.minecraft.world.level.block.state.BlockState,int)'](q, (c ? B.WHITE_CONCRETE : B.BLACK_CONCRETE).defaultBlockState(), 3)) n++
    } }))
  ambLog('mires posees ' + n)
}
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ViewportEvent$ComputeFov', e => { if (e.usedConfiguredFov()) AMB.fov = Number(e.getFOV()) })
function ambLireMires(v, nom) {
  var im = Java.loadClass('net.minecraft.client.Screenshot').takeScreenshot(Client.getMainRenderTarget()), W = im.getWidth(), H = im.getHeight(), k = H / 2 / Math.tan(AMB.fov * Math.PI / 360), l = [], cam = Client.gameRenderer.getMainCamera().getPosition(), O = [cam.x(), cam.y(), cam.z()] // vraie caméra : le pack peut démarrer en vue à l'épaule
  MIRES.forEach(m => { var p = ambPanneau(v, m), A = p.A, r = [], z = 0
    for (var c = 0; c < 2; c++) {
      // centre de la face tournée vers la caméra, puis carré de la moitié du panneau
      var g = c * p.s + (p.s - 1) / 2, P = [p.b[0] + 0.5 + A.d[0] * g - A.f[0] * 0.5 - O[0], p.b[1] + p.s / 2 - O[1], p.b[2] + 0.5 + A.d[1] * g - A.f[1] * 0.5 - O[2]]
      z = P[0] * A.f[0] + P[2] * A.f[1]; var x = W / 2 + (P[0] * A.d[0] + P[2] * A.d[1]) / z * k, y = H / 2 - P[1] / z * k, t = p.s * k / z / 4, S = [0, 0, 0], n = 0
      for (var i = -3; i <= 3; i++) for (var j = -3; j <= 3; j++) { var X = Math.round(x + i * t / 3), Y = Math.round(y + j * t / 3); if (X < 0 || Y < 0 || X >= W || Y >= H) continue; var q = im.getPixelRGBA(X, Y); S[0] += q & 255; S[1] += q >> 8 & 255; S[2] += q >> 16 & 255; n++ }
      r.push(S.map(a => n ? (a / n).toFixed(1) : '?').join(','))
    }
    l.push(z.toFixed(1) + ':' + r.join('/')) })
  // ciel dans l'axe : bandes de 30 degrés de large à plusieurs hauteurs
  var ci = [2, 5, 9, 14, 21, 30, 39].map(h => { var S = [0, 0, 0], n = 0
    for (var az = -15; az <= 15; az += 1.5) for (var dh = -1; dh <= 1; dh += 1) { var ta = Math.tan(az * Math.PI / 180), X = Math.round(W / 2 + ta * k), Y = Math.round(H / 2 - Math.tan((h + dh) * Math.PI / 180) * Math.sqrt(1 + ta * ta) * k); if (Y < 0) continue; var q = im.getPixelRGBA(X, Y); S[0] += q & 255; S[1] += q >> 8 & 255; S[2] += q >> 16 & 255; n++ }
    return h + ':' + S.map(a => n ? (a / n).toFixed(0) : '?').join(',') })
  im.close(); ambLog('ciel ' + nom + ' ' + ci.join(' ')); ambLog('mire ' + nom + ' pluie=' + Client.level.getRainLevel(1).toFixed(2) + ' heure=' + (Client.level.getDayTime() % 24000) + ' ' + l.join(' '))
}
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
      var mi = AMB.plan.mires
      AMB.v = AMB.plan.vues[mi ? AMB.i % nv : Math.floor(AMB.i / ne)]; AMB.e = AMB.plan.etapes[mi ? Math.floor(AMB.i / nv) : AMB.i % ne]; AMB.neuf = mi ? AMB.i == 0 : AMB.i % ne == 0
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
      if (AMB.plan.mires && AMB.neuf && AMB.t == 60) ambPoserMires()
      var a = AMB.plan.mires && !AMB.neuf ? (AMB.i % AMB.plan.vues.length ? AMB.plan.axe || 12 : AMB.e.attente || AMB.plan.attente) : AMB.plan.attente * (AMB.neuf ? 3 : AMB.change || AMB.e.pluie ? 2 : 1)
      if (AMB.t >= a) { AMB.img = []; AMB.gpu = []; AMB.der = 0; AMB.qi = 0; AMB.mes = AMB.plan.mesure > 0; AMB.etat = 'mesure'; AMB.t = 0 }
      return
    }
    if (AMB.etat == 'mesure' && AMB.t >= AMB.plan.mesure) {
      if (AMB.plan.mires) { ambLireMires(AMB.v, AMB.v.id + '-' + AMB.e.nom + '-' + AMB.e.mode); if (AMB.e.image) Java.loadClass('net.minecraft.client.Screenshot').grab(Client.gameDirectory, 'amb_' + AMB.v.id + '-' + AMB.e.nom + '-' + AMB.e.mode + '.png', Client.getMainRenderTarget(), m => {}); AMB.etat = 'suivant'; return }
      AMB.mes = false; var s = AMB.img.reduce((x, y) => x + y, 0), nom = AMB.v.id + '-' + AMB.e.nom + '-' + AMB.e.mode
      ambLog('mesure ' + nom + ' images/s ' + (AMB.img.length ? (1000 * AMB.img.length / s).toFixed(1) : '?') + ' ; 1 % les plus lentes ' + ambRang(AMB.img, 0.99).toFixed(2) + ' ms ; carte graphique médiane ' + ambRang(AMB.gpu, 0.5).toFixed(3) + ' ms ; ' + AMB.img.length + ' images ; ' + Client.getWindow().getWidth() + 'x' + Client.getWindow().getHeight())
      if (AMB.e.image) Java.loadClass('net.minecraft.client.Screenshot').grab(Client.gameDirectory, 'amb_' + nom + '.png', Client.getMainRenderTarget(), m => {})
      AMB.etat = 'suivant'
    }
  } catch (x) { ambLog('ERREUR ' + x); AMB.etat = 'fini' }
})
