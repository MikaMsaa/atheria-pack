// Atheria - zone d'ambiance sonore de chaque joueur (Mika 01/12 : ambiances par zone, « bien dosées »).
// Le client (client_scripts/atheria_sons.js) joue l'ambiance ; ici on lui dit seulement où il est, quand ça change.
// Ordre de priorité :
//  1. sous terre (sous y 50, sans ciel) : rien, AmbientSounds fait déjà les grottes, sauf la zone contaminée ;
//  2. zone sûre (hameau, enceinte de Longoni) : « refuge », une brise calme ;
//  3. zone contaminée (biome atheria:zone_contaminee) : « gaz », sifflement et bourdon sourd ;
//  4. palier 5 en surface (Mamoudzou centre, CHM...) : « rouge », vent lourd et bourdon ;
//  5. dans une ville (lieux nommés de atheria_decouvertes.js) : « danger » au palier 4, sinon « ruines » (vent dans
//     les ruines, corbeaux, métal) ;
//  6. ailleurs (forêt, mer, plages, campagne) : rien de plus, AmbientSounds s'en charge (réglé dans sa config).
var SONS_ZONES = {
  periode: 40,
  horsVille: { mont_benara: true, choungui: true, zamani: true },
  derniere: {}
}

function atheriaSonsZone(p) {
  var level = p.level
  if (('' + level.dimension) !== 'minecraft:overworld' || !p.isAlive()) return ''
  var x = p.x, z = p.z
  var BP = Java.loadClass('net.minecraft.core.BlockPos')
  var gaz = typeof airBiome === 'function' && airBiome(p)
  if (p.y < 50 && !level.canSeeSky(new BP(Math.floor(x), Math.floor(p.y) + 1, Math.floor(z)))) return gaz ? 'gaz' : ''
  var sure = typeof atheriaZoneSure === 'function' ? atheriaZoneSure(level, x, z) : null
  if (sure && !sure.monstresSeulement) return 'refuge'
  if (gaz) return 'gaz'
  var palier = typeof atheriaPalierSurface === 'function' ? (atheriaPalierSurface(x, z) || 1) : 1
  if (palier >= 5) return 'rouge'
  if (typeof DECOUVERTES !== 'undefined') {
    var m = DECOUVERTES.marge || 0
    for (var i = 0; i < DECOUVERTES.lieux.length; i++) {
      var l = DECOUVERTES.lieux[i]
      if (SONS_ZONES.horsVille[l[0]]) continue
      if (x >= l[2] - m && x <= l[4] + m && z >= l[3] - m && z <= l[5] + m) return palier >= 4 ? 'danger' : 'ruines'
    }
  }
  return ''
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % SONS_ZONES.periode != 17) return
  server.players.forEach(p => {
    var z = ''
    try { z = atheriaSonsZone(p) } catch (e) { console.error('[Atheria sons] zone de ' + p.username + ' : ' + e) }
    var k = '' + p.username
    if (SONS_ZONES.derniere[k] === z) return
    SONS_ZONES.derniere[k] = z
    p.sendData('atheria_ambiance', { z: z })
  })
})

// reconnexion ou changement de monde : on renvoie la zone au prochain passage
PlayerEvents.loggedIn(event => { delete SONS_ZONES.derniere['' + event.player.username] })
PlayerEvents.loggedOut(event => { delete SONS_ZONES.derniere['' + event.player.username] })
PlayerEvents.respawned(event => { delete SONS_ZONES.derniere['' + event.player.username] })

// musique des soirées live (appelée par atheria_live.js) : tension, calme, course, fin, stop
function atheriaSonsMusiqueTous(server, humeur) {
  server.players.forEach(p => p.sendData('atheria_musique', { m: humeur }))
}
