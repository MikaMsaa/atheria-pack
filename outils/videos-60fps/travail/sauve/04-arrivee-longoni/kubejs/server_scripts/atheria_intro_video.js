// Atheria - enchaînement de l'intro (Mika 22/11 : « Vidéo puis direct au hameau »).
// 1re connexion : Conditional Videos joue la vidéo d'intro (firstJoin), puis la partie en direct
// au hameau (cinématique Atheria Récit « intro », 21 s) part dès que le client signale la fin de la vidéo.
// L'intro automatique d'Atheria Récit est coupée par config/atheria_recit_sans_intro.txt ;
// c'est ce script qui la lance. /recit intro la rejoue comme avant.
var INTRO_VIDEO = { maxMs: 240000, attente: {} }

function atheriaIntroLancer(p, raison) {
  if (!INTRO_VIDEO.attente[p.username]) return
  delete INTRO_VIDEO.attente[p.username]
  p.persistentData.putBoolean('atheria_intro_lancee', true)
  p.server.runCommandSilent('scoreboard players set ' + p.username + ' atheria_intro_reprise 0')
  console.info('[Atheria intro] ' + p.username + ' : partie en direct (' + raison + ')')
  if (typeof atheriaCineFin == 'function') atheriaCineFin(p) // Récit protège la partie en direct, la vidéo est finie
  p.server.runCommandSilent('recit cinematique intro ' + p.username)
  // didacticiel (atheria_didacticiel.js) : les bannières attendent la fin du zoom d'arrivée (6 s) + 20 s
  p.persistentData.putLong('atheria_dida_depuis', Date.now() + 6000)
  // réveil dans la case 0 et chien du hameau (atheria_accueil.js), après le zoom
  if (typeof atheriaAccueilReveil == 'function') atheriaAccueilReveil(p)
}

PlayerEvents.loggedIn(event => {
  var p = event.player
  // serveur seulement : en solo la carte est générée normalement, pas de hameau
  if (!/DedicatedServer/.test('' + p.server)) return
  if (p.persistentData.getBoolean('atheria_intro_lancee')) return
  // Mika 2/12 : 1re fois non passable (firstJoin) ; si le joueur a été coupé pendant la vidéo,
  // elle repart à la reconnexion, passable avec la mention « Échap » (condition scoreboard atheria_intro_reprise : le nom du fichier = nom de l objectif).
  // Une fois finie (ou passée), plus jamais d'intro aux connexions suivantes.
  p.server.runCommandSilent('scoreboard objectives add atheria_intro_reprise dummy')
  var reprise = p.persistentData.getBoolean('atheria_intro_commencee')
  p.persistentData.putBoolean('atheria_intro_commencee', true)
  // Conditional Videos ne réagit qu'à un CHANGEMENT de score après la connexion (état relevé à l'arrivée sans
  // déclencher, test 02/12) : 0 à la connexion, puis 1 deux secondes plus tard pour une reprise.
  p.server.runCommandSilent('scoreboard players set ' + p.username + ' atheria_intro_reprise 0')
  if (reprise) {
    var nom = p.username
    p.server.scheduleInTicks(40, () => {
      if (p.server.playerList.getPlayerByName(nom)) p.server.runCommandSilent('scoreboard players set ' + nom + ' atheria_intro_reprise 1')
    })
  }
  INTRO_VIDEO.attente[p.username] = Date.now()
  // invulnérable pendant la vidéo, même hors du hameau (atheria_cinematiques_protection.js)
  if (typeof atheriaCineProteger == 'function') atheriaCineProteger(p, INTRO_VIDEO.maxMs / 1000)
})

PlayerEvents.loggedOut(event => {
  var p = event.player
  delete INTRO_VIDEO.attente[p.username]
  p.server.runCommandSilent('scoreboard players set ' + p.username + ' atheria_intro_reprise 0')
})

NetworkEvents.dataReceived('atheria_video_finie', event => atheriaIntroLancer(event.player, 'vidéo finie'))

ServerEvents.tick(event => {
  var noms = Object.keys(INTRO_VIDEO.attente)
  if (!noms.length || event.server.tickCount % 20) return
  noms.forEach(n => {
    var p = event.server.playerList.getPlayerByName(n)
    if (!p) { delete INTRO_VIDEO.attente[n]; return }
    if (Date.now() - INTRO_VIDEO.attente[n] > INTRO_VIDEO.maxMs) atheriaIntroLancer(p, 'délai maximum')
  })
})
