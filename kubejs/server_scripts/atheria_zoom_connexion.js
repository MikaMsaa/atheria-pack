// Atheria : léger zoom sur le joueur à chaque connexion (Mika 02/12 : « à chaque connexion ce léger zoom comme sur
// le hameau, centré sur le joueur, avant de lui laisser les commandes ; la caméra s'adapte à son environnement ;
// surtout que ça ne gêne pas le joueur et que ce ne soit pas trop long »).
//
// Déroulé (3 s, passable en maintenant Espace comme les autres cinématiques) : la caméra part à ~3 blocs devant le
// joueur, de trois quarts, un peu au-dessus, et s'approche doucement de son visage, puis fondu au noir et il a la main.
// Côté choisi selon l'endroit : 10 directions essayées (devant de trois quarts d'abord) ; on garde la première dont tout
// le trajet reste dans l'air et voit la tête du joueur (murs, plafonds, feuillages, eau évités). Rien de libre (couloir,
// grotte étroite, véhicule) : pas de zoom, le joueur a la main tout de suite.
// Jamais : à la toute première connexion (l'intro vidéo et le hameau la remplacent), en véhicule, dans l'eau, en l'air,
// avec un monstre à moins de 12 blocs, ou si le joueur a déjà eu ce zoom il y a moins de 3 min (reconnexions en série).
// Le zoom attend que l'arrivée protégée (atheria_arrivee.js) ait libéré le joueur : le terrain est chargé et la une
// du journal est fermée. Pas de zoom pour un retour sans abri (déconnexion en plein combat, chute, lave).
// Joueur invulnérable pendant le film + 3 s (atheria_cinematiques_protection.js). Essai : /test zoom.
var ZOOM = {
  Donnees: Java.loadClass('fr.atheria.recit.Donnees'),
  Cine: Java.loadClass('fr.atheria.recit.Donnees$Cinematique'),
  Protection: Java.loadClass('fr.atheria.recit.Protection'),
  JsonParser: Java.loadClass('com.google.gson.JsonParser'),
  AABB: Java.loadClass('net.minecraft.world.phys.AABB'),
  Monstre: Java.loadClass('net.minecraft.world.entity.monster.Monster'),
  TETE: 1.55, DUREE: 3, PAUSE_MS: 180000, ATTENTE_MAX_MS: 200000,
  attente: {}, // nom -> heure de connexion
  libere: {}
}

function zoomDispo(p) {
  if (!p.isAlive() || p.isSpectator() || p.isSleeping()) return 'occupé'
  if (ZOOM.Protection.protege(p)) return 'déjà dans une cinématique'
  if (p.isPassenger() || p.isFallFlying() || p.isInWater() || !p.onGround()) return 'en mouvement'
  var b = p.getBoundingBox().inflate(12)
  if (!p.level.getEntitiesOfClass(ZOOM.Monstre, b).isEmpty()) return 'monstre proche'
  return null
}

function zoomScenario(p) {
  var level = p.level, P = [p.x, p.y, p.z]
  var T = [P[0], P[1] + ZOOM.TETE, P[2]]
  var rel = v => [lcR(v[0] - P[0]), lcR(v[1] - P[1]), lcR(v[2] - P[2])]
  var lacet = lcRegard(p)[0] * Math.PI / 180
  var essais = [35, -35, 60, -60, 0, 90, -90, 135, -135, 180]
  for (var i = 0; i < essais.length; i++) {
    var a = lacet + essais[i] * Math.PI / 180
    var d = [-Math.sin(a), 0, Math.cos(a)]
    var S = lcAdd(T, d, 3.2); S[1] += 1.0
    var M = lcAdd(T, d, 2.2); M[1] += 0.55
    var E = lcAdd(T, d, 1.3); E[1] += 0.2
    if (!lcChemin(level, [S, M, E])) continue
    // la tête reste visible depuis la fin du trajet (on s'arrête à 0,5 bloc de la tête : son propre bloc ne compte pas)
    var dx = T[0] - E[0], dy = T[1] - E[1], dz = T[2] - E[2], l = Math.sqrt(dx * dx + dy * dy + dz * dz)
    var V = [T[0] - dx / l * 0.5, T[1] - dy / l * 0.5, T[2] - dz / l * 0.5]
    if (!lcTrajet(level, E, V)) continue
    return {
      _aide: 'Zoom de connexion calculé par kubejs/server_scripts/atheria_zoom_connexion.js pour ' + p.username,
      // entree 0,8 s : l'image de jeu s'assombrit doucement (Récit 1.1) au lieu de passer au noir d'un coup
      passable: 'toujours', origine: [P[0], P[1], P[2]],   // point exact du calcul (11/12 : 'joueur' décalait le plan si le joueur bougeait) attente: 0, entree: 0.8, bandes: true, debut_noir: true, eviter_sol: false, montrer_joueur: true,
      plans: [{ duree: ZOOM.DUREE, doux: true, regard: [0, ZOOM.TETE, 0], points: [{ pos: rel(S) }, { pos: rel(M) }, { pos: rel(E) }] }],
      evenements: [{ t: 0, fondu: 'ouverture', duree: 0.8 }, { t: lcR(ZOOM.DUREE - 0.45), fondu: 'fermeture', duree: 0.45 }]
    }
  }
  return null
}

function atheriaZoomConnexion(p) {
  if (typeof atheriaSiegeEnCours === 'function' && atheriaSiegeEnCours()) return false   // pas de zoom pendant l'attaque de Longoni
  if (typeof atheriaChmPris === 'function' && atheriaChmPris(p)) return false   // ni pendant la nuit du CHM, sur son terrain
  var s = zoomScenario(p)
  if (!s) { console.info('[Atheria zoom] ' + p.username + ' : pas de place pour la caméra, pas de zoom'); return false }
  var json = JSON.stringify(s), nom = 'zoom_' + ('' + p.username).toLowerCase()
  ZOOM.Donnees.CINEMATIQUES.put(nom, new ZOOM.Cine(json, ZOOM.DUREE, 'toujours', ZOOM.JsonParser.parseString(json).getAsJsonObject()))
  if (!ZOOM.Protection.lancerCinematique(p, nom)) return false
  if (typeof atheriaCineProteger == 'function') atheriaCineProteger(p, 1)
  p.persistentData.putLong('atheria_zoom_dernier', Date.now())
  return true
}

PlayerEvents.loggedIn(event => {
  var p = event.player
  if (p.isSpectator() || p.isCreative()) return
  // 1re connexion sur le serveur : l'intro (vidéo + hameau) fait déjà ce zoom
  if (/DedicatedServer/.test('' + p.server) && !p.persistentData.getBoolean('atheria_intro_lancee')) return
  // ouverture du jour J : pas de zoom pour un joueur retenu dans sa case (atheria_ouverture.js)
  if (typeof atheriaOuvertureRetient == 'function' && atheriaOuvertureRetient(p)) return
  var dernier = p.persistentData.getLong('atheria_zoom_dernier')
  if (dernier > 0 && Date.now() - dernier < ZOOM.PAUSE_MS) return
  ZOOM.attente[p.username] = Date.now()
})

PlayerEvents.loggedOut(event => { delete ZOOM.attente[event.player.username] })

ServerEvents.tick(event => {
  var noms = Object.keys(ZOOM.attente)
  if (!noms.length || event.server.tickCount % 5) return
  noms.forEach(n => {
    var p = event.server.playerList.getPlayerByName(n)
    if (!p || Date.now() - ZOOM.attente[n] > ZOOM.ATTENTE_MAX_MS) { delete ZOOM.attente[n]; return }
    if (typeof ARRIVEE == 'object' && ARRIVEE.attente[n]) return // terrain pas encore chargé chez lui
    if (('' + p.level.dimension) === 'atheria_arene:arene') { delete ZOOM.attente[n]; return } // tournoi : jamais de caméra en plein jeu
    // retour sans abri (déconnexion en plein combat, chute, lave...) : pas de zoom, il garde la main
    if (typeof ARRIVEE == 'object' && ARRIVEE.expose && ARRIVEE.expose[n]) { delete ZOOM.attente[n]; console.info('[Atheria zoom] ' + n + ' : pas de zoom (retour sans abri)'); return }
    try {
      var r = zoomDispo(p)
      // juste après la connexion le client n'a pas encore renvoyé « au sol » (test 02/12) : on réessaie 3 s
      if (r == 'en mouvement' && !ZOOM.libere[n]) ZOOM.libere[n] = Date.now()
      if (r == 'en mouvement' && Date.now() - ZOOM.libere[n] < 3000) return
      delete ZOOM.attente[n]; delete ZOOM.libere[n]
      if (r) { console.info('[Atheria zoom] ' + n + ' : pas de zoom (' + r + ')'); return }
      atheriaZoomConnexion(p)
    } catch (e) { console.error('[Atheria zoom] ' + n + ' : ' + e) }
  })
})
