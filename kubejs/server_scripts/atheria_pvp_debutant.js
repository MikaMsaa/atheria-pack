// Atheria - protection des nouveaux arrivants (Mika 27/11, lot gameplay 1) : pas de PvP pendant les premières heures
// de jeu d'un joueur, ensuite chacun se débrouille. Mika 23/12 : « le PvP sera actif après 3h au lieu de 5 ».
// La durée est PVP_DEBUT.heures ; la leçon « Les autres survivants » (atheria_didacticiel.js) et l'aide de /test la citent en dur.
// Le temps compté est le temps de jeu réel sur le serveur (statistique « temps de jeu »), pas le temps écoulé depuis la
// première connexion. Le jour de l'ouverture, l'attente dans les cases avant le lancement ne compte pas (23/12) : avec
// 3 h, un joueur arrivé 45 minutes en avance aurait perdu sa protection pendant l'attaque de Longoni.
// La protection marche dans les deux sens : un nouveau ne peut pas être blessé par un joueur, et il ne peut blesser
// personne, pour qu'on ne s'en serve pas comme d'un bouclier. Balles, flèches et explosions allumées par un joueur comptent.
var PVP_DEBUT = { heures: 3, rappelMs: 4000, rappels: {} }

function atheriaTempsJeuTicks(p) {
  try {
    return p.stats.getPlayTime()
  } catch (e) {
    return 0
  }
}

// le compte à rebours de l'attaque de Longoni est parti, ou l'attaque a eu lieu (état tenu par atheria_live_siege.js)
function atheriaPvpCompteParti(server) {
  if (typeof siegeMeta !== 'function') return false
  var m = siegeMeta(server)
  return !!(m.fin || m.joue)
}

// minutes de protection restantes (0 = plus protégé)
function atheriaPvpProtectionMin(p) {
  if (!p || !p.isPlayer()) return 0
  // essais des testeurs (/test pvp) : protection forcée jusqu'à une heure donnée, ou retirée
  var force = p.persistentData.getLong('atheria_pvp_test')
  if (force == -1) return 0
  if (force > 0) { if (Date.now() < force) return Math.ceil((force - Date.now()) / 60000); p.persistentData.remove('atheria_pvp_test') }
  // l'attente est comptée par paquets de 200 ticks : sans le plancher à 0, un joueur encore dans sa case lisait « 3 h 01 »
  var restant = PVP_DEBUT.heures * 72000 - Math.max(0, atheriaTempsJeuTicks(p) - p.persistentData.getInt('atheria_pvp_attente'))
  return restant > 0 ? Math.ceil(restant / 1200) : 0
}

function atheriaPvpDuree(min) {
  var h = Math.floor(min / 60), m = min % 60
  return h > 0 ? h + ' h ' + (m < 10 ? '0' : '') + m : m + ' min'
}

function atheriaPvpRappel(p, texte) {
  // Pendant l'attaque de Longoni, tout le monde tire côte à côte et tout le monde est encore protégé : chaque balle perdue
  // sur un voisin affichait ce rappel à la place de la ligne de l'attaque (infectés abattus, mission). Le coup reste annulé.
  if (typeof atheriaSiegeEnCours === 'function' && atheriaSiegeEnCours()) return
  // De même pour un équipier du rallye : deux voitures qui se touchent sont des coups entre joueurs, et le rappel couvrait la ligne de la course.
  if (typeof RAL === 'object' && RAL.on && typeof ralDe === 'function' && ralDe(p.username)) return
  var maintenant = Date.now(), avant = PVP_DEBUT.rappels[p.username] || 0
  if (maintenant - avant < PVP_DEBUT.rappelMs) return
  PVP_DEBUT.rappels[p.username] = maintenant
  atheriaHudAction(p, 'minecraft:shield', texte, 'ambre')
}

// vrai si ce coup entre deux joueurs doit être annulé (l'un des deux est encore protégé)
function atheriaPvpBloque(victime, auteur) {
  if (victime == null || auteur == null || !victime.isPlayer() || !auteur.isPlayer() || auteur == victime) return false
  if (('' + victime.level.dimension) === 'atheria_arene:arene') return false   // arène du tournoi : PvP pour tous, protection mise en pause
  // soirée « convoi de la PAF » : qui porte une caisse renonce à sa protection tant qu'il la porte
  if (victime.tags.contains('atheria_caisse_portee')) return atheriaPvpProtectionMin(auteur) > 0
  // nuit du CHM : deux joueurs qui ont pris un camp se battent, protégés ou non (le camp et l'alliance restent épargnés par la soirée)
  if (typeof atheriaChmCombat === 'function' && atheriaChmCombat(victime, auteur)) return false
  return atheriaPvpProtectionMin(victime) > 0 || atheriaPvpProtectionMin(auteur) > 0
}

NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  var victime = event.getEntity()
  if (!victime.isPlayer() || victime.level.isClientSide()) return
  var auteur = event.getSource().actual
  if (!atheriaPvpBloque(victime, auteur)) return
  event.setCanceled(true)
  var mv = atheriaPvpProtectionMin(victime), ma = atheriaPvpProtectionMin(auteur)
  if (ma > 0) atheriaPvpRappel(auteur, 'Tu es encore protégé pendant ' + atheriaPvpDuree(ma) + ' : pas de combat entre joueurs.')
  else atheriaPvpRappel(auteur, victime.username + ' vient d\'arriver : protégé encore ' + atheriaPvpDuree(mv) + '.')
})

// à la connexion : rappel du temps restant ; une fois la protection finie, une bannière l'annonce (une seule fois)
PlayerEvents.loggedIn(event => {
  var p = event.player
  var min = atheriaPvpProtectionMin(p)
  // 1re session : rien à la connexion (vidéo, réveil, chien… déjà beaucoup) ; c'est la leçon « joueurs » du didacticiel
  // qui l'explique après 4 minutes de jeu (audit 4/12, D04). Les connexions suivantes gardent le rappel.
  if (!p.persistentData.getBoolean('atheria_dida_joueurs')) return
  if (min > 0) event.server.scheduleInTicks(200, () => {
    atheriaHudAction(p, 'minecraft:shield', 'Nouvel arrivant : aucun joueur ne peut te blesser pendant encore ' + atheriaPvpDuree(min) + ' de jeu.', 'vert')
  })
})

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 200) return
  server.players.forEach(p => {
    // retenu dans sa case le jour de l'ouverture : ces 200 ticks ne consomment pas sa protection. Mika 23/12 : les 3 heures
    // partent avec le compte à rebours de l'attaque (préparation et attaque comprises) : plus de pause une fois qu'il est lancé
    if (p.tags.contains('atheria_ouverture_retenu') && !atheriaPvpCompteParti(server)) p.persistentData.putInt('atheria_pvp_attente', p.persistentData.getInt('atheria_pvp_attente') + 200)
    if (p.persistentData.getBoolean('atheria_pvp_libre')) return
    var min = atheriaPvpProtectionMin(p)
    // 25/12 : prévenu 15 minutes avant, le temps de rentrer ou de rejoindre une alliance (la fin tombait sans préavis, en pleine route)
    if (min > 0 && min <= 15 && !p.persistentData.getBoolean('atheria_pvp_avis')) {
      p.persistentData.putBoolean('atheria_pvp_avis', true)
      atheriaHudAction(p, 'minecraft:shield', 'Ta protection de nouvel arrivant finit dans ' + min + ' minutes de jeu : ensuite, les autres joueurs pourront t\'attaquer.', 'ambre')
    }
    if (min > 0) return
    p.persistentData.putBoolean('atheria_pvp_libre', true)
    atheriaHudBanniere(p, 'danger', 'Fin de la protection', 'Les autres survivants', 'Tes ' + PVP_DEBUT.heures + ' premières heures sont passées. À partir de maintenant, les autres joueurs peuvent t\'attaquer, et toi aussi.')
  })
})
