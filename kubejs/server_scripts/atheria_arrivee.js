// Atheria - arrivée protégée (Mika 22/11 : « ils apparaissent, tombent dans le vide puis se font kick »).
// Sur une connexion lente, le joueur existe sur le serveur avant que son PC ait reçu le sol autour de lui :
// il tombe, prend des dégâts ou se fait tuer avant même de voir la carte.
// À chaque connexion, le joueur est donc tenu en place, sans gravité et sans dégâts, jusqu'à ce que son client
// confirme que le terrain autour de lui est chargé et affiché (client_scripts/atheria_arrivee.js),
// ou au plus 3 minutes. Rien ne change pour un joueur dont le PC charge vite : il est libéré en une seconde ou deux.
//
// Le journal à la connexion (Mika 18/12 : « le journal Mayotte Dernière devrait apparaitre à l'écran et le joueur
// choisi de le fermer en se connectant ; durant la connexion, le joueur est invulnérable pendant un moment pour
// éviter qu'il se fasse spawn kill, mais trouve un équilibre pour que les joueurs ne puissent pas abuser ») :
//  1. Terrain chargé : si le joueur revient après 20 min ou plus (atheria_absence.js), la une s'ouvre tout de suite.
//     Tant qu'elle est ouverte il reste tenu : immobile, intouchable, ignoré des monstres, et lui-même ne peut rien
//     faire. Il la ferme quand il veut ; elle se referme seule au bout de 60 s.
//  2. Journal fermé (ou pas de journal, retour après 5 min ou plus) : 5 s à l'abri pour regarder autour de soi.
//     Les monstres ne le prennent pas pour cible pendant ces 5 s. S'il frappe ou tire, son coup ne porte pas et
//     l'abri s'arrête aussitôt. Le zoom de connexion (atheria_zoom_connexion.js) suit et prolonge l'abri (film + 3 s,
//     soit 9 à 13 s mesurées après la fermeture de la une) : la même règle vaut jusqu'au bout.
// Ce qui empêche d'en abuser :
//  - reconnexion à moins de 5 min : aucun abri, seulement le temps de charger le terrain ;
//  - déconnexion en plein combat (coup reçu ou donné contre un joueur ou un monstre dans les 15 s, ou monstre à
//    ses trousses à moins de 8 blocs) : au retour dans la demi-heure, aucun abri, pas de zoom, et le journal attend
//    20 s de calme pour s'ouvrir, sans protection ;
//  - connexion en pleine chute, dans la lave, en feu ou en train de se noyer : pareil, et la hauteur de chute déjà
//    faite est rendue telle quelle (se déconnecter ne sauve plus d'une chute) ;
//  - un joueur tenu ne peut ni frapper ni tirer.
var ARRIVEE = {
  maxMs: 180000, attente: {},
  journalMaxMs: 60000,        // la une se referme seule
  graceMs: 5000,              // abri après la une ou après le chargement
  graceAbsenceMs: 5 * 60000,  // pas d'abri pour un retour plus rapide
  combatMs: 15000,            // « en plein combat » à la déconnexion
  combatOubliMs: 30 * 60000,  // au-delà, une déconnexion en combat ne compte plus
  calmeMs: 20000, differeMaxMs: 10 * 60000,
  coup: {},     // nom -> heure du dernier coup reçu ou donné (joueur ou monstre)
  grace: {},    // nom -> heure de fin de l'abri
  expose: {},   // nom -> 'combat' ou 'danger' : connexion sans abri (lu par atheria_zoom_connexion.js)
  differe: {},  // nom -> { une, depuis } : journal gardé pour un moment calme
  Monstre: Java.loadClass('net.minecraft.world.entity.monster.Monster')
}

function atheriaArriveeLiberer(p, raison) {
  var nom = '' + p.username, a = ARRIVEE.attente[nom]
  if (!a) return
  delete ARRIVEE.attente[nom]
  p.setNoGravity(false)
  if (a.abri && !a.expose) {
    ARRIVEE.grace[nom] = Date.now() + ARRIVEE.graceMs
    if (typeof atheriaCineProteger == 'function') atheriaCineProteger(p, ARRIVEE.graceMs / 1000)
    // au hameau et dans Longoni le joueur ne risque déjà rien : la ligne n'apprenait rien, et chez le nouveau venu elle
    // se dessinait par-dessus le texte de la carte de chapitre (vu par le fil des menus le 25/12)
    if (!(typeof atheriaZoneInvulnerable === 'function' && atheriaZoneInvulnerable(p.level, p.x, p.z)))
      atheriaHudAction(p, 'minecraft:shield', 'À l\'abri quelques secondes, tant que tu n\'attaques pas', 'vert')
  }
  // une cinématique en cours garde son invulnérabilité (atheria_cinematiques_protection.js)
  p.setInvulnerable(a.invulnerable || (typeof atheriaCineProtege == 'function' && atheriaCineProtege(p)))
  // la chute commencée avant la déconnexion reprend là où elle en était ; sinon rien à payer pour le chargement
  p.fallDistance = a.expose ? a.chute : 0
  if (a.expose == 'combat') atheriaHudAction(p, 'minecraft:iron_sword', 'Déconnexion en plein combat : aucun abri au retour', 'rouge')
  console.info('[Atheria arrivée] ' + nom + ' libéré (' + raison + (a.expose ? ', sans abri : ' + a.expose : '') + ', ' + Math.round((Date.now() - a.depuis) / 100) / 10 + ' s)')
}

// Terrain chargé chez le joueur : la une du journal s'il y en a une, sinon il a la main
function atheriaArriveeTerrain(p, raison) {
  var nom = '' + p.username, a = ARRIVEE.attente[nom]
  if (!a) return
  if (a.phase != 'terrain') return
  var une = null
  // ouverture du jour J (atheria_ouverture.js) : pas de journal pour un joueur retenu dans sa case, il attend la vidéo
  var retenu = typeof atheriaOuvertureRetient == 'function' && atheriaOuvertureRetient(p)
  try { if (!retenu && typeof atheriaAbsenceUne == 'function') une = atheriaAbsenceUne(p.server, p) } catch (e) { console.warn('[Atheria arrivée] journal : ' + e) }
  var siege = typeof atheriaSiegeEnCours === 'function' && atheriaSiegeEnCours()
  if (une && (a.expose || siege)) { ARRIVEE.differe[nom] = { une: une, depuis: Date.now() }; une = null }
  if (!une) { atheriaArriveeLiberer(p, raison); return }
  a.phase = 'journal'
  a.journal = Date.now()
  // la page rappelle l'abri et le temps qui reste avant sa fermeture (HUD 1.1.25) ; pas le journal différé, lu sans abri
  une.abri = Math.round(ARRIVEE.journalMaxMs / 1000)
  atheriaHud(p, { t: 'ecran', genre: 'absence', json: JSON.stringify(une) })
  p.sendData('atheria_journal_ouvert', {})
}

function atheriaArriveeFinAbri(p, texte) {
  var nom = '' + p.username
  if (!ARRIVEE.grace[nom]) return
  delete ARRIVEE.grace[nom]
  // le drapeau tombe au tick suivant (atheria_cinematiques_protection.js), sauf si une cinématique Récit tourne
  p.persistentData.putLong('atheria_cine_jusqua', Date.now())
  if (texte) atheriaHudAction(p, 'minecraft:iron_sword', texte, 'ambre')
}

PlayerEvents.loggedIn(event => {
  var p = event.player, d = p.persistentData, nom = '' + p.username, now = Date.now()
  delete ARRIVEE.grace[nom]; delete ARRIVEE.expose[nom]; delete ARRIVEE.differe[nom]; delete ARRIVEE.coup[nom]
  if (p.isSpectator() || p.isCreative()) return
  var combat = d.getLong('atheria_arrivee_combat'), depart = d.getLong('atheria_absence_depart')
  var expose = ''
  if (combat > 0 && now - combat < ARRIVEE.combatOubliMs) expose = 'combat'
  else if (p.fallDistance > 3 || p.isInLava() || p.isOnFire() || p.getAirSupply() < p.getMaxAirSupply()) expose = 'danger'
  if (expose) ARRIVEE.expose[nom] = expose
  ARRIVEE.attente[nom] = {
    x: p.x, y: p.y, z: p.z, depuis: now, invulnerable: false, phase: 'terrain',
    chute: p.fallDistance, expose: expose, abri: depart > 0 && now - depart >= ARRIVEE.graceAbsenceMs
  }
  p.setNoGravity(true)
  p.setInvulnerable(true)
  p.setMotion(0, 0, 0)
})

PlayerEvents.loggedOut(event => {
  var p = event.player, d = p.persistentData, nom = '' + p.username, now = Date.now(), a = ARRIVEE.attente[nom]
  // parti en plein combat ? (lu à la prochaine connexion)
  var combat = now - (ARRIVEE.coup[nom] || 0) < ARRIVEE.combatMs
  // parti avant même d'avoir été libéré d'un retour sans abri : la marque reste
  if (a && a.expose == 'combat' && a.phase == 'terrain') combat = true
  try {
    if (!combat && !a && !p.isSpectator() && !p.isCreative()) {
      p.level.getEntitiesOfClass(ARRIVEE.Monstre, p.getBoundingBox().inflate(8)).forEach(m => { if (m.getTarget() == p) combat = true })
    }
  } catch (e) {}
  if (combat) d.putLong('atheria_arrivee_combat', now)
  else d.remove('atheria_arrivee_combat')
  delete ARRIVEE.grace[nom]; delete ARRIVEE.expose[nom]; delete ARRIVEE.differe[nom]; delete ARRIVEE.coup[nom]
  if (!a) return
  delete ARRIVEE.attente[nom]
  p.setNoGravity(false)
  p.setInvulnerable(false)
  if (a.expose) p.fallDistance = a.chute
})

NetworkEvents.dataReceived('atheria_arrivee_pret', event => atheriaArriveeTerrain(event.player, 'terrain chargé'))

// le joueur a fermé la une (client_scripts/atheria_arrivee.js)
NetworkEvents.dataReceived('atheria_journal_ferme', event => {
  var a = ARRIVEE.attente['' + event.player.username]
  if (a && a.phase == 'journal') atheriaArriveeLiberer(event.player, 'journal fermé')
})

ServerEvents.tick(event => {
  var server = event.server, maintenant = Date.now()
  var noms = Object.keys(ARRIVEE.attente)
  noms.forEach(n => {
    var p = server.playerList.getPlayerByName(n), a = ARRIVEE.attente[n]
    if (!p) { delete ARRIVEE.attente[n]; return }
    if (a.phase == 'terrain' && maintenant - a.depuis > ARRIVEE.maxMs) { atheriaArriveeTerrain(p, 'délai maximum'); return }
    if (a.phase == 'journal' && maintenant - a.journal > ARRIVEE.journalMaxMs) {
      atheriaHud(p, { t: 'fermer' })
      atheriaArriveeLiberer(p, 'journal refermé au bout de ' + Math.round(ARRIVEE.journalMaxMs / 1000) + ' s')
      return
    }
    // Connecté mort (il avait quitté le jeu ou perdu la connexion sur l'écran de mort) : son jeu ne confirme le terrain
    // qu'une fois revenu. Tenu à l'endroit de sa connexion, il était ramené là où il était mort, son sac à ses pieds, au
    // lieu du hameau, de son lit ou de la porte pendant l'attaque (vrai jeu, 24/12). Mort, il n'y a rien à tenir ;
    // revenu, on le tient là où il réapparaît.
    if (!p.isAlive()) { a.mort = 0; return }
    if (a.mort !== undefined) {
      // 5 ticks : le temps que les scripts qui replacent un joueur à sa réapparition l'aient fait (hameau 1, attaque 2, CHM 3)
      if (++a.mort < 5) return
      delete a.mort
      a.x = p.x; a.y = p.y; a.z = p.z; a.depuis = maintenant
      p.setNoGravity(true)
      p.setInvulnerable(true)
    }
    // tenu en place : pas de chute, pas de glissade
    var dx = p.x - a.x, dy = p.y - a.y, dz = p.z - a.z
    if (dx * dx + dy * dy + dz * dz > 0.04) p.teleportTo(a.x, a.y, a.z)
    p.setMotion(0, 0, 0)
    p.fallDistance = 0
  })
  if (server.tickCount % 20) return
  Object.keys(ARRIVEE.grace).forEach(n => {
    if (ARRIVEE.grace[n] > maintenant) return
    // le zoom de connexion prolonge l'abri (film + 3 s, mesuré : 9 à 13 s après la une) : la règle « attaquer y met
    // fin » vaut jusqu'au bout, sinon le joueur pourrait frapper pendant quelques secondes sans rien risquer
    var q = server.playerList.getPlayerByName(n)
    if (q && typeof atheriaCineProtege == 'function' && atheriaCineProtege(q)) return
    delete ARRIVEE.grace[n]
  })
  // journal gardé pour plus tard : il s'ouvre au premier moment calme, sans protection
  Object.keys(ARRIVEE.differe).forEach(n => {
    var p = server.playerList.getPlayerByName(n), j = ARRIVEE.differe[n]
    if (!p || maintenant - j.depuis > ARRIVEE.differeMaxMs) { delete ARRIVEE.differe[n]; return }
    if (ARRIVEE.attente[n] || !p.isAlive() || maintenant - j.depuis < ARRIVEE.calmeMs) return
    if (maintenant - (ARRIVEE.coup[n] || 0) < ARRIVEE.calmeMs) return
    if (!p.onGround() || p.isPassenger() || p.isSleeping()) return
    if (typeof atheriaSiegeEnCours === 'function' && atheriaSiegeEnCours()) return
    try {
      if (typeof CINE_PROT == 'object' && CINE_PROT.Protection.protege(p)) return
      if (!p.level.getEntitiesOfClass(ARRIVEE.Monstre, p.getBoundingBox().inflate(16)).isEmpty()) return
    } catch (e) { return }
    delete ARRIVEE.differe[n]
    atheriaHud(p, { t: 'ecran', genre: 'absence', json: JSON.stringify(j.une) })
  })
})

// Coups : un joueur tenu ne frappe pas ; à l'abri, le premier coup ne porte pas et met fin à l'abri.
// On note aussi l'heure du dernier coup reçu ou donné, pour reconnaître une déconnexion en plein combat.
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  try {
    var v = event.getEntity()
    if (v.level.isClientSide()) return
    var a = event.getSource().actual
    if (!a || a == v || !a.isLiving()) return
    var now = Date.now()
    if (a.isPlayer()) {
      var na = '' + a.username
      if (ARRIVEE.attente[na]) { event.setCanceled(true); return }
      if (ARRIVEE.grace[na]) {
        atheriaArriveeFinAbri(a, 'Tu attaques : tu n\'es plus à l\'abri')
        event.setCanceled(true)
        return
      }
      if (v.isPlayer() || v.isMonster()) ARRIVEE.coup[na] = now
    }
    if (v.isPlayer() && (a.isPlayer() || a.isMonster())) ARRIVEE.coup['' + v.username] = now
  } catch (e) {}
})

// Tenu à la connexion ou à l'abri : les monstres ne le prennent pas pour cible (pas pour un retour sans abri)
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingChangeTargetEvent', event => {
  try {
    var t = event.getNewAboutToBeSetTarget()
    if (!t || !t.isPlayer()) return
    var n = '' + t.username, a = ARRIVEE.attente[n]
    if ((a && !a.expose) || ARRIVEE.grace[n]) event.setCanceled(true)
  } catch (e) {}
})
