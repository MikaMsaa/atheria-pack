// Atheria : lunes de sang (Enhanced Celestials 2).
// EC2 ne sait pas dire "pas avant le jour 10" ni "jamais une nuit de horde" : juste avant la tombee
// de la nuit, on retire la lune de sang (ou super lune de sang) prevue ce soir si l'une des deux regles
// n'est pas respectee. Frequence, ecart mini et multiplicateurs : kubejs/data/enhancedcelestials2defaultlunarevents.
var EC2 = Java.loadClass('dev.corgitaco.enhancedcelestials2core.EnhancedCelestials')
var HordeSavedData = Java.loadClass('net.smileycorp.hordes.hordeevent.capability.HordeSavedData')

var LUNES_JOUR_MIN = 10
var LUNES_DE_SANG = [
  'enhancedcelestials2defaultlunarevents:blood_moon',
  'enhancedcelestials2defaultlunarevents:super_blood_moon'
]

// Vrai si un joueur connecte a sa horde ce soir (The Hordes compte les jours par joueur).
// 11/12 : isHordeDay() de The Hordes 1.6.3f ne repond vrai qu'une fois la horde lancee (18000, minuit) : avant, #horde
// restait a 0 du crepuscule a minuit. La lune de sang n'etait donc jamais retiree un soir de horde (controle fait entre
// 11000 et 12400), et « La premiere nuit » (lancement entre 12500 et 15000 si #horde vaut 1) ne se lancait jamais.
// On regarde maintenant le jour prevu de la horde de chaque joueur : prevue aujourd'hui ou en retard (elle partira ce
// soir a 18000), ou deja en cours. Une fois lancee, The Hordes repousse le jour prevu d'une semaine.
// Bêta 20/12 (Mika) : plus de nuits de horde programmées. The Hordes ne lance plus rien (hordesCommandOnly) ; les hordes
// viennent au hasard chercher un joueur (atheria_hordes.js) et ne bloquent plus la lune de sang.
function nuitDeHorde(level) { return false }

// 23/12 (Mika : « je préfère qu'elles peuvent arriver aléatoirement ») : les lunes de sang naturelles ne sont plus retenues
// jusqu'à la soirée du Refuge de Coconi (6/1). Elles viennent au hasard dès le jour 10, soit 4 h 10 de jeu après l'ouverture.

// vrai si une lune de sang est levée, naturelle ou posée par le récit (faux sous la pluie, qui la masque)
function lunesDeSangLevee(level) {
  try {
    var f = EC2.lunarForecastWorldData(level).orElse(null)
    return !!f && ('' + f.currentLunarEventHolder()).indexOf('blood_moon') >= 0
  } catch (e) { return false }
}

// 23/12 : vrai toute la journée d'une lune de sang naturelle (prévue ce soir et pas annulée plus bas) et pendant sa nuit.
// La pluie la masque : ce jour-là aucune tempête de cendres ni pluie de saison ne démarre (atheria_tempetes.js,
// atheria_survie.js). Vu au banc : une tempête levée au crépuscule cachait la lune rouge toute la nuit, renfort d'infectés compris.
function lunesDeSangCeSoir(level) {
  try {
    var f = EC2.lunarForecastWorldData(level).orElse(null)
    if (!f) return false
    if (('' + f.currentLunarEventHolder()).indexOf('blood_moon') >= 0) return true
    var m = ('' + f.upcomingEventsByDaysInAdvance()).match(/^\{0=>Reference\{ResourceKey\[[^\]]* \/ ([a-z0-9_.\-]+:[a-z0-9_.\/\-]+)\]/)
    return !!m && LUNES_DE_SANG.indexOf(m[1]) >= 0 && Math.floor(level.getDayTime() / 24000) >= LUNES_JOUR_MIN
  } catch (e) { return false }
}

ServerEvents.tick(event => {
  var server = event.server
  // toutes les secondes (avant le 22/12 : toutes les 5 s) : quand la sirène ou la lune de sang du récit démarre de jour,
  // le soleil se couche en 10 secondes (atheriaEvtNuit) et la fenêtre de contrôle ne dure que 23 ticks
  if (server.tickCount % 20 != 0) return
  var level = server.overworld()
  var heure = level.getDayTime() % 24000
  // EC2 lance l'evenement a 13300 (avant le 01/12 : 12500) : on verifie entre 11000 et 12400, avant son lever
  if (heure < 11000 || heure > 12400) return

  var forecast = EC2.lunarForecastWorldData(level).orElse(null)
  if (!forecast) return
  // Rhino ne sait pas appeler les methodes d'une Long2ObjectMap : on lit son texte,
  // de la forme "{0=>Reference{ResourceKey[enhancedcelestials2core:lunar/event / <id>]=...}, 5=>..."
  var prevues = '' + forecast.upcomingEventsByDaysInAdvance()
  var m = prevues.match(/^\{0=>Reference\{ResourceKey\[[^\]]* \/ ([a-z0-9_.\-]+:[a-z0-9_.\/\-]+)\]/)
  if (!m) return
  var ceSoir = m[1]
  if (LUNES_DE_SANG.indexOf(ceSoir) < 0) return

  var jour = Math.floor(level.getDayTime() / 24000)
  var raison = null
  if (jour < LUNES_JOUR_MIN) raison = 'avant le jour ' + LUNES_JOUR_MIN
  else if (nuitDeHorde(level)) raison = 'nuit de horde'
  // 23/12 : ni par-dessus la sirène du récit ou une soirée live (renfort d'infectés et cinématique de lune en plein événement)
  else if (typeof atheriaEvtEnCours === 'function' && atheriaEvtEnCours(server)) raison = 'soirée du récit en cours'
  else if (typeof atheriaLiveEtat === 'function' && atheriaLiveEtat(server)) raison = 'soirée live en cours'
  if (!raison) return

  if (forecast.removeLunarEvent(0)) {
    // le relevé ci-dessous a pu noter cette lune juste avant (coucher de soleil en 10 s d'une soirée du récit) : #lune restait
    // à 1 toute la nuit, avec le renfort d'infectés d'une lune de sang qui n'avait pas lieu
    LUNES_CE_SOIR = 0
    console.info('[Atheria] ' + ceSoir + ' annulee (jour ' + jour + ', ' + raison + ')')
  }
})

// Directeur d'apparitions (mod atheria-bestiaire 1.1.0) : il lit dans le tableau de scores "atheria"
// #lune (0 aucune, 1 lune de sang, 2 super lune de sang) et #horde (1 si une horde a lieu ce soir).
// La lune de ce soir est notee entre 11000 et 12400 (avant son debut), effacee au lever du jour.
var LUNES_CE_SOIR = 0
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 100 != 50) return
  var level = server.overworld()
  var heure = level.getDayTime() % 24000
  // 25/12 : effacée au lever du jour, comme annoncé plus haut. Elle ne l'était qu'en repassant entre 11000 et 12400 : une
  // soirée qui saute cette fenêtre en forçant la nuit gardait le renfort de la lune de sang de la veille sous un ciel normal
  if (heure < 11000) LUNES_CE_SOIR = 0
  if (heure >= 11000 && heure <= 12400) {
    LUNES_CE_SOIR = 0
    var forecast = EC2.lunarForecastWorldData(level).orElse(null)
    if (forecast) {
      var m = ('' + forecast.upcomingEventsByDaysInAdvance()).match(/^\{0=>Reference\{ResourceKey\[[^\]]* \/ ([a-z0-9_.\-]+:[a-z0-9_.\/\-]+)\]/)
      if (m && m[1] == LUNES_DE_SANG[1]) LUNES_CE_SOIR = 2
      else if (m && m[1] == LUNES_DE_SANG[0]) LUNES_CE_SOIR = 1
    }
  }
  var nuit = heure >= 12600 && heure <= 23400
  // la lune se lève à 13300 (dimension_settings, atheria_lunes_cinematique.js) : le renfort de monstres suit son lever
  var lune = heure >= 13200 && heure <= 23400
  server.runCommandSilent('scoreboard objectives add atheria dummy')
  // 23/12 : une pluie déjà en cours au crépuscule masquerait la lune rouge. On dégage le ciel, sauf tempête de cendres
  // (elle ne démarre plus ce jour-là, mais l'équipe peut en lancer une) et sauf soirée live, qui règle sa propre météo.
  if (LUNES_CE_SOIR > 0 && heure > 12400 && heure <= 23400 && level.isRaining() &&
    !(server.persistentData.getLong('atheria_tempete_fin') > Date.now()) && !(typeof atheriaLiveEtat === 'function' && atheriaLiveEtat(server))) {
    server.runCommandSilent('weather clear')
  }
  server.runCommandSilent('scoreboard players set #lune atheria ' + (lune ? LUNES_CE_SOIR : 0))
  server.runCommandSilent('scoreboard players set #horde atheria ' + (nuit && nuitDeHorde(level) ? 1 : 0))
})
