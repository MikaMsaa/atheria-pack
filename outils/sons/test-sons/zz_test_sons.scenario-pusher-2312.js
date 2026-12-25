// Test Pusher 23/12 (siege en morceaux) -- derive du test final du son (22/12, copie Atheria-Test-Sons uniquement) : menu -> monde superplat « test-sons » -> fond ->
// chm -> horde -> stop -> siege (+ sons lointains a 60 blocs) -> menu -> retour dans le monde -> sortie.
// Chaque seconde : SoundManager.getDebugString() et la liste des musiques actives. Tout est journalise en [TEST SONS].
var TS = { etat: 'menu', t: 0, t0: 0, i: 0, fini: false, libelle: 'ETAPE 1 menu' }
function tsLog(m) { console.info('[TEST SONS] ' + m) }
var TS_DEBUT = Date.now()

// ---------- suivi des musiques et des sons ----------
var TSM = { liste: [], max: 0, maxIds: '', duo: 0, chev: 0, pos: null, porte: null }
NativeEvents.onEvent('net.neoforged.neoforge.client.event.sound.PlaySoundEvent', event => {
  try {
    var x = event.getSound()
    if (x == null) { try { var o = event.getOriginalSound(); tsLog('SON REFUSE ' + (o ? o.getLocation() + ' ' + String(o.getSource()).toLowerCase() : event.getName())) } catch (e) { tsLog('SON REFUSE ? ' + e) } return }
    var id = String(x.getLocation()), src = String(x.getSource()).toLowerCase()
    var vol = '?'; try { vol = Number(x.getVolume()).toFixed(2) } catch (e) {}
    var d = ''
    if (Client.player && src != 'music' && !x.isRelative()) {
      var dx = x.getX() - Client.player.x, dy = x.getY() - Client.player.y, dz = x.getZ() - Client.player.z
      d = ' dist ' + Math.sqrt(dx * dx + dy * dy + dz * dz).toFixed(1) + ' att ' + x.getAttenuation()
    }
    if (src == 'music') {
      TSM.liste.push({ s: x, id: id, t0: Date.now() })
      tsLog('MUSIQUE DEMARRE ' + id + ' vol ' + vol + ' | ecran ' + (Client.screen ? ('' + Client.screen).replace(/@.*/, '') : 'aucun'))
    } else if (id.indexOf('atheria:') == 0 || /explo|door|porte|siege|hit|break|crash|bang|zombie|wood|coup/i.test(id))
      tsLog('SON ' + id + ' ' + src + ' vol ' + vol + d)
  } catch (e) { tsLog('erreur son : ' + e) }
})
var TS_SEC = 0
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', event => {
  if (TS.fini) return
  if (++TS_SEC < 20) return
  TS_SEC = 0
  try {
    var sm = Client.getSoundManager()
    TSM.liste = TSM.liste.filter(m => Date.now() - m.t0 < 3000 || sm.isActive(m.s))
    var act = TSM.liste.filter(m => sm.isActive(m.s))
    var ids = act.map(m => { var t = m.id; if (m.id.indexOf('chargement') >= 0) { try { t += ' [vol ' + Number(m.s.getVolume()).toFixed(2) + ' arretee ' + m.s.isStopped() + ' protegee ' + Java.loadClass('fr.atheria.accueil.client.SonChargement').protegee() + ']' } catch (e) { t += ' [?' + e + ']' } } return t }).join(', ')
    if (act.length > TSM.max) { TSM.max = act.length; TSM.maxIds = ids }
    if (act.length >= 2) { TSM.duo++; if (TSM.duo == 3) { TSM.chev++; tsLog('CHEVAUCHEMENT ' + act.length + ' musiques depuis plus de 2 s : ' + ids) } }
    else TSM.duo = 0
    // 23/12 : etape en cours affichee en barre d'action pour le film
    if (Client.player) try { Client.player.displayClientMessage(Java.loadClass('net.minecraft.network.chat.Component').literal('TEST SON | ' + TS.libelle + ' | musiques ' + act.length), true) } catch (e) {}
    tsLog('DEBUG ' + String(sm.getDebugString()) + ' | musiques actives ' + act.length + (ids ? ' : ' + ids : '') + ' | etat ' + TS.etat)
  } catch (e) { tsLog('erreur debug : ' + e) }
})

// ---------- monde ----------
function tsCreerMonde() {
  var LevelSettings = Java.loadClass('net.minecraft.world.level.LevelSettings')
  var GameType = Java.loadClass('net.minecraft.world.level.GameType')
  var Difficulty = Java.loadClass('net.minecraft.world.Difficulty')
  var GameRules = Java.loadClass('net.minecraft.world.level.GameRules')
  var WDC = Java.loadClass('net.minecraft.world.level.WorldDataConfiguration')
  var WorldOptions = Java.loadClass('net.minecraft.world.level.levelgen.WorldOptions')
  var WorldPresets = Java.loadClass('net.minecraft.world.level.levelgen.presets.WorldPresets')
  var Registries = Java.loadClass('net.minecraft.core.registries.Registries')
  var reglages = new LevelSettings('test-sons', GameType.CREATIVE, false, Difficulty.NORMAL, true, new GameRules(), WDC.DEFAULT)
  var options = new WorldOptions(20261201, false, false)
  Client.createWorldOpenFlows().createFreshLevel('test-sons', reglages, options, acces => {
    var dims = acces.lookupOrThrow(Registries.WORLD_PRESET).getOrThrow(WorldPresets.FLAT).value().createWorldDimensions()
    var FLGS = Java.loadClass('net.minecraft.world.level.levelgen.flat.FlatLevelGeneratorSettings')
    var Couche = Java.loadClass('net.minecraft.world.level.levelgen.flat.FlatLayerInfo')
    var Source = Java.loadClass('net.minecraft.world.level.levelgen.FlatLevelSource')
    var Blocs = Java.loadClass('net.minecraft.world.level.block.Blocks')
    var f = FLGS.getDefault(acces.lookupOrThrow(Registries.BIOME), acces.lookupOrThrow(Registries.STRUCTURE_SET), acces.lookupOrThrow(Registries.PLACED_FEATURE))
    f.getLayersInfo().clear()
    f.getLayersInfo().add(new Couche(1, Blocs.BEDROCK)); f.getLayersInfo().add(new Couche(128, Blocs.STONE)); f.getLayersInfo().add(new Couche(1, Blocs.GRASS_BLOCK))
    f.updateLayers()
    return dims.replaceOverworldGenerator(acces, new Source(f))
  }, Client.screen)
}
function cmd(c) { tsLog('COMMANDE epoch ' + Date.now() + ' /' + c + (Client.player ? ' | pos ' + Client.player.x.toFixed(0) + ' ' + Client.player.y.toFixed(0) + ' ' + Client.player.z.toFixed(0) : '')); Client.player.connection.sendCommand(c) }
function fondActif() { try { return typeof ATHERIA_SONS !== 'undefined' && ATHERIA_SONS.fond != null && Client.getSoundManager().isActive(ATHERIA_SONS.fond) } catch (e) { return false } }

// etapes en jeu : c = commande, w = attente (s), f = fonction, jusqu = condition d'attente anticipee
var TS_ETAPES = [
  { c: 'gamerule doDaylightCycle false', w: 1, n: 'PREP' },
  { c: 'gamerule doWeatherCycle false', w: 1, n: 'PREP' },
  { c: 'gamerule doMobSpawning false', w: 1, n: 'PREP' },
  { c: 'weather clear', w: 1, n: 'PREP' },
  { c: 'time set 3000', w: 1, n: 'PREP' },
  { c: 'tag @s add q_ch1_checkpoint', w: 1, n: 'PREP' },
  { c: 'tp @s 2470 67 -3010', w: 20, n: 'PREP Longoni' },
  { c: 'atheria_musique siege_debut', w: 130, n: 'P1 siege_debut' },
  { c: 'atheria_musique siege_repit', w: 120, n: 'P2 siege_repit' },
  { c: 'atheria_musique siege_vagues', w: 20, n: 'P3 siege_vagues' },
  { c: 'summon spore:inf_human ~5 ~ ~5 {NoAI:1b,Silent:1b,PersistenceRequired:1b}', w: 30, n: 'P3b monstre Spore pres du joueur (musique Spore attendue refusee)' },
  { f: () => { try { var n = 0; Client.level.entitiesForRendering().forEach(e => { if (String(e.getType()).indexOf('spore') >= 0) n++ }); tsLog('entites Spore visibles : ' + n) } catch (e) { tsLog('compte Spore : ' + e) }; cmd('kill @e[type=spore:inf_human]') }, w: 25, n: 'P3c monstre retire' },
  { c: 'atheria_musique siege_victoire', w: 25, n: 'P4 siege_victoire' },
  { c: 'atheria_musique siege_vagues', w: 40, n: 'P5 siege_vagues' },
  { c: 'atheria_musique siege_defaite', w: 40, n: 'P6 siege_defaite' }
]

NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', event => {
  if (TS.fini) return
  if (Date.now() - TS_DEBUT > 19 * 60 * 1000) { tsLog('delai de 19 min depasse, sortie'); fin(); return }
  var ecran = '' + Client.screen
  if (TS.etat == 'menu' || TS.etat == 'menu2') {
    if (!/\.(TitleScreen|MenuAtheria)@/.test(ecran)) return
    TS.t++
    if (TS.t == 1) tsLog((TS.etat == 'menu' ? 'ETAPE 1' : 'ETAPE 5') + ' menu atteint : ' + ecran.replace(/@.*/, ''))
    if (TS.t < (TS.etat == 'menu' ? 600 : 400)) return
    TS.t0 = Date.now()
    try {
      if (TS.etat == 'menu') { TS.etat = 'creation'; tsLog('ETAPE 1 creation du monde test-sons'); tsCreerMonde() }
      else { TS.etat = 'retour'; tsLog('ETAPE 5 retour dans le monde test-sons'); Client.createWorldOpenFlows().openWorld('test-sons', () => tsLog('ouverture annulee')) }
    } catch (e) { tsLog('ECHEC monde : ' + e); fin() }
    TS.t = 0
    return
  }
  if (TS.etat == 'creation' || TS.etat == 'retour') {
    if (!Client.player || !Client.level) return
    tsLog((TS.etat == 'creation' ? 'ETAPE 1' : 'ETAPE 5') + ' monde rejoint en ' + ((Date.now() - TS.t0) / 1000).toFixed(1) + ' s')
    Client.options.pauseOnLostFocus = false
    TS.etat = TS.etat == 'creation' ? 'pause' : 'apres'; TS.t = 0
    return
  }
  if (TS.etat == 'parti') return
  if (!Client.player) return
  if (Client.screen && /conditionalvideos|watermedia/i.test(ecran)) { tsLog('video d intro fermee'); Client.setScreen(null) }
  TS.t++
  if (TS.etat == 'pause') { if (TS.t < 100) return; TS.etat = 'etape'; TS.t = 0; TS.i = 0; return }
  if (TS.etat == 'apres') {
    if (TS.t == 1) { TS.libelle = 'ETAPE 5 retour dans le monde, 45 s d ecoute'; tsLog(TS.libelle) }
    if (TS.t >= 900) { tsLog('fin du test | max musiques simultanees ' + TSM.max + ' (' + TSM.maxIds + ') | chevauchements > 2 s : ' + TSM.chev); fin() }
    return
  }
  var e = TS_ETAPES[TS.i]
  if (!e) {
    fin()
    return
  }
  if (TS.t == 1) {
    TS.libelle = e.n
    tsLog('etape ' + (TS.i + 1) + ' : ' + e.n + ' | heure ' + (Client.level.getDayTime() % 24000))
    try { if (e.c) cmd(e.c); if (e.f) e.f() } catch (x) { tsLog('erreur etape : ' + x) }
  }
  if (TS.t >= e.w * 20 || (e.jusqu && TS.t > 20 && e.jusqu())) { if (e.jusqu) tsLog('fin d attente apres ' + (TS.t / 20).toFixed(0) + ' s, condition ' + e.jusqu()); TS.i++; TS.t = 0 }
})
function fin() { TS.fini = true; tsLog('BILAN max musiques simultanees ' + TSM.max + ' (' + TSM.maxIds + ') | chevauchements > 2 s : ' + TSM.chev); Client.stop() }
