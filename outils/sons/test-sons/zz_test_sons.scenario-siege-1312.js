// Test des sons (copie Atheria-Test-Sons uniquement, 01/12) : cree le monde solo « test-sons » (creatif, superplat,
// triche), enchaine les commandes du test avec les attentes demandees, puis quitte. Tout est journalise en [TEST SONS].
var TS = { etat: 'menu', t: 0, t0: 0, i: 0, fini: false, essai: 0 }
var TS_ETAPES = [
  { c: 'gamerule doDaylightCycle false', w: 1, n: 'cycle du jour coupe' },
  { c: 'time set 3000', w: 1, n: 'heure 3000' },
  { c: 'tp @s 2470 67 -3010', w: 45, n: 'Longoni, installation' },
  { c: 'atheria_habitants etat', w: 60, n: 'MESURE AVANT (60 s)' },
  { c: 'siege lancer', w: 60, n: 'MESURE SIEGE (60 s)' },
  { c: 'siege etat', w: 1, n: 'etat du siege' },
  { c: 'tp @s 2470 67 -3010', w: 45, n: 'SIEGE VU DE LA VILLE (45 s)' },
  { c: 'siege etat', w: 1, n: 'etat du siege' },
  { c: 'atheria_habitants etat', w: 1, n: 'habitants pendant le siege' },
  { c: 'gamerule doDaylightCycle', w: 1, n: 'cycle du jour' },
  { c: 'live stop', w: 3, n: 'ARRET' }
]
function tsLog(m) { console.info('[TEST SONS] ' + m) }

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
  // superplat dont l'herbe est a Y 65 : les reperes des habitants de Longoni sont a Y 64-69 (le superplat normal est a -61)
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

// ClientEvents.tick ne tourne qu'en partie (02/12 : resté 1 h au menu) : on prend le tick NeoForge, actif au menu aussi.
var TS_DEBUT = Date.now()
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', event => {
  if (TS.fini) return
  if (Date.now() - TS_DEBUT > 20 * 60 * 1000) { tsLog('delai de 20 min depasse, sortie'); TS.fini = true; Client.stop(); return }
  if (TS.etat == 'menu') {
    var ecran = Client.screen
    if (!ecran || !/\.(TitleScreen|MenuAtheria)@/.test('' + ecran)) return
    TS.t++
    if (TS.t < 100) return
    TS.etat = 'creation'; TS.t0 = Date.now()
    tsLog('creation du monde test-sons')
    try { tsCreerMonde() } catch (e) { tsLog('ECHEC creation : ' + e); TS.fini = true; Client.stop() }
    return
  }
  if (TS.etat == 'creation') {
    if (!Client.player || !Client.level) return
    tsLog('monde rejoint en ' + ((Date.now() - TS.t0) / 1000).toFixed(1) + ' s')
    Client.options.pauseOnLostFocus = false
    TS.etat = 'pause'; TS.t = 0
    return
  }
  if (!Client.player) return
  if (Client.screen && /conditionalvideos|watermedia/i.test('' + Client.screen)) { tsLog('video d intro fermee'); Client.setScreen(null) }
  TS.t++
  if (TS.etat == 'pause') {
    if (TS.t < 200) return
    TS.etat = 'etape'; TS.t = 0; TS.i = 0
  }
  var e = TS_ETAPES[TS.i]
  if (!e) {
    if (TS.t == 1) tsLog('fin du test, sortie')
    // pas de level.disconnect() ici : le joueur deviendrait nul et la sortie ne serait jamais atteinte
    if (TS.t >= 20) { TS.fini = true; Client.stop() }
    return
  }
  if (TS.t == 1) {
    tsLog('etape ' + (TS.i + 1) + ' : ' + e.n + (e.c ? ' -> /' + e.c : '') + ' | pos ' + Client.player.x.toFixed(0) + ' ' + Client.player.y.toFixed(0) + ' ' + Client.player.z.toFixed(0) + ' heure ' + (Client.level.getDayTime() % 24000))
    try {
      if (e.c) Client.player.connection.sendCommand(e.c)
      if (e.chat) Client.player.connection.sendChat(e.chat)
      if (e.inv) Client.setScreen(new (Java.loadClass('net.minecraft.client.gui.screens.inventory.InventoryScreen'))(Client.player))
    } catch (x) { tsLog('erreur etape : ' + x) }
  }
  if (e.inv && TS.t == 30) { try { Client.player.closeContainer() } catch (x) { Client.setScreen(null) } }
  if (e.barre && TS.t > 1 && TS.t <= 41 && TS.t % 8 == 1) {
    try { Client.player.getInventory().swapPaint(-1) } catch (x) { tsLog('barre : ' + x) }
  }
  if (TS.t >= e.w * 20) { TS.i++; TS.t = 0 }
})
