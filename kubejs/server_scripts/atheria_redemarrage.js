// priority: 0
// Atheria - Annonce du redémarrage quotidien (24/12).
// Le planning Minestrator redémarre le serveur chaque nuit à 1 h, heure de Paris (4 h à La Réunion) : sauvegarde, puis
// coupure 20 s après, sans un mot. Le soir de l'ouverture, c'est 4 h après la sortie des cases : les joueurs encore là
// étaient coupés en plein jeu. Ici : une bannière 10, 5 et 1 minute avant (genre « evenement », jamais retenu par la
// découverte progressive). Le serveur revient en 1 minute (mesuré le 24/12 : coupé à 1 h 00 min 27 s, prêt à 1 h 01 min 16 s).
// shortcut: l'heure est recopiée du planning Minestrator, à changer ici aussi si le planning bouge.
var REDEM = { minutes: 60, rappels: [10, 5, 1], dit: '' }

// minutes avant le prochain redémarrage (0 à 1439), à partir des minutes depuis minuit à Paris
function redemReste(minutesParis) { return ((REDEM.minutes - minutesParis) % 1440 + 1440) % 1440 }

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 200 !== 113) return   // toutes les 10 s
  if (typeof atheriaLargageHeure !== 'function' || typeof atheriaHudBanniereTous !== 'function') return
  var h = atheriaLargageHeure(), reste = redemReste(h.minutes)
  if (REDEM.rappels.indexOf(reste) < 0) return
  var cle = h.cle + ' ' + reste
  if (REDEM.dit === cle) return
  REDEM.dit = cle
  atheriaHudBanniereTous(server, 'evenement', 'Serveur', 'Redémarrage dans ' + reste + (reste > 1 ? ' minutes' : ' minute'), 'Mets-toi à l\'abri : tu seras déconnecté. Le serveur revient 1 minute après.')
  if (reste <= 1) server.runCommandSilent('execute as @a at @s run playsound minecraft:block.bell.use master @s ~ ~ ~ 0.7 0.8')
  console.info('[Atheria redémarrage] annonce : ' + reste + ' min')
})
