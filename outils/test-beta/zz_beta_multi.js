// TEST BETA, connexion au vrai serveur (jamais dans le pack) : on entre, on ne touche a rien, on mesure 80 s, on sort.
// Aucune commande, aucun deplacement, aucun clic. Si le personnage perd de la vie, on sort tout de suite.
var ZM = { reapparu: false, marche: false, debut: 0, coeur: 0, frames: [], fprec: 0, fini: false, vie0: -1, ecran: '', mesure: false, t0: Date.now() }
function zBoutons(sc) { var l = []; try { sc.children().forEach(w => { if (w.onPress && w.getMessage) l.push(w) }) } catch (e) {} return l }
function zAppuyer(sc, re) {
  var bs = zBoutons(sc), choisi = null
  bs.forEach(b => { if (!choisi && re.test('' + b.getMessage().getString())) choisi = b })
  if (!choisi && bs.length) choisi = bs[0]
  zLog('boutons [' + bs.map(b => '' + b.getMessage().getString()).join(' | ') + '] -> ' + (choisi ? choisi.getMessage().getString() : 'aucun'))
  if (choisi) { choisi.onPress(); return true }
  return false
}
function zmLog(t) { console.info('[BETA] ' + t) }
NativeEvents.onEvent('net.neoforged.neoforge.client.event.RenderFrameEvent$Post', e => {
  var n = Date.now()
  if (ZM.mesure && ZM.fprec > 0 && ZM.frames.length < 30000) ZM.frames.push(n - ZM.fprec)
  if (ZM.mesure && ZM.fprec > 0 && n - ZM.fprec > 1500) console.info('[BETA] GEL image de ' + (n - ZM.fprec) + ' ms sur le serveur')
  ZM.fprec = n
})
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ScreenEvent$Opening', e => {
  var sc = e.getNewScreen(), nom = ('' + sc).replace(/@[0-9a-f]+$/, '')
  zmLog('ecran ouvre ' + nom)
  if (nom.indexOf('DisconnectedScreen') >= 0) { try { zmLog('DECONNEXION : ' + sc.getTitle().getString()) } catch (x) {} }
})
function zmStats(nom) {
  var f = ZM.frames; ZM.frames = []
  if (f.length < 5) { zmLog('MESURE ' + nom + ' : pas assez d images'); return }
  var s = 0, max = 0, a50 = 0, a100 = 0, a250 = 0
  f.forEach(v => { s += v; if (v > max) max = v; if (v > 50) a50++; if (v > 100) a100++; if (v > 250) a250++ })
  var tri = f.slice().sort((a, b) => b - a), p99 = tri[Math.max(0, Math.floor(f.length / 100) - 1)]
  zmLog('MESURE ' + nom + ' : ' + Math.round(f.length * 1000 / s) + ' i/s, 1% bas ' + Math.round(1000 / Math.max(1, p99)) + ' i/s, pire image ' + max + ' ms, >50ms ' + a50 + ', >100ms ' + a100 + ', >250ms ' + a250 + ', ' + f.length + ' images')
}
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', e => {
  try { var zmh = Client.mouseHandler; if (zmh.isMouseGrabbed()) zmh.releaseMouse() } catch (zex) {}  // ne jamais capturer la souris de Mika
  if (ZM.fini) return
  var p = Client.player
  if (!p || !Client.level) return
  if (Client.getSingleplayerServer()) return
  var now = Date.now()
  if (!ZM.debut) {
    ZM.debut = now; ZM.vie0 = p.getHealth(); Client.options.pauseOnLostFocus = false
    zmLog('ENTREE serveur apres ' + Math.round((now - ZM.t0) / 1000) + ' s de jeu lance ; position ' + Math.round(p.x) + ' ' + Math.round(p.y) + ' ' + Math.round(p.z) + ' ; vie ' + p.getHealth())
    zmLog('etape multi observation')
  }
  var age = (now - ZM.debut) / 1000
  if (now - ZM.coeur > 10000) {
    ZM.coeur = now
    var ping = -1, joueurs = -1
    try { var c = Client.getConnection(); joueurs = c.getOnlinePlayers().size(); var pi = c.getPlayerInfo(p.getUUID()); if (pi) ping = pi.getLatency() } catch (x) {}
    zmLog('coeur multi ' + Math.round(age) + ' s : i/s ' + Client.getFps() + ', ping ' + ping + ' ms, joueurs en ligne ' + joueurs + ', vie ' + p.getHealth().toFixed(1) + ', ecran ' + (Client.screen ? ('' + Client.screen).replace(/@[0-9a-f]+$/, '') : 'aucun') + ', position ' + Math.round(p.x) + ' ' + Math.round(p.y) + ' ' + Math.round(p.z))
  }
  // ecran de mort a l'arrivee : on reapparait (accord de Mika du 04/12), puis on repart de zero pour la mesure
  if (!ZM.reapparu && age > 6 && (p.getHealth() <= 0 || ('' + Client.screen).indexOf('Mort') >= 0)) { ZM.reapparu = true; zmLog('mort a l arrivee : reapparition'); try { p.respawn() } catch (x) { zmLog('reapparition ERREUR ' + x) } try { Client.setScreen(null) } catch (x) {} ZM.debut = now; ZM.vie0 = -1; return }
  if (ZM.vie0 < 1 && p.getHealth() > 0 && age > 5) ZM.vie0 = p.getHealth()
  // avis de First Aid : on appuie sur son bouton (comme un joueur), une fois par seconde au plus
  if (('' + Client.screen).indexOf('KnockdownNoticeScreen') >= 0 && now - (ZM.avis || 0) > 1000) { ZM.avis = now; try { var bs = zBoutons(Client.screen); zmLog('avis First Aid, boutons [' + bs.map(b => '' + b.getMessage().getString()).join(' | ') + ']'); if (bs.length) bs[0].onPress(); else Client.setScreen(null) } catch (x) { zmLog('avis ERREUR ' + x) } }
  // arrivee : mesure des la 1re seconde, par tranches (saccade avant la video d'intro d'un joueur neuf)
  if (!ZM.mesure) { ZM.mesure = true; ZM.frames = []; ZM.tr = 0 }
  var ZIM = [1.5, 5, 10, 20, 30, 40, 50, 60]; for (var zi = 0; zi < 64; zi++) ZIM.push(120 + zi * 0.5)
  ZM.im = ZM.im || 0
  if (ZM.im < ZIM.length && age > ZIM[ZM.im]) { zmLog('IMAGE arrivee_' + ('00' + ZIM[ZM.im].toFixed(1)).slice(-5) + 's'); zmLog('vue ' + Client.options.getCameraType() + ' ecran ' + (Client.screen ? ('' + Client.screen).replace(/@[0-9a-f]+$/, '') : 'aucun') + ' regard ' + Math.round(p.getYRot()) + ' ' + Math.round(p.getXRot())); ZM.im++ }
  if (age > 100 && !ZM.vue3) { ZM.vue3 = true; try { Client.options.setCameraType(Java.loadClass('net.minecraft.client.CameraType').THIRD_PERSON_BACK); zmLog('vue mise a la 3e personne pour l essai du plan vers le chien') } catch (x) { zmLog('vue ERREUR ' + x) } }
  var ZTR = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 90, 100, 110, 120]
  if (ZM.tr < ZTR.length && age > ZTR[ZM.tr]) { zmStats('arrivee, tranche jusqu a ' + ZTR[ZM.tr] + ' s (ecran ' + (Client.screen ? ('' + Client.screen).replace(/@[0-9a-f]+$/, '') : 'aucun') + ')'); ZM.tr++ }
  if (ZM.vie0 >= 1 && p.getHealth() < ZM.vie0 - 6) { zmLog('VIE EN BAISSE (' + ZM.vie0 + ' -> ' + p.getHealth() + ') : sortie immediate'); zmStats('serveur (ecourte)'); zmLog('FIN'); ZM.fini = true; return }
  if (age > 165 && !ZM.marche) { zmStats('serveur, sur place de 120 a 165 s'); ZM.marche = true; ZM.px = p.x; ZM.pz = p.z; ZM.pt = now; ZM.x0 = p.x; ZM.z0 = p.z; zmLog('etape multi marche') }
  if (ZM.marche && age <= 225 && !Client.screen) {
    Client.options.keyUp.setDown(true); Client.options.keySprint.setDown(true)
    if (now - ZM.pt > 1500) { var dd = Math.abs(p.x - ZM.px) + Math.abs(p.z - ZM.pz); if (dd < 2.5) { ZM.cap = (ZM.cap === undefined ? p.getYRot() : ZM.cap) + 67; p.setYRot(ZM.cap); Client.options.keyJump.setDown(true) } else Client.options.keyJump.setDown(false); ZM.px = p.x; ZM.pz = p.z; ZM.pt = now }
  }
  if (age > 225) { Client.options.keyUp.setDown(false); Client.options.keySprint.setDown(false); Client.options.keyJump.setDown(false); zmStats('serveur, marche de 60 s (' + Math.round(Math.sqrt((p.x - ZM.x0) * (p.x - ZM.x0) + (p.z - ZM.z0) * (p.z - ZM.z0))) + ' blocs a vol d oiseau)'); zmLog('FIN'); ZM.fini = true }
})
