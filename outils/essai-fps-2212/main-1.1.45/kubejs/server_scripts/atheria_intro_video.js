// Atheria - enchaînement de l'intro (Mika 22/11 : « Vidéo puis direct au hameau »).
// 1re connexion : Conditional Videos joue la vidéo d'intro (firstJoin), puis la partie en direct
// au hameau part dès que le client signale la fin de la vidéo : écran noir, puis les yeux s'ouvrent (5/12 : sans zoom).
// L'intro automatique d'Atheria Récit est coupée par config/atheria_recit_sans_intro.txt ;
// c'est ce script qui la lance. /recit intro la rejoue comme avant.
var INTRO_VIDEO = { maxMs: 240000, attente: {}, video: {}, lancee: {}, ouverte: {}, signalMaxMs: 80000 /* 5/12 : le client attend la fin du chargement, jusqu'à 60 s (atheria_accueil 1.0.8) */, absenteMs: 30000 }
// Mika 3/12 : la caméra du zoom d'arrivée traversait le mur. Le nouveau joueur est posé au centre de la case 0,
// tourné vers la caméra (intro.json), dès la connexion (les morceaux autour se chargent pendant la vidéo)
// puis de nouveau juste avant le zoom.
var INTRO_CASE0 = '2408.5 66 -2759.5 62 0'
function atheriaIntroPlacer(p) {
  p.server.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + INTRO_CASE0)
  // 11/12 : l'arrivée protégée (atheria_arrivee.js, chargée avant ce script) a noté la position de connexion et y
  // ramenait le joueur à chaque tick : il n'était pas dans la case 0 pendant le chargement. Elle le tient maintenant ici.
  if (typeof ARRIVEE !== 'undefined' && ARRIVEE.attente[p.username]) {
    var a = ARRIVEE.attente[p.username], c = INTRO_CASE0.split(' ')
    a.x = Number(c[0]); a.y = Number(c[1]); a.z = Number(c[2])
  }
}

function atheriaIntroLancer(p, raison) {
  if (!INTRO_VIDEO.attente[p.username]) return
  delete INTRO_VIDEO.attente[p.username]
  delete INTRO_VIDEO.lancee[p.username]
  delete INTRO_VIDEO.ouverte[p.username]
  p.persistentData.putBoolean('atheria_intro_lancee', true)
  p.addTag('atheria_intro_vue') // lu par le mod atheria_accueil : plus de vidéo à attendre aux connexions suivantes
  p.server.runCommandSilent('scoreboard players set ' + p.username + ' atheria_intro_reprise 0')
  console.info('[Atheria intro] ' + p.username + ' : partie en direct (' + raison + ')')
  // Mika 5/12 : « le zoom d'arrivée façon GTA, ce sera pour toutes les prochaines connexions ; là les paupières sont
  // plus importantes, c'est la découverte du monde ». Après la vidéo : plus de zoom, écran noir (tenu par le mod
  // atheria_accueil) puis les yeux s'ouvrent dans la case 0. Le joueur reste protégé le temps du réveil et du plan
  // vers le chien (5,5 s + 3,4 s).
  if (typeof atheriaCineProteger == 'function') atheriaCineProteger(p, 12)
  atheriaIntroPlacer(p)
  // didacticiel (atheria_didacticiel.js) : les bannières attendent la fin du réveil (6 s) + 20 s
  p.persistentData.putLong('atheria_dida_depuis', Date.now() + 6000)
  // réveil dans la case 0 et chien du hameau (atheria_accueil.js), après le zoom
  if (typeof atheriaAccueilReveil == 'function') atheriaAccueilReveil(p, 2) // 2 ticks : le client a la position de la case avant le noir
}

PlayerEvents.loggedIn(event => {
  var p = event.player
  // serveur seulement : en solo la carte est générée normalement, pas de hameau
  if (!/DedicatedServer/.test('' + p.server)) return
  if (p.persistentData.getBoolean('atheria_intro_lancee')) { p.addTag('atheria_intro_vue'); return }
  // ouverture du jour 1 (atheria_ouverture.js) : le joueur attend dans une cabane, la vidéo de Mika remplace l'intro
  if (typeof atheriaOuvertureRetient == 'function' && atheriaOuvertureRetient(p)) return
  // Mika 2/12 : 1re fois non passable (firstJoin) ; si le joueur a été coupé pendant la vidéo,
  // elle repart à la reconnexion, passable avec la mention « Échap » (condition scoreboard atheria_intro_reprise : le nom du fichier = nom de l objectif).
  // Une fois finie (ou passée), plus jamais d'intro aux connexions suivantes.
  p.server.runCommandSilent('scoreboard objectives add atheria_intro_reprise dummy')
  var reprise = p.persistentData.getBoolean('atheria_intro_commencee')
  p.persistentData.putBoolean('atheria_intro_commencee', true)
  // Conditional Videos ne réagit qu'à un CHANGEMENT de score après la connexion (état relevé à l'arrivée sans
  // déclencher, test 02/12) : 0 à la connexion, puis 1 quand le client est prêt.
  // Mika 3/12 : la vidéo partait pendant que le jeu finissait de charger (JEI, MTS, Distant Horizons) et saccadait.
  // Le mod atheria_accueil garde l'écran de chargement jusqu'à ce que le jeu tourne sans à-coup, puis pose le tag
  // atheria_monde_pret : c'est là qu'on lance la vidéo (1re fois : atheria_intro_premiere, non passable ;
  // reprise après une coupure : atheria_intro_reprise, passable). Sans signal au bout de 80 s, on la lance quand même.
  // firstJoin.json est désactivé.
  p.server.runCommandSilent('scoreboard objectives add atheria_intro_premiere dummy')
  p.server.runCommandSilent('scoreboard players set ' + p.username + ' atheria_intro_reprise 0')
  p.server.runCommandSilent('scoreboard players set ' + p.username + ' atheria_intro_premiere 0')
  INTRO_VIDEO.video[p.username] = { depuis: Date.now(), objectif: reprise ? 'atheria_intro_reprise' : 'atheria_intro_premiere' }
  INTRO_VIDEO.attente[p.username] = Date.now()
  atheriaIntroPlacer(p)
  // invulnérable pendant la vidéo, même hors du hameau (atheria_cinematiques_protection.js)
  if (typeof atheriaCineProteger == 'function') atheriaCineProteger(p, INTRO_VIDEO.maxMs / 1000)
})

PlayerEvents.loggedOut(event => {
  var p = event.player
  delete INTRO_VIDEO.attente[p.username]
  delete INTRO_VIDEO.video[p.username]
  delete INTRO_VIDEO.lancee[p.username]
  delete INTRO_VIDEO.ouverte[p.username]
  p.removeTag('atheria_monde_pret')
  p.server.runCommandSilent('scoreboard players set ' + p.username + ' atheria_intro_reprise 0')
  p.server.runCommandSilent('scoreboard players set ' + p.username + ' atheria_intro_premiere 0')
})

// Audit 4/12 (D11) : au banc, un écran vidéo s'est ouvert et fermé avant que le serveur lance l'intro ; le client a dit
// « vidéo finie », la partie en direct est partie à 16 s, puis la vidéo est arrivée par-dessus à 40 s (sans signal
// « monde prêt »). Désormais : « finie » ne compte qu'une fois la vidéo lancée par le serveur ; un écran vidéo ouvert
// avant compte comme lancé (pas de seconde vidéo) ; la fermeture de l'écran vidéo lance la partie en direct ; et si
// aucun écran vidéo ne s'ouvre dans les 30 s après le lancement (lecteur absent), la partie en direct part quand même.
NetworkEvents.dataReceived('atheria_video_finie', event => {
  var p = event.player
  if (INTRO_VIDEO.video[p.username]) { console.info('[Atheria intro] ' + p.username + ' : « vidéo finie » ignoré (vidéo pas encore lancée)'); return }
  atheriaIntroLancer(p, 'vidéo finie')
})
NetworkEvents.dataReceived('atheria_video_ouverte', event => {
  var n = event.player.username
  if (!INTRO_VIDEO.attente[n]) return
  INTRO_VIDEO.ouverte[n] = true
  if (INTRO_VIDEO.video[n]) { delete INTRO_VIDEO.video[n]; INTRO_VIDEO.lancee[n] = Date.now(); console.info('[Atheria intro] ' + n + ' : écran vidéo ouvert par le client') }
})
NetworkEvents.dataReceived('atheria_video_fermee', event => {
  var p = event.player
  if (INTRO_VIDEO.attente[p.username] && INTRO_VIDEO.lancee[p.username] && INTRO_VIDEO.ouverte[p.username]) atheriaIntroLancer(p, 'écran vidéo fermé')
})
// signal « monde prêt » de secours envoyé par client_scripts/atheria_intro_video.js (si atheria_accueil ne l'a pas envoyé)
NetworkEvents.dataReceived('atheria_monde_pret', event => {
  if (!event.player.tags.contains('atheria_monde_pret')) event.player.addTag('atheria_monde_pret')
})

ServerEvents.tick(event => {
  // lancement de la vidéo quand le client est prêt (vérifié toutes les 5 ticks)
  if (event.server.tickCount % 5 == 0) {
    Object.keys(INTRO_VIDEO.video).forEach(n => {
      var p = event.server.playerList.getPlayerByName(n)
      var v = INTRO_VIDEO.video[n]
      if (!p) { delete INTRO_VIDEO.video[n]; return }
      var pret = p.tags.contains('atheria_monde_pret')
      if (!pret && Date.now() - v.depuis < INTRO_VIDEO.signalMaxMs) return
      delete INTRO_VIDEO.video[n]
      console.info('[Atheria intro] ' + n + ' : vidéo lancée (' + (pret ? 'client prêt' : 'sans signal du client') + ', ' + Math.round((Date.now() - v.depuis) / 1000) + ' s)')
      event.server.runCommandSilent('scoreboard players set ' + n + ' ' + v.objectif + ' 1')
      INTRO_VIDEO.lancee[n] = Date.now()
    })
  }
  var noms = Object.keys(INTRO_VIDEO.attente)
  if (!noms.length || event.server.tickCount % 20) return
  noms.forEach(n => {
    var p = event.server.playerList.getPlayerByName(n)
    if (!p) { delete INTRO_VIDEO.attente[n]; return }
    if (Date.now() - INTRO_VIDEO.attente[n] > INTRO_VIDEO.maxMs) atheriaIntroLancer(p, 'délai maximum')
    else if (INTRO_VIDEO.lancee[n] && !INTRO_VIDEO.ouverte[n] && Date.now() - INTRO_VIDEO.lancee[n] > INTRO_VIDEO.absenteMs) atheriaIntroLancer(p, 'aucun écran vidéo')
  })
})
