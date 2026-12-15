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
// Prime de traque : qui l'abat hors zone sûre (pas de son alliance) touche 10 bons + 5 par révélation tenue cette semaine
// (40 au plus). Une fois par jour par cible, et une fois par jour par chasseur et par cible (pas d'arrangement entre amis).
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
  connexions: {},                    // nom -> heure de connexion (ms)
  fumees: []                         // [x, y, z, finMs]
}
var ATHERIA_CARTE_TRAQUE = []        // [nom, x, z] montré sur la carte (atheria_carte.js)

function atheriaTraqueEtat(server) {
  var e = null
  try { e = JSON.parse(String(server.persistentData.getString('atheria_traque') || '')) } catch (x) { e = null }
  if (!e || e.semaine != atheriaEniySemaine()) e = { semaine: atheriaEniySemaine(), prochaine: Date.now() + TRAQUE.periodeMs, revelations: {}, payes: {} }
  if (!e.payes) e.payes = {}
  if (!e.revelations) e.revelations = {}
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
  return Math.min(TRAQUE.prime.max, TRAQUE.prime.base + TRAQUE.prime.parRevelation * (e.revelations[nom] || 0))
}

function atheriaTraqueReveler(server, p, e) {
  var a = Math.random() * 2 * Math.PI, d = Math.random() * TRAQUE.zone.decalage
  var cx = Math.round(p.x + Math.cos(a) * d), cz = Math.round(p.z + Math.sin(a) * d)
  e.revelations[p.username] = (e.revelations[p.username] || 0) + 1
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

// prime de traque
EntityEvents.death('minecraft:player', event => {
  var v = event.entity, src = event.source, k = src ? src.player : null
  if (!k || !k.isPlayer() || k.uuid.equals(v.uuid)) return
  var server = k.server
  if (atheriaTraquePremier(server) != v.username) return
  if (typeof atheriaZoneSure == 'function' && atheriaZoneSure(v.level, v.x, v.z) != null) return
  if (typeof atheriaMemeAlliance == 'function' && atheriaMemeAlliance(k, v)) return
  var e = atheriaTraqueEtat(server), jour = typeof atheriaHonneurJour == 'function' ? atheriaHonneurJour() : String(Math.floor(Date.now() / 86400000))
  if (e.payes.jour != jour) e.payes = { jour: jour }
  if (e.payes['c|' + v.username] || e.payes[k.username + '|' + v.username]) {
    atheriaHudAction(k, 'minecraft:skeleton_skull', 'Sa prime de traque a déjà été payée aujourd\'hui.', 'ambre')
    return
  }
  var prime = atheriaTraquePrime(e, v.username)
  e.payes['c|' + v.username] = 1
  e.payes[k.username + '|' + v.username] = 1
  atheriaTraqueEcrire(server, e)
  server.runCommandSilent('give ' + k.username + ' atheria:bon_caf ' + prime)
  if (typeof atheriaEcoNoter == 'function') atheriaEcoNoter(k, 'prime_traque', prime)
  atheriaHudBanniere(k, 'quete', 'Traque', v.username + ' est tombé', prime + ' bons CAF pour avoir abattu le premier de la semaine.')
  atheriaHudRadioTous(server, 'primes', '« ' + k.username + ' a abattu ' + v.username + ', premier de la semaine : ' + prime + ' bons CAF. »')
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
        ', prochaine dans ' + Math.round((e.prochaine - Date.now()) / 60000) + ' min, révélations ' + JSON.stringify(e.revelations)))
      return 1
    }))
    .then(Commands.literal('maintenant').executes(ctx => {
      var server = ctx.source.server, e = atheriaTraqueEtat(server)
      e.prochaine = Date.now()
      atheriaTraqueEcrire(server, e)
      return 1
    })))
})
