// Atheria - journée de 15 min et nuit de 10 min en temps réel (Mika 6/12 ; avant : 30 et 20 min, retours bêta du 25/11).
// Vanilla : 24 000 ticks = 20 min (jour 0-12 000 = 10 min, nuit 12 000-24 000 = 10 min).
// Ici le cycle vanilla est coupé (doDaylightCycle false) et le serveur avance l'heure lui-même :
// le jour de 2 ticks tous les 3 (12 000 ticks en 15 min), la nuit au rythme normal (12 000 ticks en 10 min).
// L'heure reste une vraie heure Minecraft (getDayTime) : lunes, radio, hordes, saisons et lunes d'Enhanced Celestials
// la lisent comme avant. Les clients reçoivent l'heure chaque seconde : le soleil avance sans à-coup visible.
//
// Mika 7/12 : les testeurs sont arrivés au jour 150 alors que personne ne restait connecté (cette horloge avançait même
// serveur vide ; le palier de difficulté du bestiaire monte avec le jour : stade 2 au jour 14, stade 3 au jour 28).
//  - serveur vide : l'heure ne bouge plus (comme le cycle vanilla avec The Hordes, pauseEventServer) ;
//  - boucleJour1 : pendant la bêta (depuis le 7/12) on restait au jour 1 et à la nuit 1 (à la fin de la nuit 1, retour à
//    l'aube du jour 1). Mika 22/12 (carte de décision « Faire compter les jours de jeu dès l'ouverture, ou rester bloqué
//    au jour 1 ? ») : « Le temps compte, paliers par chapitre ». Donc boucleJour1 false : on reste au jour 1 jusqu'à
//    l'ouverture de la saison (CYCLE.debut : bêta, répétition, remise à neuf et attente du jour J ne consomment aucun
//    jour), puis les jours comptent (tempêtes de cendres dès le jour 3, monticules de spores dès le jour 7, lunes de sang
//    dès le jour 10). La difficulté, elle, ne monte plus avec les jours mais avec les chapitres : plancher_jours vide dans
//    kubejs/data/atheria/atheria_directeur/reglages.json, et montée d'Improved Mobs coupée (« Enable difficulty scaling »
//    dans config/improvedmobs/common.toml : elle ajoutait 1 point par jour de jeu à chaque joueur, soit jusqu'à 6 fois la
//    vie et 4 fois les dégâts des zombies classiques). Remettre boucleJour1 à true bloque de nouveau tout au jour 1 ;
//  - remise au jour 1 une seule fois (repère atheria_cycle_remise) : heure à l'aube du jour 1, calendrier des lunes
//    recalculé ; les hordes prévues au jour 150+ sont ramenées au jour 7 à la connexion de chaque joueur.
var CYCLE = { jourParTick: 2 / 3, nuitParTick: 1, debutNuit: 12000, reste: 0, boucleJour1: false, debut: global.atheriaSaisonDate(0, 0), remise: 1 }

// vrai tant que l'heure doit revenir à l'aube du jour 1 à la fin de la nuit (lu aussi par atheria_live_siege.js)
function cycleBoucle() { return CYCLE.boucleJour1 || Date.now() < CYCLE.debut }

ServerEvents.loaded(event => {
  var server = event.server
  server.runCommandSilent('gamerule doDaylightCycle false')
  if (server.persistentData.getInt('atheria_cycle_remise') >= CYCLE.remise) return
  try {
    var level = server.overworld(), avant = level.getDayTime()
    level.setDayTime(0)
    try {
      var fc = Java.loadClass('dev.corgitaco.enhancedcelestials2core.EnhancedCelestials').lunarForecastWorldData(level).orElse(null)
      if (fc) fc.recomputeForecast()
    } catch (e) { console.warn('[Atheria cycle] calendrier des lunes non recalculé : ' + e) }
    server.persistentData.putInt('atheria_cycle_remise', CYCLE.remise)
    console.info('[Atheria cycle] remise au jour 1 (avant : jour ' + (Math.floor(avant / 24000) + 1) + ')')
  } catch (e) { console.error('[Atheria cycle] remise au jour 1 : ' + e) }
})

// hordes déjà programmées loin dans le temps (jour 150+) : ramenées à la prochaine vraie nuit de horde
PlayerEvents.loggedIn(event => {
  try {
    var p = event.player, level = p.server.overworld()
    var ev = Java.loadClass('net.smileycorp.hordes.hordeevent.capability.HordeSavedData').getData(level)['getEvent(net.minecraft.server.level.ServerPlayer)'](p)
    if (!ev || ev.isActive()) return
    var jour = Math.floor(level.getDayTime() / 24000), prochaine = (Math.floor(jour / 7) + 1) * 7
    if (ev.getNextDay() > prochaine) {
      console.info('[Atheria cycle] horde de ' + p.username + ' ramenée du jour ' + ev.getNextDay() + ' au jour ' + prochaine)
      ev['setNextDay(int)'](prochaine)
    }
  } catch (e) { console.warn('[Atheria cycle] hordes : ' + e) }
})

ServerEvents.tick(event => {
  var server = event.server
  if (server.getPlayerCount() == 0) return
  // « L'attaque de Longoni » règle elle-même l'heure (crépuscule, nuit, aube à la victoire) : atheria_live_siege.js
  if (typeof atheriaSiegeHeure === 'function' && atheriaSiegeHeure()) return
  // la nuit du CHM aussi (110 minutes de la tombée de la nuit à l'aube, atheria_live_chm.js). 22/12 : l'horloge continuait
  // d'avancer ici entre deux réglages, et la lune reculait de 3 degrés toutes les 10 secondes
  if (typeof atheriaChmHeure === 'function' && atheriaChmHeure()) return
  // le rallye aussi : de la fin d'après-midi au soleil couchant (atheria_rallye_lot5_ciel.js)
  if (typeof atheriaRallyeHeure === 'function' && atheriaRallyeHeure()) return
  var level = server.overworld()
  // la sirène et la lune de sang se jouent de nuit (atheria_campagne.js) : nuit amenée, puis aube retenue
  if (typeof atheriaEvtNuit === 'function' && atheriaEvtNuit(server, level)) return
  var t = level.getDayTime()
  CYCLE.reste += (t % 24000) < CYCLE.debutNuit ? CYCLE.jourParTick : CYCLE.nuitParTick
  if (CYCLE.reste < 1) return
  var n = Math.floor(CYCLE.reste)
  CYCLE.reste -= n
  var nt = t + n
  if (nt >= 24000 && cycleBoucle()) nt = nt % 24000
  level.setDayTime(nt)
})
