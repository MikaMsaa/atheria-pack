// Atheria - didacticiel, temps 1 : les mécaniques s'expliquent la première fois qu'on les rencontre (Mika 24/11).
// Remplace les cartes de la cinématique d'arrivée (soif, blessures, bruit, nuit, cendres) : une bannière à l'écran
// (mod atheria_hud, file d'attente, jamais deux à la fois), une seule fois par joueur, au bon moment :
//  soif      : à côté de l'eau ou dans l'eau, sinon après 8 minutes de jeu ;
//  blessures : premier dégât reçu ;
//  bruit     : premier coup de feu ;
//  air       : première entrée dans la zone contaminée ;
//  nuit      : première tombée de la nuit ;
//  cendres   : première tempête de cendres passée dehors ;
//  joueurs   : protection contre les autres joueurs (3 h, PVP_DEBUT.heures dans atheria_pvp_debutant.js), après 4 minutes de jeu ;
//  radio     : la radio de l'île commence à lui parler (Longoni trouvée ou 40 min de jeu, atheria_progressif.js).
// Découverte progressive (Mika 2/12) : pendant la première heure, deux leçons sont espacées d'au moins 2 minutes.
// Rien ne s'affiche pendant l'arrivée protégée, la vidéo et la cinématique d'intro, ni dans les 20 s qui suivent.
var DIDA = {
  periode: 40,          // contrôle toutes les 2 s
  pauseSec: 20,         // écart minimum entre deux bannières du didacticiel
  pauseDebutantSec: 120, // première heure de jeu : une seule nouveauté toutes les 2 minutes
  soifSec: 480,
  joueursSec: 240,       // audit 4/12 (D04) : la protection des premières heures devient une leçon à 4 min au lieu d'un message dès la 1re connexion
  textes: {
    soif: ['La soif', 'L\'eau des rivières rend malade : remplis une bouteille, puis fais-la bouillir sur un feu de camp avant de la boire.'],
    blessures: ['Les blessures', 'Chaque partie du corps se soigne à part. Bandages et attelles : clic droit, puis choisis la partie. [[keybinds.show_wounds]] montre tes blessures. Tête ou torse à 0 : tu tombes à terre, un autre joueur peut te relever.'],
    bruit: ['Le bruit', 'Un coup de feu s\'entend de loin et attire les infectés. Le couteau, lui, est silencieux.'],
    radio: ['Hodina FM', 'Les nouvelles de l\'île arrivent maintenant à droite de l\'écran : largages, primes, contrats. Rien à faire, écoute.'],
    air: ['L\'air contaminé', 'Ici, l\'air empoisonne. Un masque avec un filtre te laisse respirer, le temps que le filtre tienne.'],
    nuit: ['La nuit', 'Les infectés sortent. Dormir ne fait plus passer la nuit, mais ça soigne : trouve un abri sûr.'],
    cendres: ['Les cendres', 'Le ciel vire au gris : l\'air du dehors devient toxique. Abrite-toi ou porte un masque avec un filtre.'],
    joueurs: ['Les autres survivants', 'Pendant tes 3 premières heures de jeu, aucun joueur ne peut te blesser, et toi non plus tu ne peux pas les attaquer.']
  },
  dernier: {}
}

function atheriaDidaPret(p) {
  // pendant l'attaque de Longoni (atheria_live_siege.js) une seule voix parle : celle de l'attaque
  if (typeof atheriaSiegeEnCours === 'function' && atheriaSiegeEnCours()) return false
  if (typeof atheriaChmPris === 'function' && atheriaChmPris(p)) return false   // ni pendant la nuit du CHM, sur son terrain
  // ni du feu vert au podium du rallye : une leçon tombait en pleine course. Au paddock elles passent, on y attend
  if (typeof atheriaRallyePris === 'function' && RAL.phase != 'paddock' && atheriaRallyePris(p)) return false
  if (typeof ARRIVEE !== 'undefined' && ARRIVEE.attente[p.username]) return false
  if (typeof INTRO_VIDEO !== 'undefined' && INTRO_VIDEO.attente[p.username]) return false
  var depuis = p.persistentData.getLong('atheria_dida_depuis')
  return depuis > 0 && Date.now() - depuis > DIDA.pauseSec * 1000
}

// Montre la bannière une seule fois ; renvoie false si le moment ne s'y prête pas (réessayé plus tard)
function atheriaDida(p, id) {
  var cle = 'atheria_dida_' + id
  if (p.persistentData.getBoolean(cle)) return true
  if (!atheriaDidaPret(p)) return false
  // premiers pas (revue du prologue 11/12) : rien que les leçons de danger tant que le carnet n'est pas lu
  if (id !== 'blessures' && id !== 'air' && id !== 'cendres' && typeof ppasEnCours === 'function' && ppasEnCours(p)) return false
  var d = DIDA.dernier[p.username]
  var pause = typeof atheriaProgDebutant === 'function' && atheriaProgDebutant(p) ? DIDA.pauseDebutantSec : DIDA.pauseSec
  if (d && Date.now() - d < pause * 1000) return false
  DIDA.dernier[p.username] = Date.now()
  p.persistentData.putBoolean(cle, true)
  atheriaHudBanniere(p, 'astuce', 'Astuce', DIDA.textes[id][0], DIDA.textes[id][1])
  console.info('[Atheria didacticiel] ' + p.username + ' : ' + id)
  return true
}

// Événements ponctuels (dégât, tir) : notés tout de suite, montrés au prochain contrôle s'il est trop tôt
function atheriaDidaPlus(p, id) {
  if (p.persistentData.getBoolean('atheria_dida_' + id)) return
  p.persistentData.putBoolean('atheria_dida_attente_' + id, true)
}

function atheriaDidaEau(p) {
  if (p.isInWater()) return true
  var lv = p.level, x = Math.floor(p.x), y = Math.floor(p.y), z = Math.floor(p.z)
  for (var dx = -2; dx <= 2; dx++) for (var dz = -2; dz <= 2; dz++) for (var dy = -1; dy <= 0; dy++) {
    if (('' + lv.getBlock(x + dx, y + dy, z + dz).id) === 'minecraft:water') return true
  }
  return false
}

// La cinématique d'arrivée (ou une connexion normale) démarre le compteur
PlayerEvents.loggedIn(event => {
  var p = event.player
  if (!p.persistentData.getLong('atheria_dida_depuis')) p.persistentData.putLong('atheria_dida_depuis', Date.now() + 40000)
})

NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  try {
    var v = event.getEntity()
    if (v.level.isClientSide() || !v.isPlayer() || event.getAmount() <= 0) return
    atheriaDidaPlus(v, 'blessures')
  } catch (e) {
    console.error('[Atheria didacticiel] ' + e)
  }
})

NativeEvents.onEvent('com.tacz.guns.api.event.common.GunFireEvent', event => {
  try {
    var t = event.getShooter()
    if (t == null || t.level.isClientSide() || !t.isPlayer()) return
    atheriaDidaPlus(t, 'bruit')
  } catch (e) {
    console.error('[Atheria didacticiel] ' + e)
  }
})

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % DIDA.periode) return
  var tempete = server.persistentData.getLong('atheria_tempete_fin') > Date.now()
  server.players.forEach(p => {
    try {
      if (p.isSpectator() || p.isCreative()) return
      var data = p.persistentData
      // bêta 6/12 (n°5 « pourquoi j'ai froid ») : le givre à l'écran s'explique, 2 fois max, 10 min d'écart
      if (p.getTicksFrozen() > 60 && data.getInt('atheria_froid_vus') < 2 && Date.now() > data.getLong('atheria_froid_prochain')) {
        data.putInt('atheria_froid_vus', data.getInt('atheria_froid_vus') + 1)
        data.putLong('atheria_froid_prochain', Date.now() + 600000)
        atheriaHudBanniere(p, 'astuce', 'Astuce', 'Le froid', 'Tu gèles : de la neige poudreuse ou un infecté du froid est tout près. Éloigne-toi, le givre part tout seul.')
      }
      if (data.getBoolean('atheria_dida_fini')) return
      if (!atheriaDidaPret(p)) return
      var sec = data.getInt('atheria_dida_sec') + DIDA.periode / 20
      data.putInt('atheria_dida_sec', sec)
      Object.keys(DIDA.textes).forEach(id => {
        if (data.getBoolean('atheria_dida_attente_' + id) && atheriaDida(p, id)) data.remove('atheria_dida_attente_' + id)
      })
      if (!data.getBoolean('atheria_dida_soif') && (sec >= DIDA.soifSec || atheriaDidaEau(p))) atheriaDida(p, 'soif')
      if (!data.getBoolean('atheria_dida_air') && airBiome(p)) atheriaDida(p, 'air')
      if (!data.getBoolean('atheria_dida_joueurs') && sec >= DIDA.joueursSec) atheriaDida(p, 'joueurs')
      var heure = ('' + p.level.dimension) === 'minecraft:overworld' ? p.level.getDayTime() % 24000 : 0
      if (!data.getBoolean('atheria_dida_nuit') && heure >= 12600 && heure < 22000) atheriaDida(p, 'nuit')
      if (!data.getBoolean('atheria_dida_cendres') && tempete && atheriaTempeteDehors(p)) atheriaDida(p, 'cendres')
      var tous = true
      Object.keys(DIDA.textes).forEach(id => { if (!data.getBoolean('atheria_dida_' + id)) tous = false })
      if (tous) data.putBoolean('atheria_dida_fini', true)
    } catch (e) {
      console.error('[Atheria didacticiel] ' + e)
    }
  })
})
