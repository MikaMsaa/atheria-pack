// Atheria - véhicules à soi (Mika 18/12, point 10 « Véhicules MTS »).
// Avant, une voiture réparée pendant une heure pouvait être prise par le premier venu, et on ne la retrouvait pas.
//  - CLÉ : un véhicule est à toi (et à ton alliance) quand tu finis de le réparer, ou quand tu prends le volant d'un
//    véhicule que personne n'a encore. Les autres ne peuvent pas le conduire : ils sont descendus du siège conducteur.
//    Passager, oui (on peut emmener quelqu'un).
//  - DÉMARRER SANS CLÉ : accroupi contre le véhicule, main vide, 25 secondes sans bouger. Ça fait du bruit (on l'entend
//    à 40 blocs, les infectés aussi) et les propriétaires connectés sont prévenus, avec la direction. Réussi, le
//    véhicule change de main. Comme dans les jeux de survie du genre : on peut voler, mais ça se paie.
//  - TA VOITURE SUR LA BOUSSOLE ET LA CARTE : balise « vehicule » à la couleur de ton alliance, à sa dernière place
//    connue (atheria_balises.js).
//  - ÉPAVES DES JOUEURS : un véhicule à quelqu'un qui est détruit (0 point de vie) disparaît 10 minutes plus tard.
//    Les épaves de la carte (jamais à personne) restent : elles font partie du décor et donnent des pièces.
// Les voitures du rallye (atheria_rallye_mts.js) ne sont à personne.
// Revue du 18/12 (fil « Faire avancer le modpack vers la sortie », avant la partie écran du HUD 1.1.26) :
//  - un joueur seul qui ENTRE dans une alliance garde ses véhicules : ils le suivent dans l'alliance (avant, il était
//    descendu de sa propre voiture et devait la démarrer sans clé) ;
//  - démarrer sans clé : les 3 premières secondes sont muettes et ne préviennent personne (passer accroupi, main vide,
//    le long d'une voiture garée déclenchait l'alerte chez les propriétaires à chaque pas) ; une alerte par véhicule et
//    par minute au plus ; 25 s en tout, inchangé ;
//  - un véhicule garé dans la base de ses propriétaires (32 blocs autour du lit, base vue depuis moins de 7 jours) ne se
//    démarre pas sans clé : rentrer à la base met la voiture à l'abri, la laisser dehors reste un risque ;
//  - plafond : 3 véhicules par alliance, 2 pour un joueur seul ; celui qui perd sa plus ancienne voiture est prévenu ;
//  - épave d'un joueur : la balise reste (« Épave : … »), les propriétaires sont prévenus, et le délai (30 min au lieu
//    de 10) ne court que lorsqu'un propriétaire est connecté : personne ne perd sa voiture pendant son sommeil.
var VCLE = {
  cle: 'atheria_vehicules_proprio',
  forcerSec: 25,
  forcerRayon: 3.5,
  bruitPortee: 40,
  forcerSilence: 3,        // secondes muettes avant le bruit et l'alerte
  alerteMs: 60000,         // une alerte « on force ton véhicule » par véhicule et par minute au plus
  epaveMin: 30,            // minutes pour réparer une épave, comptées quand un propriétaire est connecté
  maxParAlliance: 3,       // au-delà, le plus ancien redevient libre (pas de collection de voitures bloquées)
  maxSeul: 2,              // joueur sans alliance
  garageDit: {},           // uuid joueur -> tick du dernier « garé dans une base »
  etat: null,
  forcer: {}               // uuid joueur -> { v, debut, x, z }
}

function vcleEtat(server) {
  if (VCLE.etat) return VCLE.etat
  try { VCLE.etat = JSON.parse(String(server.persistentData.getString(VCLE.cle) || '') || '{}') } catch (e) { VCLE.etat = {} }
  return VCLE.etat
}
function vcleEcrire(server) { server.persistentData.putString(VCLE.cle, JSON.stringify(VCLE.etat || {})) }

function vcleAlliance(p) {
  try { if (typeof atheriaAlliance === 'function') return String(atheriaAlliance(p).id) } catch (e) { }
  return String(p.uuid)
}
function vcleNomAlliance(p) {
  try { if (typeof atheriaAlliance === 'function') { var a = atheriaAlliance(p); if (a.nom) return String(a.nom) } } catch (e) { }
  return String(p.username)
}

// à lui : à son alliance, ou à lui seul avant d'entrer dans une alliance
function vcleAMoi(r, p) { return r.a == vcleAlliance(p) || r.a == String(p.uuid) }
// le véhicule d'un joueur seul le suit dans l'alliance qu'il vient de rejoindre
function vcleSuivre(server, r, p) {
  var al = vcleAlliance(p)
  if (r.a == al || r.a != String(p.uuid)) return
  r.a = al; r.an = vcleNomAlliance(p)
  vcleEcrire(server)
}
// garé dans une base de ses propriétaires (atheria_base.js : registre des lits, 32 blocs, vue depuis moins de 7 jours)
function vcleAuGarage(server, r, v) {
  if (typeof atheriaBaseRegistreLire !== 'function' || typeof BASE === 'undefined') return false
  var reg = atheriaBaseRegistreLire(server), r2 = BASE.rayonBonus * BASE.rayonBonus, x = v.position.x, z = v.position.z, now = Date.now(), ok = false
  Object.keys(reg).forEach(k => {
    var b = reg[k]
    if (ok || (b.al != r.a && k != r.a) || (b.niv | 0) < 1 || now - b.t > 7 * 24 * 3600 * 1000) return
    var dx = x - b.x, dz = z - b.z
    if (dx * dx + dz * dz <= r2) ok = true
  })
  return ok
}
// un mot aux propriétaires connectés ; renvoie leur nombre
function vcleDireProprios(server, r, texte, couleur) {
  var n = 0
  server.players.forEach(o => { if (vcleAMoi(r, o)) { n++; atheriaHudAction(o, 'minecraft:tripwire_hook', texte, couleur) } })
  return n
}

function vcleNomVehicule(v) {
  try { var n = v.subDefinition.name; if (n) return String(n) } catch (e) { }
  return 'Véhicule'
}

function vcleRallye(server, id) {
  try { return String(server.persistentData.getString(RMTS.cle) || '').indexOf(id) >= 0 } catch (e) { return false }
}

function vcleDegats(v) {
  var d = 0
  try { d = Number(v.damageVar.currentValue) } catch (e) { }
  return d
}

// le véhicule devient celui du joueur (et de son alliance)
function vclePrendre(p, v, pourquoi) {
  var server = p.server, e = vcleEtat(server), id = String(v.uniqueUUID), al = vcleAlliance(p)
  if (vcleRallye(server, id)) return
  // plafond par alliance : le plus ancien redevient libre
  // les vélos se comptent à part : en prendre un ne fait pas perdre sa voiture
  var velo = routeVelo(v)
  var seul = al == String(p.uuid), max = seul ? VCLE.maxSeul : VCLE.maxParAlliance, rendu = ''
  var a = Object.keys(e).filter(k => (e[k].a == al || e[k].a == String(p.uuid)) && k != id && (String(e[k].n).indexOf('Vélo') == 0) == velo).sort((x, y) => e[x].d - e[y].d)
  while (a.length >= max) { var vieux = a.shift(); rendu = e[vieux].n; delete e[vieux] }
  e[id] = { a: al, an: vcleNomAlliance(p), n: vcleNomVehicule(v), x: Math.round(v.position.x), z: Math.round(v.position.z), d: Date.now(), t: Date.now() }
  vcleEcrire(server)
  atheriaHudAction(p, 'minecraft:tripwire_hook', pourquoi + ' : il est à toi' + (seul ? '' : ' et à ton alliance') + '. Il apparaît sur ta boussole.'
    + (rendu ? ' ' + max + ' véhicules au plus : le plus ancien (' + rendu + ') n\'est plus à ' + (seul ? 'toi' : 'vous') + '.' : ''), 'vert')
  p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:block.iron_door.close player @s ~ ~ ~ 0.8 1.4')
}

// appelé par atheria_contenu_routes.js après chaque réparation réussie
function atheriaVehRepare(p, v) {
  if (vcleDegats(v) > 0) return
  var e = vcleEtat(p.server), r = e[String(v.uniqueUUID)]
  if (r) return   // déjà à quelqu'un (lui, son alliance ou un autre) : réparer celui d'un autre ne le donne pas
  vclePrendre(p, v, 'Réparé')
}

// le joueur est-il au volant ? renvoie le véhicule, sinon null (sièges : atheria_rallye_mts.js, 0 = volant)
function vcleVolant(p) {
  var s = rmtsSiegeDe(p)
  if (s == null || s.vehicleOn == null) return null
  return rmtsPlace(s.vehicleOn, p) == 0 ? s.vehicleOn : null
}

// balises pour la boussole et la carte : [genre, nom, x, z, couleur, flou]
function atheriaVehBalises(p) {
  var e = vcleEtat(p.server), al = vcleAlliance(p), l = [], c = 0xF4C430
  try { if (typeof atheriaAllianceCouleur === 'function' && al != String(p.uuid)) c = atheriaAllianceCouleur(p.server, al).rvb } catch (x) { }
  // détruit : la balise reste tant que l'épave est là, pour aller la réparer
  Object.keys(e).forEach(k => { var r = e[k]; if (r.a == al || r.a == String(p.uuid)) l.push(['vehicule', (r.mort ? 'Épave : ' : '') + r.n, r.x, r.z, c, 0]) })
  return l
}

function vcleSon(p, son, vol, hauteur) {
  p.server.runCommandSilent('execute in ' + p.level.dimension + ' positioned ' + p.x + ' ' + p.y + ' ' + p.z + ' run playsound ' + son + ' player @a[distance=..' + VCLE.bruitPortee + '] ~ ~ ~ ' + vol + ' ' + hauteur)
}

function vclePrevenirProprios(server, r, p) {
  server.players.forEach(o => {
    if (!vcleAMoi(r, o)) return
    var dx = r.x - o.x, dz = r.z - o.z
    var dir = typeof routeDirection === 'function' ? routeDirection(dx, dz) : ''
    atheriaHudAction(o, 'minecraft:tripwire_hook',  'Quelqu\'un force ton véhicule (' + r.n + ', ' + Math.round(Math.sqrt(dx * dx + dz * dz)) + ' blocs, vers ' + dir + ')', 'rouge')
    server.runCommandSilent('execute as ' + o.username + ' at @s run playsound minecraft:block.note_block.bell player @s ~ ~ ~ 1 0.6')
  })
}

// démarrer sans clé : accroupi, main vide, contre le véhicule d'un autre
function vcleForcer(p, server, e) {
  var k = String(p.uuid), f = VCLE.forcer[k]
  var ok = p.isShiftKeyDown() && p.mainHandItem.isEmpty() && !p.isPassenger()
  var v = ok ? routeVehiculeProche(p, VCLE.forcerRayon) : null
  var r = v ? e[String(v.uniqueUUID)] : null
  if (!r || r.mort || vcleAMoi(r, p)) { if (f) { delete VCLE.forcer[k]; if (f.alerte) atheriaHudAction(p, 'minecraft:tripwire_hook', 'Démarrage interrompu.', 'ambre') } return }
  if (vcleAuGarage(server, r, v)) {
    if (f) delete VCLE.forcer[k]
    if (!VCLE.garageDit[k] || server.tickCount - VCLE.garageDit[k] > 200) {
      VCLE.garageDit[k] = server.tickCount
      atheriaHudAction(p, 'minecraft:tripwire_hook', 'Ce véhicule est garé dans la base de ' + r.an + ' : pas de démarrage sans clé ici.', 'rouge')
    }
    return
  }
  if (!f || f.v != String(v.uniqueUUID) || Math.abs(p.x - f.x) > 0.6 || Math.abs(p.z - f.z) > 0.6) {
    // les premières secondes sont muettes : passer accroupi le long d'une voiture ne prévient personne
    if (f && f.alerte) atheriaHudAction(p, 'minecraft:tripwire_hook', 'Démarrage interrompu : tu as bougé.', 'ambre')
    else if (!f) atheriaHudAction(p, 'minecraft:tripwire_hook', 'Ce véhicule est à ' + r.an + '. Reste accroupi sans bouger, main vide, pour le démarrer sans clé.', 'ambre', 0)
    VCLE.forcer[k] = { v: String(v.uniqueUUID), debut: server.tickCount, x: p.x, z: p.z, alerte: false }
    return
  }
  var s = (server.tickCount - f.debut) / 20
  if (s < VCLE.forcerSilence) return
  if (!f.alerte) {
    f.alerte = true
    if (!r.al || Date.now() - r.al > VCLE.alerteMs) { r.al = Date.now(); vclePrevenirProprios(server, r, p) }
    atheriaHudAction(p, 'minecraft:tripwire_hook', 'Tu arraches les fils du démarreur. Ne bouge pas.', 'ambre', s / VCLE.forcerSec)
  }
  if (Math.floor(s) % 5 == 0) vcleSon(p, 'minecraft:block.anvil.land', 0.5, 1.8)
  vcleSon(p, 'minecraft:block.chain.hit', 0.8, 0.8)
  if (s < VCLE.forcerSec) { atheriaHudAction(p, 'minecraft:tripwire_hook', 'Démarrage sans clé', 'ambre', s / VCLE.forcerSec); return }
  delete VCLE.forcer[k]
  vcleSon(p, 'minecraft:entity.iron_golem.repair', 1, 0.8)
  vclePrevenirProprios(server, r, p)
  console.info('[Atheria véhicules] ' + p.username + ' a démarré sans clé le ' + r.n + ' de ' + r.an)
  vclePrendre(p, v, 'Démarré sans clé')
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 10 != 3 || server.players.isEmpty()) return
  var e = null
  server.players.forEach(p => {
    if (p.isSpectator() || String(p.level.dimension) != 'minecraft:overworld') return
    var monte = p.isPassenger() && String(p.getVehicle().getType()).indexOf('mts') >= 0
    if (!monte && !p.isShiftKeyDown() && !VCLE.forcer[String(p.uuid)]) return
    if (!e) e = vcleEtat(server)
    if (!monte) { try { vcleForcer(p, server, e) } catch (x) { console.warn('[Atheria véhicules] forcer ' + x) } return }
    try {
      var v = vcleVolant(p)
      if (!v) return
      var id = String(v.uniqueUUID), r = e[id]
      if (!r) {
        if (vcleDegats(v) <= 0 && !vcleRallye(server, id) && !(typeof atheriaCineProtege === 'function' && atheriaCineProtege(p))) vclePrendre(p, v, vcleNomVehicule(v) + ' sans propriétaire')
        return
      }
      if (vcleAMoi(r, p)) {
        vcleSuivre(server, r, p)
        if (server.tickCount % 100 == 3) { r.x = Math.round(v.position.x); r.z = Math.round(v.position.z); r.t = Date.now(); vcleEcrire(server) }
        return
      }
      // pas à lui : descendu du siège conducteur
      rmtsFaireDescendre(p)
      atheriaHudAction(p, 'minecraft:tripwire_hook', 'Ce véhicule (' + r.n + ') est à ' + r.an + '. Accroupi contre lui, main vide, 25 s : tu le démarres sans clé.', 'rouge')
    } catch (x) { console.warn('[Atheria véhicules] ' + x) }
  })
})

// toutes les 30 s : positions des véhicules chargés ; épave d'un joueur retirée après 30 min de présence d'un propriétaire
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 600 != 211) return
  var e = vcleEtat(server), change = false, now = Date.now()
  if (!Object.keys(e).length) return
  try {
    var l = rmtsMonde(server).getEntitiesExtendingType(rmtsC().Phys)
    for (var i = 0; i < l.size(); i++) {
      var v = l.get(i), r = e[String(v.uniqueUUID)]
      if (!r) continue
      r.x = Math.round(v.position.x); r.z = Math.round(v.position.z); r.t = now; change = true
      var mort = false
      try { mort = !!v.outOfHealth } catch (x) { }
      if (mort && !r.mort) {
        r.mort = now; r.ep = 0
        vcleDireProprios(server, r, 'Ton véhicule (' + r.n + ') est détruit. Répare-le avec des pièces détachées dans les ' + VCLE.epaveMin + ' min, sinon il est perdu.', 'rouge')
      }
      if (!mort && r.mort) { delete r.mort; delete r.ep }
      // le délai ne court que si un propriétaire est connecté (et donc prévenu)
      if (r.mort) { var la = false; server.players.forEach(o => { if (vcleAMoi(r, o)) la = true }); if (la) r.ep = (r.ep || 0) + 30000 }
      if (r.mort && (r.ep || 0) > VCLE.epaveMin * 60000) {
        console.info('[Atheria véhicules] épave de ' + r.an + ' retirée (' + r.n + ')')
        v.remove()
        delete e[String(v.uniqueUUID)]
      }
    }
  } catch (x) { console.warn('[Atheria véhicules] tour ' + x) }
  if (change) vcleEcrire(server)
})

PlayerEvents.loggedOut(event => { delete VCLE.forcer[String(event.player.uuid)]; delete VCLE.garageDit[String(event.player.uuid)] })

// à la connexion : une épave à réparer ? (détruite pendant son absence, il n'a pas vu l'alerte)
PlayerEvents.loggedIn(event => {
  var p = event.player, e = vcleEtat(p.server)
  Object.keys(e).forEach(k => {
    var r = e[k]
    if (!r.mort || !vcleAMoi(r, p)) return
    var reste = Math.max(1, Math.ceil((VCLE.epaveMin * 60000 - (r.ep || 0)) / 60000))
    atheriaHudAction(p, 'minecraft:tripwire_hook', 'Ton véhicule (' + r.n + ') est détruit. Il te reste ' + reste + ' min de jeu pour le réparer : il est sur ta boussole.', 'rouge')
  })
})

// équipe : /atheria_vehicules liste | liberer <uuid>
ServerEvents.commandRegistry(event => {
  var C = event.commands, A = event.arguments
  event.register(C.literal('atheria_vehicules').requires(s => s.hasPermission(2))
    .then(C.literal('liste').executes(ctx => {
      var e = vcleEtat(ctx.source.server)
      Object.keys(e).forEach(k => ctx.source.sendSystemMessage(Text.of(k.substring(0, 8) + ' ' + e[k].n + ' -> ' + e[k].an + ' (' + e[k].x + ', ' + e[k].z + ')' + (e[k].mort ? ' détruit' : ''))))
      return Object.keys(e).length
    }))
    .then(C.literal('liberer').then(C.argument('id', A.STRING.create(event)).executes(ctx => {
      var e = vcleEtat(ctx.source.server), d = String(A.STRING.getResult(ctx, 'id')), n = 0
      Object.keys(e).forEach(k => { if (k.indexOf(d) == 0) { delete e[k]; n++ } })
      vcleEcrire(ctx.source.server)
      return n
    }))))
})
