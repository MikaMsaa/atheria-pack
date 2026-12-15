// Atheria - traque du premier de la semaine (Mika 15/12, « un peu comme les manhunt de Dream ») : toutes les 30 minutes,
// le 1er en cours du classement « Survivant de la semaine » (atheria_honneur.js) est révélé à tout le serveur s'il est
// connecté. Rien à lire pour comprendre :
//  - pendant 2 minutes, une fumée de signal monte de sa zone et une fusée rouge y éclate toutes les 10 s (vue de loin) ;
//  - un cor retentit chez tous les joueurs, sa zone s'allume en rouge sur la carte d'Atheria ;
//  - une bannière « Traque » chez les autres, « Tu es repéré » chez lui, et une ligne radio avec la zone.
// La zone est un disque de 150 blocs dont il n'est pas le centre (jamais le point exact : sa base reste cachée).
// Garde-fous : pas de révélation en zone sûre, hors de l'île, pendant ses 5 premières heures sans PvP, pendant une
// cinématique, à terre, en spectateur ou en créatif, ni dans les 10 minutes qui suivent sa connexion. Quand l'heure
// tombe mal, on réessaie chaque minute pendant 10 minutes, puis on attend la demi-heure suivante. La cible est prévenue
// 1 minute avant (icône sablier).
// Cagnotte sur sa tête (Mika 15/12, « équilibré pour éviter les abus, amusant et non frustrant ») : 10 bons au départ,
// +5 par révélation tenue, 40 au plus. Qui l'abat prend la cagnotte (payée par le jeu, rien n'est pris au 1er) et elle
// repart à 10. Le 1er abattu perd 10 % de ses points de la semaine (sa place peut changer de main) et n'est plus révélé
// pendant 30 minutes. Celui qui garde sa cagnotte jusqu'au lundi la touche lui-même (atheria_honneur.js la lui remet).
// Anti-abus : pas de cagnotte pour un allié, ni pour un ancien allié (alliance quittée depuis moins de 7 jours) ; un même
// chasseur une fois par jour sur une même cible ; le tueur doit avoir porté au moins la moitié des dégâts reçus de joueurs
// dans la dernière minute ; rien en zone sûre (ni pendant les 5 h de protection : le PvP y est déjà coupé).
// Op : /traque etat | /traque maintenant (révèle tout de suite le 1er, garde-fous compris).
var TRAQUE = {
  categorie: 'experience',
  periodeMs: 30 * 60 * 1000,
  retardMaxMs: 10 * 60 * 1000,       // réessais quand l'heure tombe mal
  graceConnexionMs: 10 * 60 * 1000,
  avisMs: 60 * 1000,
  scoreMin: 100, classesMin: 2,
  zone: { rayon: 75, decalage: 60 }, // disque de 150 blocs ; la cible est à 60 blocs au plus du centre
  fumee: { dureeS: 120, vie: 40 },     // 2 minutes de fumée ; la fusée éclate après 40 ticks (environ 45 blocs plus haut)
  prime: { base: 10, parRevelation: 5, max: 40 },
  mort: { perte: 0.10, repitMs: 30 * 60 * 1000 },
  exAllieMs: 7 * 86400 * 1000,
  degats: {},                        // cible -> { tireur: [dégâts, heure ms] }
  connexions: {},                    // nom -> heure de connexion (ms)
  fumees: []                         // [x, y, z, finMs]
}
var ATHERIA_CARTE_TRAQUE = []        // [nom, x, z] montré sur la carte (atheria_carte.js)

function atheriaTraqueEtat(server) {
  var e = null
  try { e = JSON.parse(String(server.persistentData.getString('atheria_traque') || '')) } catch (x) { e = null }
  if (e && e.semaine != atheriaEniySemaine()) {
    // lundi : chaque cagnotte encore debout revient à celui qui l'a portée
    Object.keys(e.cagnottes || {}).forEach(nom => {
      var c = e.cagnottes[nom]
      if (c > TRAQUE.prime.base && typeof atheriaHonneurEtat == 'function') {
        var h = atheriaHonneurEtat(server)
        atheriaHonneurDonner(h, nom, c, [], 'Tu as gardé ta cagnotte de traque jusqu\'au lundi')
        atheriaHonneurEcrire(server, h)
      }
    })
    e = null
  }
  if (!e) {
    e = { semaine: atheriaEniySemaine(), prochaine: Date.now() + TRAQUE.periodeMs, cagnottes: {}, payes: {}, repit: {} }
    atheriaTraqueEcrire(server, e)   // écrit tout de suite : la cagnotte du lundi n'est remise qu'une fois
  }
  if (!e.payes) e.payes = {}
  if (!e.cagnottes) e.cagnottes = {}
  if (!e.repit) e.repit = {}
  return e
}
function atheriaTraqueEcrire(server, e) { server.persistentData.putString('atheria_traque', JSON.stringify(e)) }

// le 1er en cours, ou null s'il n'y a pas encore de vraie course
function atheriaTraquePremier(server) {
  if (typeof atheriaHonneurEtat != 'function') return null
  var cl = atheriaHonneurClasse(atheriaHonneurEtat(server), TRAQUE.categorie)
  if (cl.length < TRAQUE.classesMin || cl[0][1] < TRAQUE.scoreMin) return null
  return cl[0][0]
}

// pourquoi ce joueur ne peut pas être révélé maintenant ('' = il peut)
function atheriaTraqueRefus(p) {
  if (!p || !p.isAlive()) return 'mort'
  if (p.isSpectator() || p.isCreative()) return 'mode'
  if (String(p.level.dimension) != 'minecraft:overworld') return 'dimension'
  if (Date.now() - (TRAQUE.connexions[p.username] || 0) < TRAQUE.graceConnexionMs) return 'connexion'
  if (typeof atheriaZoneSure == 'function' && atheriaZoneSure(p.level, p.x, p.z) != null) return 'zone sûre'
  if (typeof atheriaPvpProtectionMin == 'function' && atheriaPvpProtectionMin(p) > 0) return 'protégé'
  if (typeof atheriaCineProtege == 'function' && atheriaCineProtege(p)) return 'cinématique'
  if (typeof atheriaATerre == 'function' && atheriaATerre(p)) return 'à terre'
  return ''
}

function atheriaTraquePrime(e, nom) {
  return e.cagnottes[nom] || TRAQUE.prime.base
}

function atheriaTraqueReveler(server, p, e) {
  var a = Math.random() * 2 * Math.PI, d = Math.random() * TRAQUE.zone.decalage
  var cx = Math.round(p.x + Math.cos(a) * d), cz = Math.round(p.z + Math.sin(a) * d)
  // la cagnotte grossit à chaque révélation (la première la pose à 10)
  e.cagnottes[p.username] = e.cagnottes[p.username] ? Math.min(TRAQUE.prime.max, e.cagnottes[p.username] + TRAQUE.prime.parRevelation) : TRAQUE.prime.base
  var prime = atheriaTraquePrime(e, p.username)
  ATHERIA_CARTE_TRAQUE = [[p.username, cx, cz]]
  TRAQUE.fumees = [[cx, Math.round(p.y), cz, Date.now() + TRAQUE.fumee.dureeS * 1000]]
  server.runCommandSilent('execute as @a at @s run playsound minecraft:item.goat_horn.sound.2 master @s ~ ~ ~ 0.8 0.9')
  server.players.forEach(q => {
    if (q.username == p.username) atheriaHudBanniere(q, 'danger', 'Traque', 'Tu es repéré', 'Fumée et fusées rouges au-dessus de ta zone pendant 2 minutes. Bouge !')
    else atheriaHudBanniere(q, 'danger', 'Traque', p.username + ' est repéré', 'Suis la fumée et les fusées rouges, ou ouvre ta carte. ' + prime + ' bons pour qui l\'abat.')
  })
  atheriaHudRadioTous(server, 'primes', '« ' + p.username + ', premier de la semaine, repéré vers X ' + Math.round(cx / 50) * 50 + ', Z ' + Math.round(cz / 50) * 50 + '. ' + prime + ' bons pour qui l\'abat. »')
  if (typeof atheriaJournal == 'function') atheriaJournal(server, 'minecraft:spyglass', p.username + ', premier de la semaine, a été repéré.', 'rouge', p.username)
  console.info('[Atheria traque] ' + p.username + ' révélé, zone ' + cx + ' ' + cz + ', prime ' + prime)
}

// fumée et fusées au-dessus de la zone, toutes les 2 s
function atheriaTraqueFumee(server) {
  var now = Date.now()
  TRAQUE.fumees = TRAQUE.fumees.filter(f => f[3] > now)
  if (!TRAQUE.fumees.length) { if (ATHERIA_CARTE_TRAQUE.length) ATHERIA_CARTE_TRAQUE = []; return }
  TRAQUE.fumees.forEach(f => {
    // fumée de signal (grosse, monte haut, vue de loin même avec peu de particules : envoi forcé)
    server.runCommandSilent('execute in minecraft:overworld run particle minecraft:campfire_signal_smoke ' + f[0] + ' ' + (f[1] + 3) + ' ' + f[2] + ' 1.5 1 1.5 0.03 25 force @a')
    // toutes les 10 s, une fusée rouge éclate au-dessus de la zone
    f[4] = (f[4] || 0) + 1
    if (f[4] % 5 == 1) server.runCommandSilent('execute in minecraft:overworld run summon minecraft:firework_rocket ' + f[0] + ' ' + (f[1] + 2) + ' ' + f[2] +
      ' {LifeTime:' + TRAQUE.fumee.vie + ',FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:3,explosions:[{shape:"large_ball",colors:[I;14492194,11141120],fade_colors:[I;16733525],has_trail:1b,has_twinkle:0b}]}}}}')
  })
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 40 == 7) atheriaTraqueFumee(server)
  if (server.tickCount % 20 != 3) return
  var e = atheriaTraqueEtat(server), now = Date.now()
  if (now < e.prochaine - TRAQUE.avisMs) return
  var nom = atheriaTraquePremier(server)
  var p = nom ? server.getPlayerList().getPlayerByName(nom) : null
  if (now < e.prochaine) {
    // prévenu 1 minute avant, une seule fois
    if (p && e.avis != e.prochaine && !atheriaTraqueRefus(p)) {
      e.avis = e.prochaine
      atheriaTraqueEcrire(server, e)
      atheriaHudAction(p, 'minecraft:clock', 'Premier de la semaine : tu seras repéré dans 1 minute.', 'rouge')
    }
    return
  }
  var refus = p ? atheriaTraqueRefus(p) : 'absent'
  if (!refus && (e.repit[nom] || 0) > now) refus = 'répit'
  if (!refus) {
    atheriaTraqueReveler(server, p, e)
    e.prochaine = now + TRAQUE.periodeMs
  } else if (now - e.prochaine > TRAQUE.retardMaxMs || refus == 'absent') {
    e.prochaine = now + TRAQUE.periodeMs   // l'heure est passée : on attend la suivante
  } else {
    return                                 // réessai à la minute suivante (rien à écrire)
  }
  atheriaTraqueEcrire(server, e)
})

PlayerEvents.loggedIn(event => { TRAQUE.connexions[event.player.username] = Date.now() })

// dégâts reçus de joueurs par le 1er (pour savoir qui l'a vraiment abattu)
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  try {
    var v = event.getEntity()
    if (!v.isPlayer() || v.level.isClientSide()) return
    var k = event.getSource().actual
    if (!k || !k.isPlayer() || String(k.uuid) == String(v.uuid)) return
    var d = TRAQUE.degats[v.username] || (TRAQUE.degats[v.username] = {}), now = Date.now()
    var x = d[k.username]
    d[k.username] = [(x && now - x[1] < 60000 ? x[0] : 0) + event.getAmount(), now]
  } catch (err) {}
})

// alliance de chaque joueur connecté, pour reconnaître un ancien allié (alliance quittée depuis moins de 7 jours)
function atheriaTraqueAlliances(server) {
  var e = atheriaTraqueEtat(server), now = Date.now(), change = false
  if (!e.equipes) e.equipes = {}
  server.players.forEach(p => {
    var a = typeof atheriaAllianceEquipe == 'function' ? atheriaAllianceEquipe(p) : null
    var id = a ? a.id : '', m = e.equipes[p.username]
    if (!m) { e.equipes[p.username] = { id: id, ancien: '', quitte: 0 }; change = true; return }
    if (m.id != id) { if (m.id) { m.ancien = m.id; m.quitte = now } m.id = id; change = true }
  })
  if (change) atheriaTraqueEcrire(server, e)
}
ServerEvents.tick(event => { if (event.server.tickCount % 1200 == 600) atheriaTraqueAlliances(event.server) })

function atheriaTraqueExAllie(e, a, b) {
  var ma = (e.equipes || {})[a], mb = (e.equipes || {})[b], now = Date.now()
  if (!ma || !mb) return false
  if (ma.ancien && ma.ancien == mb.id && now - ma.quitte < TRAQUE.exAllieMs) return true
  if (mb.ancien && mb.ancien == ma.id && now - mb.quitte < TRAQUE.exAllieMs) return true
  return false
}

// cagnotte de traque
EntityEvents.death('minecraft:player', event => {
  var v = event.entity, src = event.source, k = src ? src.player : null
  var degats = TRAQUE.degats[v.username] || {}
  delete TRAQUE.degats[v.username]
  if (!k || !k.isPlayer() || k.uuid.equals(v.uuid)) return
  var server = k.server
  if (atheriaTraquePremier(server) != v.username) return
  if (typeof atheriaZoneSure == 'function' && atheriaZoneSure(v.level, v.x, v.z) != null) return
  var refuser = t => atheriaHudAction(k, 'minecraft:skeleton_skull', t, 'ambre')
  if (typeof atheriaMemeAlliance == 'function' && atheriaMemeAlliance(k, v)) return refuser('Pas de cagnotte entre alliés.')
  var e = atheriaTraqueEtat(server)
  atheriaTraqueAlliances(server)
  e = atheriaTraqueEtat(server)
  if (atheriaTraqueExAllie(e, k.username, v.username)) return refuser('Vous étiez alliés il y a moins de 7 jours : pas de cagnotte.')
  var total = 0, now = Date.now()
  Object.keys(degats).forEach(n => { if (now - degats[n][1] < 60000) total += degats[n][0] })
  var mien = degats[k.username] && now - degats[k.username][1] < 60000 ? degats[k.username][0] : 0
  if (total > 0 && mien < total / 2) return refuser('Tu n\'as pas porté l\'essentiel des coups : pas de cagnotte.')
  var jour = typeof atheriaHonneurJour == 'function' ? atheriaHonneurJour() : String(Math.floor(now / 86400000))
  if (e.payes.jour != jour) e.payes = { jour: jour }
  if (e.payes[k.username + '|' + v.username]) return refuser('Tu as déjà pris sa cagnotte aujourd\'hui.')
  var prime = atheriaTraquePrime(e, v.username)
  e.payes[k.username + '|' + v.username] = 1
  e.cagnottes[v.username] = TRAQUE.prime.base
  e.repit[v.username] = now + TRAQUE.mort.repitMs
  atheriaTraqueEcrire(server, e)
  // le 1er perd 10 % de ses points de la semaine
  try {
    var h = atheriaHonneurEtat(server), sc = h.scores[TRAQUE.categorie] || {}
    if (sc[v.username]) { sc[v.username] = Math.floor(sc[v.username] * (1 - TRAQUE.mort.perte)); atheriaHonneurEcrire(server, h) }
  } catch (err) { console.warn('[Atheria traque] perte : ' + err) }
  server.runCommandSilent('give ' + k.username + ' atheria:bon_caf ' + prime)
  if (typeof atheriaEcoNoter == 'function') atheriaEcoNoter(k, 'prime_traque', prime)
  atheriaHudBanniere(k, 'quete', 'Traque', v.username + ' est tombé', 'Tu prends sa cagnotte : ' + prime + ' bons CAF.')
  server.scheduleInTicks(60, () => { if (v.isAlive()) atheriaHudBanniere(v, 'danger', 'Traque', 'Tu es tombé', 'Ta cagnotte repart à ' + TRAQUE.prime.base + ' bons et tu perds 10 % de tes points. 30 minutes sans être repéré.') })
  atheriaHudRadioTous(server, 'primes', '« ' + k.username + ' a abattu ' + v.username + ', premier de la semaine, et prend sa cagnotte : ' + prime + ' bons CAF. »')
  ATHERIA_CARTE_TRAQUE = []
  TRAQUE.fumees = []
})

ServerEvents.commandRegistry(event => {
  var Commands = event.commands
  event.register(Commands.literal('traque').requires(s => s.hasPermission(2))
    .then(Commands.literal('etat').executes(ctx => {
      var server = ctx.source.server, e = atheriaTraqueEtat(server), nom = atheriaTraquePremier(server)
      var p = nom ? server.getPlayerList().getPlayerByName(nom) : null
      ctx.source.sendSystemMessage(Text.of('Traque : 1er ' + (nom || 'aucun') + (p ? ' (connecté, ' + (atheriaTraqueRefus(p) || 'révélable') + ')' : '') +
        ', prochaine dans ' + Math.round((e.prochaine - Date.now()) / 60000) + ' min, cagnottes ' + JSON.stringify(e.cagnottes) + ', répit ' + JSON.stringify(e.repit)))
      return 1
    }))
    .then(Commands.literal('maintenant').executes(ctx => {
      var server = ctx.source.server, e = atheriaTraqueEtat(server)
      e.prochaine = Date.now()
      atheriaTraqueEcrire(server, e)
      return 1
    })))
})
