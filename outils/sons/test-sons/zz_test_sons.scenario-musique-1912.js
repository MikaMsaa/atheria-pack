// Test des sons (copie Atheria-Test-Sons uniquement, 01/12) : cree le monde solo « test-sons » (creatif, superplat,
// triche), enchaine les commandes du test avec les attentes demandees, puis quitte. Tout est journalise en [TEST SONS].
var TS = { etat: 'menu', t: 0, t0: 0, i: 0, fini: false, essai: 0 }
var TS_ETAPES = [
  { c: 'gamerule doDaylightCycle false', w: 1, n: 'PREP cycle coupe' },
  { c: 'gamerule doWeatherCycle false', w: 1, n: 'PREP meteo coupee' },
  { c: 'gamerule doMobSpawning false', w: 1, n: 'PREP pas d apparition naturelle (un monstre proche bloque les pistes)' },
  { c: 'weather clear', w: 1, n: 'PREP temps clair' },
  { c: 'time set 1000', w: 1, n: 'ETAPE 1 jour' },
  { c: 'tp @s 2560 67 -2870', w: 4, n: 'ETAPE 1 hors de l enceinte' },
  { c: 'stopsound @s music', w: 40, n: 'ETAPE 1 musique de jour attendue' },
  { c: 'stopsound @s music', w: 1, n: 'ETAPE 1 coupure demandee' },
  { c: 'time set 18000', w: 30, n: 'ETAPE 1 musique de nuit attendue' },
  { c: 'tp @s 2502 67 -2966', w: 5, n: 'ETAPE 2 centre du district, nuit' },
  { c: 'stopsound @s music', w: 45, n: 'ETAPE 2 refuge et groupe electrogene' },
  { c: 'time set 3000', w: 1, n: 'ETAPE 3 de jour, pour que des travaux soient possibles' },
  { c: 'tp @s 2470 67 -3010', w: 2, n: 'ETAPE 3 parmi les habitants' },
  { c: 'fill 2467 70 -3013 2473 70 -3007 minecraft:stone', w: 45, n: 'ETAPE 3 TEMOIN sec sous un toit' },
  { c: 'weather rain', w: 45, n: 'ETAPE 3 PLUIE sous un toit' },
  { c: 'weather clear', w: 5, n: 'ETAPE 3 fin de pluie' },
  { c: 'siege lancer', w: 45, n: 'ETAPE 4 siege' },
  { c: 'live stop', w: 12, n: 'ETAPE 4 arret' },
  { c: 'time set 18000', w: 1, n: 'ETAPE 5 nuit' },
  { c: 'tp @s 2560 67 -2870', w: 3, n: 'ETAPE 5 dehors' },
  // atheria_lunes.js remet #horde a 0 toutes les 5 s : on la repose toutes les 10 ticks
  { c: 'scoreboard players set #horde atheria 1', rep: 10, w: 20, n: 'ETAPE 5 horde' },
  { c: 'scoreboard players set #horde atheria 0', w: 8, n: 'ETAPE 5 fin de horde' },
  { c: 'time set 12400', w: 1, n: 'ETAPE 6 crepuscule' },
  // atheria_decouvertes.js ignore les joueurs en creatif
  { c: 'gamemode survival', w: 1, n: 'ETAPE 6 survie' },
  { c: 'tp @s 2450 70 -1950', w: 12, n: 'ETAPE 6 Majicavo' },
  { c: 'gamemode creative', w: 1, n: 'ETAPE 7 creatif' },
  { c: 'tp @s 2560 67 -2870', w: 1, n: 'ETAPE 7 dehors' },
  // intervalle entre deux cris : 25 a 70 s, donc 80 s au lieu de 60
  { c: 'time set 12500', w: 80, n: 'ETAPE 7 chiens et roussettes' }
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
  if (Date.now() - TS_DEBUT > 13 * 60 * 1000) { tsLog('delai de 13 min depasse, sortie'); TS.fini = true; Client.stop(); return }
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
  if (e.rep && TS.t > 1 && TS.t % e.rep == 0) Client.player.connection.sendCommand(e.c)
  if (TS.t >= e.w * 20) { TS.i++; TS.t = 0 }
})

// 19/12 : journal de chaque son atheria:* demande au moteur, et debut / fin reels des musiques
NativeEvents.onEvent('net.neoforged.neoforge.client.event.sound.PlaySoundEvent', event => {
  try {
    var x = event.getSound()
    if (x == null) return
    var id = String(x.getLocation())
    if (id.indexOf('atheria:') == 0 || String(x.getSource()).toLowerCase() == 'music')
      tsLog('SON ' + id + ' ' + x.getSource() + ' | ' + Number(x.getX()).toFixed(0) + ' ' + Number(x.getY()).toFixed(0) + ' ' + Number(x.getZ()).toFixed(0))
  } catch (e) { tsLog('erreur son : ' + e) }
})
var TSM = { fond: null, piste: null, f0: 0, p0: 0 }
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', event => {
  if (!Client.player) return
  if (typeof ATHERIA_SONS === 'undefined') { if (!TSM.avis) { TSM.avis = true; tsLog('ATHERIA_SONS invisible : pas de suivi des musiques') } return }
  var sm = Client.getSoundManager();
  ['fond', 'piste'].forEach(k => {
    var s = ATHERIA_SONS[k], vu = s != null && sm.isActive(s) ? s : null
    if (TSM[k] === vu) return
    if (TSM[k]) tsLog('MUSIQUE FIN ' + k + ' ' + TSM[k].getLocation() + ' apres ' + ((Date.now() - TSM[k + '0']) / 1000).toFixed(1) + ' s')
    TSM[k] = vu
    if (vu) { TSM[k + '0'] = Date.now(); tsLog('MUSIQUE DEBUT ' + k + ' ' + vu.getLocation() + ' fichier ' + (vu.getSound() ? vu.getSound().getLocation() : '?')) }
  })
})
