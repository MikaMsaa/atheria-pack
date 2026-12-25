// Atheria - à qui revient l'élimination d'un joueur (revue du 15/12 pour la cote de combat, la traque et les primes).
// DÉFAUT CORRIGÉ : avec First Aid (knockdownMode ALWAYS), un joueur battu par un autre ne meurt pas sur le coup, il est
// MIS À TERRE. Sa mort arrive ensuite (150 s écoulées, abandon, exécution, infecté qui passe) avec une cause « générique »
// sans auteur : `event.source.player` est vide et aucune prime, aucune cote n'était jamais comptée.
// Ici on tient le compte des dégâts de joueurs (60 dernières secondes) et on photographie ce compte à l'instant de la mise
// à terre. À la mort, l'élimination revient à ceux qui avaient porté ces dégâts, quelle que soit la façon de mourir.
//  - relevé par un allié : pas d'élimination, le compte repart de zéro ;
//  - le joueur à terre se déconnecte : compté comme une élimination (atheriaTraqueAbandon) ;
//  - mis à terre par des infectés seulement : personne n'est crédité pour la cote ni la traque ; le joueur qui l'achève
//    est compté comme un meurtrier (prime des tueurs) ;
//  - mort directe (sans passer à terre) : l'auteur du coup, sinon les dégâts de joueurs des 30 dernières secondes.
// Autres garde-fous posés ici : on ne blesse personne DEPUIS une zone sûre (on y est invulnérable : tirer de l'intérieur
// était sans risque), et on retient depuis quand chacun a quitté une zone sûre (pas d'élimination comptée à la porte).
var COMBAT = {
  fenetreMs: 60 * 1000, directMs: 30 * 1000, aTerreMaxMs: 200 * 1000, porteMs: 60 * 1000,
  coups: {},       // victime -> { auteur: [dégâts, dernier coup] }
  aTerre: {},      // victime -> { t, degats: {auteur: dégâts}, x, z, porte: sortie de zone sûre depuis moins d'1 min }
  dedans: {},      // nom -> vrai s'il est dans une zone sûre (invulnérable)
  sortie: {},      // nom -> heure de sa dernière sortie d'une zone sûre
  rendu: {},       // victime -> [heure, crédit] (les trois scripts de primes lisent le même résultat)
  rappel: {}
}

// vrai dans une zone où les joueurs sont invulnérables (hameau, district de Longoni) ; les abords n'en sont pas
function atheriaZoneInvulnerable(level, x, z) {
  if (typeof atheriaZoneSure != 'function') return false
  var zs = atheriaZoneSure(level, x, z)
  return zs != null && zs.invulnerable === true
}

function atheriaCombatCoups(nom, ms) {
  var d = COMBAT.coups[nom] || {}, now = Date.now(), r = {}
  Object.keys(d).forEach(n => { if (now - d[n][1] < ms) r[n] = d[n][0] })
  return r
}

// les joueurs qui ont blessé « nom » dans les ms dernières millisecondes
function atheriaCombatAgresseurs(nom, ms) { return Object.keys(atheriaCombatCoups(nom, ms)) }

// heure du dernier coup reçu d'un joueur, et son auteur : [heure, nom]
function atheriaCombatDernierCoup(nom) {
  var d = COMBAT.coups[nom] || {}, t = 0, qui = ''
  Object.keys(d).forEach(n => { if (d[n][1] > t) { t = d[n][1]; qui = n } })
  return [t, qui]
}

// blessé par un joueur dans les sec dernières secondes : pas de téléportation de confort pour fuir un combat
function atheriaEnCombat(p, sec) {
  return Date.now() - atheriaCombatDernierCoup(String(p.username))[0] < (sec || 30) * 1000
}

NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  try {
    var v = event.getEntity()
    if (!v.isPlayer() || v.level.isClientSide() || ('' + v.level.dimension) === 'atheria_arene:arene') return   // tournoi : hors cote, traque, primes
    var k = event.getSource().actual
    if (!k || !k.isPlayer() || String(k.uuid) == String(v.uuid)) return
    // tirer depuis l'intérieur d'une zone sûre : annulé
    if (atheriaZoneInvulnerable(k.level, k.x, k.z) && !k.isCreative()) {
      event.setCanceled(true)
      var now0 = Date.now()
      if (now0 - (COMBAT.rappel[k.username] || 0) > 4000) {
        COMBAT.rappel[k.username] = now0
        atheriaHudAction(k, 'minecraft:shield', 'Tu es en zone sûre : tu ne peux blesser personne d\'ici.', 'ambre')
      }
      return
    }
    if (event.isCanceled() || v.isInvulnerable() || v.isCreative() || v.isSpectator()) return
    if (typeof atheriaPvpBloque == 'function' && atheriaPvpBloque(v, k)) return
    if (typeof tournoiCombattantEnMatch == 'function' && tournoiCombattantEnMatch(v.server, v)) return
    var a = event.getAmount()
    if (!(a > 0)) return
    // un coup ne compte pas plus que la vie qui restait : celui qui achève d'un gros tir ne prend pas tout le mérite
    try { a = Math.min(a, Math.max(1, v.health + v.absorptionAmount)) } catch (x) {}
    var d = COMBAT.coups[v.username] || (COMBAT.coups[v.username] = {}), now = Date.now(), x = d[k.username]
    d[k.username] = [(x && now - x[1] < COMBAT.fenetreMs ? x[0] : 0) + a, now]
  } catch (err) { console.warn('[Atheria combat] coup : ' + err) }
})

// 4 fois par seconde : mises à terre, relevés, sorties de zone sûre
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 5 != 2) return
  var now = Date.now()
  server.players.forEach(p => {
    var nom = p.username
    var dedans = atheriaZoneInvulnerable(p.level, p.x, p.z)
    if (COMBAT.dedans[nom] && !dedans) COMBAT.sortie[nom] = now
    COMBAT.dedans[nom] = dedans
    var terre = typeof atheriaATerre == 'function' && atheriaATerre(p), rec = COMBAT.aTerre[nom]
    if (terre && !rec) {
      COMBAT.aTerre[nom] = { t: now, degats: atheriaCombatCoups(nom, COMBAT.fenetreMs), x: p.x, z: p.z, porte: now - (COMBAT.sortie[nom] || 0) < COMBAT.porteMs }
      delete COMBAT.coups[nom]
    } else if (!terre && rec && p.isAlive()) {
      // relevé : il n'y a pas eu d'élimination
      delete COMBAT.aTerre[nom]
      delete COMBAT.coups[nom]
    }
  })
})

// Le crédit d'une mort : { parts: [[nom, part], ...], degats, aTerre, porte, x, z }. parts est vide si aucun joueur n'y est
// pour quelque chose. Rappelé pour la même mort (dans les 5 secondes), il rend le même objet : chaque script y pose sa
// marque avec atheriaCombatUneFois pour ne compter qu'une fois une mort annoncée deux fois (vu au banc avec First Aid).
function atheriaCombatCredit(v, src) {
  if (('' + v.level.dimension) === 'atheria_arene:arene') return { parts: [], degats: {}, aTerre: false, porte: false, x: v.x, z: v.z, acheve: '' }   // tournoi : aucun crédit
  var nom = v.username, now = Date.now(), deja = COMBAT.rendu[nom]
  if (deja && now - deja[0] < 5000) return deja[1]
  // nuit du CHM : les camps se battent sur son terrain, sans cote, traque ni prime (la soirée compte ses propres points)
  if (typeof atheriaChmCombat === 'function' && atheriaChmCombat(v, null)) return { parts: [], degats: {}, aTerre: false, porte: false, x: v.x, z: v.z, acheve: '' }
  var rec = COMBAT.aTerre[nom], degats, porte = false, x = v.x, z = v.z
  if (rec && now - rec.t < COMBAT.aTerreMaxMs) { degats = rec.degats; porte = rec.porte; x = rec.x; z = rec.z }
  else {
    rec = null
    degats = atheriaCombatCoups(nom, COMBAT.directMs)
    porte = now - (COMBAT.sortie[nom] || 0) < COMBAT.porteMs
    var k = null
    try { k = src ? src.player : null } catch (err) { k = null }
    if (k && k.isPlayer() && String(k.uuid) != String(v.uuid) && !degats[k.username]) degats[k.username] = 1
  }
  // mis à terre sans qu'aucun joueur y soit pour rien (infectés, chute), puis achevé par un joueur : pas de cote ni de
  // prime de traque, mais cela reste un meurtre pour atheria_primes.js
  var acheve = ''
  if (rec && !Object.keys(degats).length) {
    var fin = atheriaCombatCoups(nom, 15000), mx = 0
    Object.keys(fin).forEach(n => { if (fin[n] > mx) { mx = fin[n]; acheve = n } })
  }
  delete COMBAT.aTerre[nom]
  delete COMBAT.coups[nom]
  var camp = typeof atheriaTraqueCamp == 'function' ? (n => atheriaTraqueCamp(v.server, n)) : (n => '')
  var parts = atheriaCoteParts(degats, camp)
  var r = { parts: parts, degats: degats, aTerre: rec != null, porte: porte, x: x, z: z, acheve: acheve }
  COMBAT.rendu[nom] = [now, r]
  return r
}

function atheriaCombatUneFois(credit, cle) {
  if (credit[cle]) return false
  credit[cle] = true
  return true
}

// le joueur (connecté) à qui revient la mort de v, ou null : pour les primes de la semaine (cle 'honneur') et la prime
// des tueurs (cle 'meurtre'). Une même mort n'est rendue qu'une fois par clé.
function atheriaCombatTueur(v, src, cle) {
  var c = atheriaCombatCredit(v, src)
  var qui = c.parts.length ? c.parts[0][0] : (cle == 'meurtre' ? c.acheve : '')
  if (!qui || !atheriaCombatUneFois(c, cle || 'tueur')) return null
  var k = v.server.getPlayerList().getPlayerByName(qui)
  return k && String(k.uuid) != String(v.uuid) ? k : null
}

PlayerEvents.loggedOut(event => {
  var p = event.player, nom = p.username, rec = COMBAT.aTerre[nom]
  try {
    var arret = false
    try { arret = !p.server.isRunning() } catch (x) {}
    // parti alors qu'un joueur l'avait mis à terre : c'est une élimination
    if (rec && !arret && Object.keys(rec.degats).length && typeof atheriaTraqueAbandon == 'function') atheriaTraqueAbandon(p, atheriaCombatCredit(p, null))
  } catch (err) { console.warn('[Atheria combat] départ : ' + err) }
  delete COMBAT.aTerre[nom]
  delete COMBAT.dedans[nom]
  delete COMBAT.rendu[nom]
})
