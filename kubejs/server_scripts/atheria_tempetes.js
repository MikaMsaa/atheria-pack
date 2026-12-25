// Atheria - tempêtes de cendres (Mika 22/11, mécanique validée).
// De temps en temps, le vent rabat les cendres sur l'île pendant 10 minutes :
//  - pluie sombre et nuages de cendre autour des joueurs dehors ;
//  - dehors, l'air se respire comme dans la zone contaminée : sans masque ni filtre, il empoisonne (atheria_air.js) ;
//  - les infectés sortent comme la nuit, 30 % plus nombreux (atheria-bestiaire, #tempete dans le tableau « atheria »).
// Au moins 90 minutes de temps réel entre deux tempêtes, puis une chance par minute : environ une tempête toutes les 2 h 30 de jeu.
// Jamais avant le jour 3 du serveur, ni pendant une lune de sang ou une nuit de horde.
var TEMPETE = {
  dureeMin: 10,
  ecartMin: 90,
  chanceParMinute: 1 / 60,
  jourMini: 3,
  periodeAir: 40
}

function atheriaTempeteScore(server, v) {
  server.runCommandSilent('scoreboard objectives add atheria dummy')
  server.runCommandSilent('scoreboard players set #tempete atheria ' + v)
}

function atheriaTempeteDehors(joueur) {
  var BP = Java.loadClass('net.minecraft.core.BlockPos')
  return joueur.level.canSeeSky(new BP(Math.floor(joueur.x), Math.floor(joueur.y + 1.7), Math.floor(joueur.z)))
}

// Audit qualité 4/12 (vision long terme) : la tempête ne doit jamais punir quelqu'un qui n'a aucun moyen de s'en protéger.
// Pas d'air toxique dans les zones sûres (hameau d'arrivée, Longoni, chemin de la RN1 : « les zones safes doivent être
// vraiment safe ») ni pour un nouveau venu qui n'a pas encore passé le contrôle de Rayek (il ne peut pas encore trouver
// de masque). Les cendres restent visibles : l'ambiance est la même, seul le poison est retiré.
function atheriaTempeteAbrite(p) {
  if (typeof atheriaZoneSure === 'function' && atheriaZoneSure(p.level, Math.floor(p.x), Math.floor(p.z)) != null) return true
  if (typeof atheriaZoneArrivee === 'function' && !atheriaZoneArrivee(p)) return true
  return false
}

function atheriaTempeteDebut(server) {
  var data = server.persistentData
  data.putLong('atheria_tempete_fin', Date.now() + TEMPETE.dureeMin * 60 * 1000)
  atheriaTempeteScore(server, 1)
  server.runCommandSilent('weather rain ' + (TEMPETE.dureeMin * 60) + 's')
  server.players.forEach(p => {
    atheriaHud(p, { t: 'tempete', actif: true })
    server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:item.elytra.flying ambient @s ~ ~ ~ 0.6 0.5')
  })
}

function atheriaTempeteFin(server) {
  server.persistentData.remove('atheria_tempete_fin')
  server.persistentData.putLong('atheria_tempete_derniere', Date.now())
  atheriaTempeteScore(server, 0)
  server.runCommandSilent('weather clear')
  server.players.forEach(p => {
    atheriaHud(p, { t: 'tempete', actif: false })
    if (p.persistentData.getBoolean('atheria_air_tempete')) { p.persistentData.putBoolean('atheria_air_tempete', false); atheriaHud(p, { t: 'air', fin: true }) }
  })
}

// Un joueur qui arrive pendant une tempête la voit à l'écran
PlayerEvents.loggedIn(event => {
  var fin = event.server.persistentData.getLong('atheria_tempete_fin')
  if (!fin || Date.now() >= fin) return
  var nom = event.player.username
  event.server.scheduleInTicks(100, () => {
    var p = event.server.getPlayerList().getPlayerByName(nom)
    if (p) atheriaHud(p, { t: 'tempete', actif: true })
  })
})

ServerEvents.tick(event => {
  var server = event.server
  var data = server.persistentData
  var fin = data.getLong('atheria_tempete_fin')

  // pendant la tempête : cendres et air toxique dehors
  if (fin) {
    if (Date.now() >= fin) { atheriaTempeteFin(server); return }
    if (server.tickCount % TEMPETE.periodeAir != 0) return
    server.players.forEach(p => {
      if (p.isSpectator() || p.isCreative()) return
      // dans une autre dimension (arène du tournoi) : ni cendres ni air de tempête, et la jauge s'efface comme à l'abri
      var d = p.persistentData, dehors = ('' + p.level.dimension) === 'minecraft:overworld' && atheriaTempeteDehors(p)
      if (dehors) {
        server.runCommandSilent('execute at ' + p.username + ' run particle minecraft:white_ash ~ ~3 ~ 12 4 12 0.02 400 normal ' + p.username)
        server.runCommandSilent('execute at ' + p.username + ' run particle minecraft:ash ~ ~2 ~ 8 3 8 0.01 200 normal ' + p.username)
      }
      // 25/12 : déjà dans un air toxique (zone contaminée, zone rouge, Nid) : atheria_air.js le fait respirer, une seule
      // fois. Seule la zone contaminée était exclue : en zone rouge ou au Nid sous la tempête, le filtre s'usait 2 fois plus vite.
      if (d.getBoolean('atheria_air_dans')) return
      if (dehors && !atheriaTempeteAbrite(p)) { d.putBoolean('atheria_air_tempete', true); airRespirer(p); return }
      // 25/12 : sous un toit aussi (pas seulement en zone sûre), la jauge d'air disparaît et le souffle revient : elle
      // restait figée à l'écran tout le temps passé à l'abri
      if (d.getBoolean('atheria_air_tempete')) { d.putBoolean('atheria_air_tempete', false); atheriaHud(p, { t: 'air', fin: true }) }
    })
    return
  }

  // tirage une fois par minute
  if (server.tickCount % 1200 != 600 || server.players.isEmpty()) return
  // pas de tempête qui se lève pendant une soirée en direct (pluie sur la route du rallye, air toxique en plein spectacle)
  if (typeof atheriaLiveEtat == 'function' && atheriaLiveEtat(server)) return
  // ni pendant le compte à rebours de l'attaque de Longoni : les jours comptent de nouveau (Mika 22/12), et le soir de
  // l'ouverture une tempête pouvait se lever sur les nouveaux joueurs dans le dernier quart d'heure avant l'appel à la porte
  if (typeof atheriaSiegeAbordsOuverts == 'function' && atheriaSiegeAbordsOuverts()) return
  // ni pendant la sirène ou la lune de sang du récit : 25 minutes de présence sur place, et la lune rouge exige un ciel dégagé
  if (typeof atheriaEvtEnCours == 'function' && atheriaEvtEnCours(server)) return
  if (server.overworld().getDayTime() / 24000 < TEMPETE.jourMini) return
  // 23/12 : ni le jour d'une lune de sang. Le contrôle plus bas (#lune) ne vaut qu'une fois la lune levée : une tempête
  // partie au crépuscule la masquait toute la nuit (10 minutes de pluie de cendres pour 10 minutes de nuit).
  if (typeof lunesDeSangCeSoir == 'function' && lunesDeSangCeSoir(server.overworld())) return
  var derniere = data.getLong('atheria_tempete_derniere')
  if (derniere && Date.now() - derniere < TEMPETE.ecartMin * 60 * 1000) return
  var sb = server.scoreboard, o = sb.getObjective('atheria')
  if (o) {
    var SH = Java.loadClass('net.minecraft.world.scores.ScoreHolder')
    var lune = sb.getOrCreatePlayerScore(SH.forNameOnly('#lune'), o).get()
    var horde = sb.getOrCreatePlayerScore(SH.forNameOnly('#horde'), o).get()
    if (lune > 0 || horde > 0) return
  }
  if (Math.random() < TEMPETE.chanceParMinute * (atheriaSemaine() == 'cendres' ? 2 : 1)) atheriaTempeteDebut(server)
})

// un redémarrage du serveur pendant une tempête la termine proprement au prochain tick
ServerEvents.loaded(event => {
  if (event.server.persistentData.getLong('atheria_tempete_fin')) atheriaTempeteScore(event.server, 1)
})
