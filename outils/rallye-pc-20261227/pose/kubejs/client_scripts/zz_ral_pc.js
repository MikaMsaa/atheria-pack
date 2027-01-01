// ESSAI SEULEMENT (instance de test) : une course de rallye entière à 12 voitures, le joueur dans la voiture 1 (pilote automatique
// du banc), 11 faux joueurs autour. Images régulières et images par seconde : écran de course du HUD 1.1.42, décor à pleine
// vitesse, compte à rebours après la première arrivée. INERTE sans kubejs/vpc/rallye.json. Méthode du fil véhicules (zz_aero_pc.js).
var RPCC = { etat: 'debut', t: 0, tick: 0, img: [], lentes: [], der: 0, mes: false, n: 0, ph: '', depuis: 0, son: false,
  FU: Java.loadClass('org.apache.commons.io.FileUtils'), GLFW: Java.loadClass('org.lwjgl.glfw.GLFW') }
function rpcLog(t) { console.info('[VPC] ' + t) }
function rpcLire(n) { try { var f = RPCC.FU['getFile(java.lang.String[])'](['kubejs', 'vpc', n]); return f.exists() ? String(RPCC.FU['readFileToString(java.io.File,java.lang.String)'](f, 'UTF-8')) : null } catch (x) { return null } }
function rpcCmd(c) {
  var s = Client.getSingleplayerServer()
  if (s) s.execute(() => { s.getCommands().performPrefixedCommand(s.createCommandSourceStack().withSuppressedOutput(), c) })
  else Client.player.connection.sendCommand(c)
}
function rpcRang(l, p) { var a = l.slice().sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : 0 }
function rpcImage(nom) {
  var s = RPCC.img.reduce((x, y) => x + y, 0), k = ('0' + (++RPCC.n)).slice(-2)
  rpcLog('image ' + k + ' ' + nom + ' ; images/s ' + (RPCC.img.length ? (1000 * RPCC.img.length / s).toFixed(1) : '?') + ' ; 1 % les plus lentes ' + rpcRang(RPCC.img, 0.99).toFixed(1) + ' ms ; la plus lente ' + rpcRang(RPCC.img, 1).toFixed(0) + ' ms ; ' + RPCC.img.length + ' images')
  if (RPCC.lentes.length) rpcLog('lentes ' + RPCC.lentes.join(' ')); RPCC.lentes = []
  RPCC.img = []
  if (rpcLire('sans-images.txt')) return // la capture fait elle-même la plus longue image de la fenêtre
  Java.loadClass('net.minecraft.client.Screenshot').grab(Client.gameDirectory, 'vpc_rallye_' + k + '_' + nom + '.png', Client.getMainRenderTarget(), m => {})
}
NativeEvents.onEvent('net.neoforged.neoforge.client.event.RenderFrameEvent$Post', e => {
  if (!RPCC.mes) return
  var n = RPCC.GLFW.glfwGetTime(); if (RPCC.der) { var d = (n - RPCC.der) * 1000; RPCC.img.push(d); if (d > 30) RPCC.lentes.push(Date.now() + ':' + d.toFixed(0)) }; RPCC.der = n
})
// aucun son pendant la passe : après le réglage imposé par le pack, dans le même instant
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', e => {
  if (RPCC.son && Client.player && RPCC.tick % 20) return
  try { if (rpcLire('rallye.json')) { Client.options.getSoundSourceOptionInstance(Java.loadClass('net.minecraft.sounds.SoundSource').MASTER).set(0); RPCC.son = true } } catch (x) { rpcLog('son ' + x) }
})
ClientEvents.tick(event => {
  try {
    if (!Client.player || !Client.level || RPCC.etat == 'fini') return
    if (RPCC.son) try { if (Client.mouseHandler.isMouseGrabbed()) Client.mouseHandler.releaseMouse() } catch (e) {}
    RPCC.tick++; RPCC.t++
    var moi = Client.player.getGameProfile().getName(), t = RPCC.t
    if (RPCC.etat == 'debut') {
      if (RPCC.tick % 100 != 1) return
      if (!rpcLire('rallye.json')) { RPCC.tick = 1; return }
      if (RPCC.tick < 200) return
      ;['difficulty peaceful', 'weather clear 1000000'].forEach(c => rpcCmd(c))
      try { Java.loadClass('dynamic_fps.impl.config.DynamicFPSConfig').INSTANCE.setEnabled(false) } catch (e) { rpcLog('dynamic fps ' + e) }
      Client.options.pauseOnLostFocus = false; Client.options.framerateLimit().set(260); Client.options.enableVsync().set(false)
      try { Java.loadClass('fr.atheria.accueil.client.Chargement').arrivee(false) } catch (e) { rpcLog('voile ' + e) }
      RPCC.etat = 'voile'; RPCC.t = 0; rpcLog('pret, ' + Client.getWindow().getWidth() + 'x' + Client.getWindow().getHeight()); return
    }
    if (RPCC.etat == 'voile') { if (t > 120) { Client.options.hideGui = false; RPCC.etat = 'pose'; RPCC.t = 0 } return }
    if (RPCC.etat == 'pose') {
      if (t % 100 == 60 && Client.screen != null) Client.setScreen(null)
      if (t == 5) { rpcCmd('live stop'); rpcCmd('kill @e[tag=atheria_live]') }   // restes d'une passe coupée en pleine course (27/12 17:13)
      if (t >= 20 && t < 20 + 15 * 11 && (t - 20) % 15 == 0) rpcCmd('faux creer R' + ((t - 20) / 15 + 1))
      if (t == 220) { rpcCmd('zzp on'); rpcCmd('live rallye start 0') }
      if (t == 300) rpcCmd("zzjs server.players.forEach(function(p){try{atheriaArriveeLiberer(p,'banc')}catch(e){};ralCmdVenir(p)})")
      if (t == 330) rpcCmd('rallye essai asseoir ' + moi + ' 1')
      if (t >= 340 && t < 340 + 6 * 11 && (t - 340) % 6 == 0) rpcCmd('rallye essai asseoir R' + ((t - 340) / 6 + 1) + ' ' + ((t - 340) / 6 + 2))
      if (t >= 400 && t % 40 == 0 && !Client.player.isPassenger()) rpcCmd('rallye essai asseoir ' + moi + ' 1')   // grand tour : le paddock est loin, la voiture n'est pas encore chargée chez le joueur à t = 330
      if (t == 440) { RPCC.mes = true; RPCC.der = 0; RPCC.img = [] }
      if (t == 500 || (t > 500 && t <= 900 && t % 20 == 0)) { if (!Client.player.isPassenger() && t < 900) return; rpcImage('paddock'); rpcLog('assis=' + Client.player.isPassenger()); rpcCmd('rallye depart'); RPCC.etat = 'suit'; RPCC.t = 0; RPCC.depuis = 0 }
      return
    }
    if (RPCC.etat == 'suit') {
      if (t % 100 == 60 && Client.screen != null) Client.setScreen(null)
      // 1 lecture par seconde : la lecture à chaque tour pesait sur le fil principal
      var ph = t % 20 == 0 || RPCC.ph === undefined ? (rpcLire('etat.txt') || '') : RPCC.ph   // écrit par le script serveur (même dossier kubejs/vpc, relié par un lien quand le serveur est à part)
      if (ph != RPCC.ph) { RPCC.ph = ph; RPCC.depuis = 0; rpcLog('vu ' + ph) }
      RPCC.depuis++
      if (ph == 'fini') { RPCC.etat = 'range'; RPCC.t = 0; return }
      if (t > 20 * 60 * 26) { rpcLog('ERREUR pas finie en 26 min'); rpcCmd('live stop'); RPCC.etat = 'range'; RPCC.t = 0; return }
      // une image 2 s après chaque changement, puis toutes les 10 s (3 s pendant le compte à rebours de fin et sur la grille)
      var pas = ph == 'course+fin' || ph == 'grille' ? 60 : 200
      // grand tour : une image par seconde aux 3 endroits où les voitures se bloquent (km 3, hameau, km 17)
      var px = Client.player.getX(), pz = Client.player.getZ(); if (ph == 'course' && [[-158, -5165], [2019, 290], [-6, 4121]].some(function (c) { return Math.abs(px - c[0]) < 70 && Math.abs(pz - c[1]) < 70 })) pas = 20
      if (ph && (RPCC.depuis == 40 || RPCC.depuis % pas == 0)) rpcImage(ph.replace('+', '-'))
      return
    }
    if (RPCC.etat == 'range') {
      RPCC.mes = false
      if (t >= 40 && t < 40 + 5 * 11 && (t - 40) % 5 == 0) rpcCmd('faux retirer R' + ((t - 40) / 5 + 1))
      if (t == 160) { if (!Client.getSingleplayerServer()) rpcCmd('stop'); RPCC.etat = 'fini'; rpcLog('FINI') }   // serveur à part : il enregistre et s'arrête
    }
  } catch (x) { rpcLog('ERREUR ' + x); RPCC.etat = 'fini' }
})
