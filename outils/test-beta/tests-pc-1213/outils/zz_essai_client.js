// ESSAIS DU 13/12 (copie locale du serveur seulement, jamais dans le pack) : robot commande en direct.
// Lit kubejs/config/zz_ordres.json {"n": <numero>, "a": [[action, arg...], ...]} toutes les 10 ticks ; execute les actions a la suite.
// Journal : [BETA] ... (lu par le pilote : FILM, FILMFIN, IMAGE, FIN, coeur).
var ZE = { n: -1, file: [], att: 0, coeur: 0, combat: null, frames: [], fp: 0, tic: 0, connecte: false, titre: 0, reco: 0, tenir: {}, tirs: 0, ecran: '', fini: false, regard: null, lot: 0 }
function zeLog(t) { console.info('[BETA] ' + t) }
function zeCmd(c) { Client.player.connection.sendCommand(('' + c).replace(/^\//, '')) }
function zePos() { var p = Client.player; return p ? p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ' ' + p.z.toFixed(1) : '?' }
function zeTouche(k, on) { if (('' + k).indexOf('key.') == 0) { var l = Client.options.keyMappings; for (var i = 0; i < l.length; i++) if (('' + l[i].getName()) == k) { l[i].setDown(on); return } zeLog('touche inconnue ' + k) } else try { Client.options[k].setDown(on) } catch (e) { zeLog('ERREUR touche ' + k + ' ' + e) } }
function zeEcran() { return Client.screen == null ? '-' : ('' + Client.screen).replace(/@[0-9a-f]+$/, '') }
function zeConnecter() {
  if (!BETA_SERVEUR) return
  try {
    var CS = Java.loadClass('net.minecraft.client.gui.screens.ConnectScreen'), SA = Java.loadClass('net.minecraft.client.multiplayer.resolver.ServerAddress'), SD = Java.loadClass('net.minecraft.client.multiplayer.ServerData'), ST = Java.loadClass('net.minecraft.client.multiplayer.ServerData$Type')
    CS.startConnecting(Client.screen, Client, SA.parseString(BETA_SERVEUR), new SD('Essai local', BETA_SERVEUR, ST.OTHER), false, null); zeLog('connexion a ' + BETA_SERVEUR)
  } catch (x) { zeLog('ERREUR connexion ' + x) }
}
NativeEvents.onEvent('net.neoforged.neoforge.client.event.RenderFrameEvent$Post', e => { var n = Date.now(); if (ZE.fp > 0 && ZE.frames.length < 60000) ZE.frames.push(n - ZE.fp); ZE.fp = n })
function zeStats(nom) {
  var f = ZE.frames; ZE.frames = []; if (f.length < 5) return
  var s = 0, max = 0, a50 = 0, a100 = 0, a250 = 0; f.forEach(v => { s += v; if (v > max) max = v; if (v > 50) a50++; if (v > 100) a100++; if (v > 250) a250++ })
  var tri = f.slice().sort((a, b) => b - a), p99 = tri[Math.max(0, Math.floor(f.length / 100) - 1)]
  zeLog('MESURE ' + nom + ' : ' + Math.round(f.length * 1000 / s) + ' i/s, 1% bas ' + Math.round(1000 / Math.max(1, p99)) + ', pire ' + max + ' ms, >50 ' + a50 + ', >100 ' + a100 + ', >250 ' + a250 + ', ' + f.length + ' images')
}
function zeMonstres(r) {
  var l = [], p = Client.player
  Client.level.entitiesForRendering().forEach(e => { try { var t = '' + e.getType().toString(); if (e == p || !e.isAlive() || !e.isLiving() || t.indexOf('player') >= 0) return; if (t.indexOf('spore') >= 0 || /zombie|husk|drowned/.test(t)) { var d = p.distanceTo(e); if (d < r) l.push([d, e, t]) } } catch (x) { } })
  return l.sort((a, b) => a[0] - b[0])
}
function zeViserVers(x, y, z, part) {
  var p = Client.player, dx = x - p.x, dz = z - p.z, dy = y - p.getEyeY()
  var ly = -Math.atan2(dx, dz) * 180 / Math.PI, lp = -Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)) * 180 / Math.PI
  var ey = ((ly - p.getYRot()) % 360 + 540) % 360 - 180, ep = lp - p.getXRot()
  p.setYRot(p.getYRot() + ey * part); p.setXRot(p.getXRot() + ep * part)
  return Math.abs(ey) + Math.abs(ep)
}
function zeCombat() {
  if (!Client.player.isAlive() || Client.screen != null) return
  ZE.tic++
  var p = Client.player, c = null
  if (ZE.tic % 5 == 0 || !ZE.cible || !ZE.cible.isAlive()) { var l = zeMonstres(ZE.combat.r); ZE.cible = null; for (var i = 0; i < l.length && i < 12 && !ZE.cible; i++) if (p.hasLineOfSight(l[i][1])) ZE.cible = l[i][1] }
  c = ZE.cible
  if (!c) { if (ZE.combat.base) zeViserVers(ZE.combat.base[0], ZE.combat.base[1], ZE.combat.base[2], 0.08); return }
  var err = zeViserVers(c.x, c.y + c.getBbHeight() * 0.72, c.z, 0.35)
  if (err < 5 && ZE.tic % 4 == 0) {
    try {
      var op = Java.loadClass('com.tacz.guns.api.client.gameplay.IClientPlayerGunOperator').fromLocalPlayer(p), r = '' + op.shoot(); ZE.tirs++
      if (r == 'NO_AMMO' || r == 'NEED_RELOAD') op.reload()
      if (r != ZE.dernTir) { ZE.dernTir = r; zeLog('tir -> ' + r) }
    } catch (x) { if (!ZE.tirErr) { ZE.tirErr = true; zeLog('ERREUR tir ' + x) } }
  }
}
function zeFaire(a) {
  var v = '' + a[0]
  if (v == 'cmd') zeCmd(a[1])
  else if (v == 'attendre') ZE.att = +a[1]
  else if (v == 'film') zeLog('FILM ' + a[1] + ' ' + a[2])
  else if (v == 'filmfin') zeLog('FILMFIN')
  else if (v == 'image') zeLog('IMAGE ' + a[1])
  else if (v == 'log') zeLog('' + a[1])
  else if (v == 'mesure') zeStats(a[1])
  else if (v == 'razmesure') ZE.frames = []
  else if (v == 'touche') { ZE.tenir[a[1]] = !!a[2]; zeTouche(a[1], !!a[2]) }
  else if (v == 'clic') { var KM = Java.loadClass('net.minecraft.client.KeyMapping'), l = Client.options.keyMappings, ok = false; for (var i = 0; i < l.length; i++) if (('' + l[i].getName()) == a[1]) { KM.click(l[i].getKey()); ok = true } zeLog('appui ' + a[1] + ' ' + ok) }
  else if (v == 'lacher') { Object.keys(ZE.tenir).forEach(k => zeTouche(k, false)); ZE.tenir = {} }
  else if (v == 'vue') { Client.player.setYRot(+a[1]); Client.player.setXRot(+a[2]) }
  else if (v == 'regarder') { ZE.regard = a[1] == null ? null : [+a[1], +a[2], +a[3], a[4] == null ? 0.15 : +a[4]] }
  else if (v == 'cam') { var C = Java.loadClass('net.minecraft.client.CameraType'); Client.options.setCameraType(+a[1] == 3 ? C.THIRD_PERSON_FRONT : +a[1] == 2 ? C.THIRD_PERSON_BACK : C.FIRST_PERSON) }
  else if (v == 'hud') Client.options.hideGui = !a[1]
  else if (v == 'barre') Client.player.getInventory().selected = +a[1]
  else if (v == 'combat') { ZE.combat = a[1] ? { r: +a[1], base: a[2] == null ? null : [+a[2], +a[3], +a[4]] } : null; zeLog('combat ' + (ZE.combat ? 'oui' : 'non, tirs ' + ZE.tirs)) }
  else if (v == 'utiliser') { var ZH2 = Java.loadClass('net.minecraft.world.InteractionHand'); zeLog('utiliser ' + Client.gameMode.useItem(Client.player, ZH2.MAIN_HAND)) }
  else if (v == 'cliquer') { var H = Java.loadClass('net.minecraft.world.InteractionHand').MAIN_HAND, h = Client.hitResult, ty = h ? '' + h.getType() : 'rien'; var r = ty == 'ENTITY' ? Client.gameMode.interactAt(Client.player, h.getEntity(), h, H) + ' / ' + Client.gameMode.interact(Client.player, h.getEntity(), H) + ' ' + h.getEntity().getName().getString() : ty == 'BLOCK' ? Client.gameMode.useItemOn(Client.player, H, h) + ' ' + h.getBlockPos() + ' ' + Client.level.getBlockState(h.getBlockPos()).getBlock() : '-'; zeLog('clic droit sur ' + ty + ' : ' + r) }
  else if (v == 'frapper') { var h2 = Client.hitResult; if (h2 && ('' + h2.getType()) == 'ENTITY') { zeLog('frappe ' + h2.getEntity().getName().getString()); Client.gameMode.attack(Client.player, h2.getEntity()) } else zeLog('frappe dans le vide ' + (h2 ? h2.getType() : '')); Client.player.swing(Java.loadClass('net.minecraft.world.InteractionHand').MAIN_HAND) }
  else if (v == 'fermer') { if (Client.screen) { try { Client.screen.onClose() } catch (e) { } Client.setScreen(null) } }
  else if (v == 'clicecran') { var w = Client.getWindow().getGuiScaledWidth(), g = Client.getWindow().getGuiScaledHeight(); if (Client.screen) { Client.screen.mouseClicked(w * a[1], g * a[2], a[3] == null ? 0 : +a[3]); try { Client.screen.mouseReleased(w * a[1], g * a[2], 0) } catch (e) { } } }
  else if (v == 'toucheecran') { if (Client.screen) zeLog('touche ecran ' + Client.screen.keyPressed(+a[1], 0, 0)) }
  else if (v == 'respawn') { try { Client.player.respawn() } catch (e) { } Client.setScreen(null) }
  else if (v == 'shader') { var I = Java.loadClass('net.irisshaders.iris.Iris'), K = I.getIrisConfig(); K.setShadersEnabled(!!a[1]); try { K.save() } catch (e) { } I.reload(); zeLog('shader ' + a[1]) }
  else if (v == 'deconnecter') { zeLog('deconnexion volontaire'); ZE.reco = Date.now() + (+a[1] || 5) * 1000; Client.level.disconnect(); Client.disconnect(new (Java.loadClass('net.minecraft.client.gui.screens.TitleScreen'))()) }
  else if (v == 'etat') { var p = Client.player; zeLog('ETAT ' + zePos() + ' vue ' + p.getYRot().toFixed(0) + ' ' + p.getXRot().toFixed(0) + ' vie ' + p.getHealth().toFixed(1) + ' main ' + p.getMainHandItem() + ' ecran ' + zeEcran() + ' i/s ' + Client.getFps() + ' monture ' + (p.getVehicle() ? p.getVehicle().getType() : '-') + ' vise ' + (Client.hitResult ? Client.hitResult.getType() + (Client.hitResult.getEntity ? ' ' + Client.hitResult.getEntity().getName().getString() : '') : '-') + ' infectes ' + zeMonstres(60).length) }
  else if (v == 'entites') { var m = {}; Client.level.entitiesForRendering().forEach(e => { var t = ('' + e.getType().toString()).replace('entity.', '') + (e.getCustomName() ? '«' + e.getCustomName().getString() + '»' : ''); if (Client.player.distanceTo(e) < (+a[1] || 30)) m[t] = (m[t] || 0) + 1 }); zeLog('ENTITES ' + JSON.stringify(m)) }
  else if (v == 'js') { try { zeLog('js -> ' + eval('' + a[1])) } catch (x) { zeLog('ERREUR js ' + x) } }
  else if (v == 'fin') { zeLog('FIN'); ZE.fini = true }
  else zeLog('action inconnue ' + v)
}
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', e => {
  try { if (Client.isWindowActive()) Client.setWindowActive(false); if (Client.mouseHandler.isMouseGrabbed()) Client.mouseHandler.releaseMouse() } catch (x) { }
  if (ZE.fini) return
  ZE.lot++
  var ec = zeEcran()
  if (ec != ZE.ecran) { zeLog('ecran ' + ZE.ecran + ' -> ' + ec + ' (' + zePos() + ')'); ZE.ecran = ec }
  if (Date.now() - ZE.coeur > 10000) { ZE.coeur = Date.now(); if (ZE.connecte || Client.level) zeLog('coeur ' + zePos() + ' ecran ' + ec + ' i/s ' + Client.getFps() + ' ordre ' + ZE.n + ' reste ' + ZE.file.length) }
  if (!Client.level) {
    if (ec.indexOf('TitleScreen') >= 0) { ZE.titre++; if (ZE.reco ? Date.now() > ZE.reco : ZE.titre == 100 && !ZE.connecte) { ZE.connecte = true; ZE.reco = 0; zeConnecter() } }
    return
  }
  if (!Client.player) return
  Client.options.pauseOnLostFocus = false
  if (/PauseScreen/.test(ec)) Client.setScreen(null)
  Object.keys(ZE.tenir).forEach(k => { if (ZE.tenir[k]) zeTouche(k, true) })
  if (ZE.regard) zeViserVers(ZE.regard[0], ZE.regard[1], ZE.regard[2], ZE.regard[3])
  if (ZE.combat) try { zeCombat() } catch (x) { zeLog('ERREUR combat ' + x); ZE.combat = null }
  if (ZE.lot % 10 == 0) {
    try {
      var o = JsonIO.read('kubejs/config/zz_ordres.json')
      if (o && +o.get('n') > ZE.n) {
        ZE.n = +o.get('n'); var l = o.get('a'); if (o.get('vider')) { ZE.file = []; ZE.att = 0 }
        for (var i = 0; i < l.size(); i++) { var b = [], q = l.get(i); for (var j = 0; j < q.size(); j++) b.push(q.get(j)); ZE.file.push(b) }
        zeLog('ordre ' + ZE.n + ' recu, ' + l.size() + ' actions')
      }
    } catch (x) { if (ZE.lot % 200 == 0) zeLog('ERREUR ordres ' + x) }
  }
  if (ZE.att > 0) { ZE.att--; return }
  for (var k = 0; k < 20 && ZE.file.length && ZE.att <= 0; k++) { var a = ZE.file.shift(); try { zeFaire(a) } catch (x) { zeLog('ERREUR action ' + a[0] + ' : ' + x) } if (!Client.player || !Client.level) return; if (a[0] == 'cmd') { ZE.att = 2 } }
})
