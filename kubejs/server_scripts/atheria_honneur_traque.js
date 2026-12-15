// Atheria - cote de combat et traque du top 3 (Mika 15/12 : « un système d'ELO très poussé avec le top 3 qui rapporte
// différents points ; s'ils se déconnectent pour fuir le combat après la révélation, ils perdent des points ; les derniers
// du classement ne rapportent rien ; primes pas capées, connectées à l'économie dynamique ». Choix du 15/12 : le top 3
// traqué est celui de la cote de combat).
// Inspirations : Elo des échecs (cote provisoire, K variable), marque du Faucheur de Sea of Thieves (la valeur grandit tant
// qu'on tient, le chasseur la prend), primes de GTA / Red Dead, pénalité de déconnexion en combat de Rust / Tarkov.
//
// 1. COTE (atheriaCote*) : 1000 au départ. Une élimination VALIDE (hors zone sûre, pas entre alliés ni anciens alliés
//    depuis moins de 7 jours, le tueur a porté au moins la moitié des dégâts de joueurs de la dernière minute) change la
//    cote selon l'écart : gain = K × (1 − attendu), attendu = 1 / (1 + 10^((cote victime − cote tueur) / 400)).
//    K = 40 pendant les 5 premiers combats (cote provisoire), 24 ensuite, 16 au-dessus de 1400. La victime perd 75 % du
//    gain du tueur, jamais sous 800. Bonus de rang si la victime est du top 3 : +30 / +20 / +10.
//    LES DERNIERS NE RAPPORTENT RIEN : victime sous 900, dans le dernier tiers des cotes, ou en cote provisoire : ni cote
//    ni prime pour le tueur, rien de perdu pour elle. Même paire le même jour : 2e élimination moitié, 3e et plus rien.
//    Absent plus de 7 jours : la cote revient doucement vers 1000 (2 % de l'écart par jour).
// 2. TRAQUE DU TOP 3 (cote ≥ 1050, 5 combats au moins, joué dans les 7 derniers jours) : toutes les 30 minutes, chacun
//    des trois connecté est révélé : fumée de signal + fusée qui éclate toutes les 10 s pendant 2 minutes, OR pour le 1er,
//    ARGENT pour le 2e, BRONZE pour le 3e ; zone de 150 / 200 / 250 blocs dont il n'est jamais le centre ; cor chez tous,
//    zone sur la carte, bannière, radio. Prévenu 1 minute avant. Garde-fous : zone sûre, hors de l'île, 5 h de protection,
//    cinématique, à terre, spectateur/créatif, 10 min après la connexion, 30 min après sa mort.
// 3. PRIME SANS PLAFOND, indexée sur l'économie : indice = ce qu'un joueur actif gagne en bons dans la semaine (médiane du
//    registre atheria-economie des 7 derniers jours) / 150, borné 0,5 à 4, recalculé chaque jour. Prime = base du rang
//    (30 / 20 / 12) × indice, + 5 × indice par révélation tenue depuis sa dernière mort. Qui l'abat la prend (payée par le
//    jeu, une fois par jour par paire) ; la victime perd 10 % de ses points de la semaine et a 30 min de répit. Le lundi,
//    une prime encore debout revient pour MOITIÉ à celui qui la portait (l'autre moitié n'est pas créée : moins d'inflation).
// 4. FUITE : se déconnecter hors zone sûre dans les 5 minutes qui suivent sa révélation, ou dans les 30 s après un coup
//    d'un joueur. Revenu dans les 5 minutes (coupure, plantage) : rien, mais il est révélé tout de suite. Sinon : −30 / −20
//    / −15 de cote (−15 hors top 3), −10 % de points de la semaine, et la moitié de sa prime au dernier chasseur qui l'a
//    touché (même hors ligne : remise à sa connexion). Arrêt ou redémarrage du serveur : jamais compté.
// Op : /traque etat | /traque maintenant | /traque cote <joueur> <valeur> <combats>
var TRAQUE = {
  periodeMs: 30 * 60 * 1000,
  retardMaxMs: 10 * 60 * 1000,
  graceConnexionMs: 10 * 60 * 1000,
  avisMs: 60 * 1000,
  rangs: [
    { nom: 'or', base: 30, bonus: 30, fuite: 30, rayon: 75, decalage: 60, couleurs: '14724096,16766720', fondu: '16777164', son: 0.8 },
    { nom: 'argent', base: 20, bonus: 20, fuite: 20, rayon: 100, decalage: 80, couleurs: '13421772,16777215', fondu: '11184810', son: 1.0 },
    { nom: 'bronze', base: 12, bonus: 10, fuite: 15, rayon: 125, decalage: 100, couleurs: '13467442,10506797', fondu: '16753920', son: 1.2 }
  ],
  parRevelation: 5,
  mort: { perte: 0.10, repitMs: 30 * 60 * 1000 },
  fuite: { apresRevelationMs: 5 * 60 * 1000, apresCoupMs: 30 * 1000, retourMs: 5 * 60 * 1000, horsTop: 15 },
  exAllieMs: 7 * 86400 * 1000,
  fumee: { dureeS: 120, vie: 40 },
  connexions: {}, degats: {}, fumees: [], revelerVite: {}
}
var COTE = {
  depart: 1000, plancher: 800, bas: 900, topMin: 1050, provisoire: 5, actifMs: 7 * 86400 * 1000,
  k: c => c.n < 5 ? 40 : (c.c > 1400 ? 16 : 24), perteVictime: 0.75, declin: 0.02
}
var ATHERIA_CARTE_TRAQUE = []        // [nom, x, z] montrés sur la carte (atheria_carte.js)

// ---------------------------------------------------------------- états
function atheriaJsonLire(server, cle) {
  try { return JSON.parse(String(server.persistentData.getString(cle) || '')) } catch (x) { return null }
}
function atheriaCoteEtat(server) {
  var e = atheriaJsonLire(server, 'atheria_cote') || {}
  if (!e.j) e.j = {}
  if (!e.rep) e.rep = { jour: '' }
  // JSON relu par Rhino : des doubles (« 1170.0 ») ; entiers pour les textes
  Object.keys(e.j).forEach(n => { var x = e.j[n]; x.c = x.c | 0; x.n = x.n | 0 })
  return e
}
function atheriaCoteEcrire(server, e) { server.persistentData.putString('atheria_cote', JSON.stringify(e)) }
function atheriaCoteDe(e, nom) { return e.j[nom] || (e.j[nom] = { c: COTE.depart, n: 0, vu: Date.now() }) }

function atheriaTraqueEtat(server) {
  var e = atheriaJsonLire(server, 'atheria_traque')
  if (e && e.semaine != atheriaEniySemaine()) {
    // lundi : une prime encore debout revient pour moitié à celui qui l'a portée
    var h = typeof atheriaHonneurEtat == 'function' ? atheriaHonneurEtat(server) : null
    Object.keys(e.primes || {}).forEach(nom => {
      var b = Math.floor((e.primes[nom] || 0) / 2)
      if (h && b > 0) atheriaHonneurDonner(h, nom, b, [], 'Tu as gardé la moitié de ta prime de traque jusqu\'au lundi')
    })
    if (h) atheriaHonneurEcrire(server, h)
    e = { semaine: atheriaEniySemaine(), prochaine: e.prochaine, equipes: e.equipes, fuyards: e.fuyards, indice: e.indice }
    atheriaTraqueEcrire(server, e)
  }
  if (!e) { e = { semaine: atheriaEniySemaine(), prochaine: Date.now() + TRAQUE.periodeMs }; atheriaTraqueEcrire(server, e) }
  ;['primes', 'revel', 'payes', 'repit', 'equipes', 'fuyards', 'avis', 'revelee'].forEach(k => { if (!e[k]) e[k] = {} })
  Object.keys(e.primes).forEach(n => { e.primes[n] = e.primes[n] | 0 })
  Object.keys(e.revel).forEach(n => { e.revel[n] = e.revel[n] | 0 })
  return e
}
function atheriaTraqueEcrire(server, e) { server.persistentData.putString('atheria_traque', JSON.stringify(e)) }

function atheriaTraqueJour() { return String(Math.floor((Date.now() + 4 * 3600 * 1000) / 86400000)) }

// ---------------------------------------------------------------- indice économique
var TRAQUE_FU = Java.loadClass('org.apache.commons.io.FileUtils')
function atheriaTraqueIndice(server, e) {
  var jour = atheriaTraqueJour()
  if (e.indice && e.indice.jour == jour) return e.indice.v
  var gains = {}
  try {
    for (var i = 0; i < 7; i++) {
      var f = atheriaEcoFichier(atheriaEcoJour(Date.now() - i * 86400000))
      if (!f.exists()) continue
      String(TRAQUE_FU['readFileToString(java.io.File,java.lang.String)'](f, 'UTF-8')).split('\n').forEach(l => {
        if (!l) return
        try { var o = JSON.parse(l); if (o.m > 0 && o.s != 'solde' && !/^prime_traque/.test(o.s)) gains[o.j] = (gains[o.j] || 0) + o.m } catch (x) {}
      })
    }
  } catch (x) { console.warn('[Atheria traque] indice : ' + x) }
  var l = Object.keys(gains).map(k => gains[k]).sort((a, b) => a - b)
  var med = l.length >= 3 ? l[Math.floor(l.length / 2)] : 150     // trop peu de joueurs : indice neutre
  var v = Math.round(Math.max(0.5, Math.min(4, med / 150)) * 100) / 100
  e.indice = { jour: jour, v: v, med: med, n: l.length }
  atheriaTraqueEcrire(server, e)
  return v
}

// ---------------------------------------------------------------- classement de cote
function atheriaCoteClasse(server) {
  var e = atheriaCoteEtat(server)
  return Object.keys(e.j).map(n => [n, e.j[n]]).sort((a, b) => b[1].c - a[1].c)
}
// les 3 traqués : [nom, ...] (cote ≥ 1050, cote confirmée, actifs)
function atheriaTraqueTop(server) {
  var now = Date.now()
  return atheriaCoteClasse(server).filter(x => x[1].c >= COTE.topMin && x[1].n >= COTE.provisoire && now - (x[1].vu || 0) < COTE.actifMs).slice(0, 3).map(x => x[0])
}
// vrai si cette victime ne rapporte rien (bas du classement ou cote provisoire)
function atheriaCoteSansValeur(server, nom) {
  var cl = atheriaCoteClasse(server), i = cl.map(x => x[0]).indexOf(nom)
  if (i < 0) return true
  var c = cl[i][1]
  if (c.n < COTE.provisoire || c.c < COTE.bas) return true
  return cl.length >= 6 && i >= Math.ceil(cl.length * 2 / 3)
}

// ---------------------------------------------------------------- révélation
function atheriaTraqueRefus(p, e) {
  if (!p || !p.isAlive()) return 'mort'
  if (p.isSpectator() || p.isCreative()) return 'mode'
  if (String(p.level.dimension) != 'minecraft:overworld') return 'dimension'
  if (!TRAQUE.revelerVite[p.username] && Date.now() - (TRAQUE.connexions[p.username] || 0) < TRAQUE.graceConnexionMs) return 'connexion'
  if ((e.repit[p.username] || 0) > Date.now()) return 'répit'
  if (typeof atheriaZoneSure == 'function' && atheriaZoneSure(p.level, p.x, p.z) != null) return 'zone sûre'
  if (typeof atheriaPvpProtectionMin == 'function' && atheriaPvpProtectionMin(p) > 0) return 'protégé'
  if (typeof atheriaCineProtege == 'function' && atheriaCineProtege(p)) return 'cinématique'
  if (typeof atheriaATerre == 'function' && atheriaATerre(p)) return 'à terre'
  return ''
}

function atheriaTraquePrime(server, e, nom, rang) {
  var I = atheriaTraqueIndice(server, e)
  return Math.round((TRAQUE.rangs[rang].base + TRAQUE.parRevelation * (e.revel[nom] || 0)) * I) | 0
}

function atheriaTraqueReveler(server, p, rang, e) {
  var R = TRAQUE.rangs[rang], a = Math.random() * 2 * Math.PI, d = Math.random() * R.decalage
  var cx = Math.round(p.x + Math.cos(a) * d), cz = Math.round(p.z + Math.sin(a) * d)
  var prime = atheriaTraquePrime(server, e, p.username, rang)
  e.primes[p.username] = prime
  e.revel[p.username] = (e.revel[p.username] || 0) + 1      // la suivante vaudra plus
  e.revelee[p.username] = Date.now()
  delete TRAQUE.revelerVite[p.username]
  ATHERIA_CARTE_TRAQUE = ATHERIA_CARTE_TRAQUE.filter(c => c[0] != p.username).concat([[p.username, cx, cz]])
  TRAQUE.fumees = TRAQUE.fumees.filter(f => f[5] != p.username).concat([[cx, Math.round(p.y), cz, Date.now() + TRAQUE.fumee.dureeS * 1000, 0, p.username, rang]])
  server.runCommandSilent('execute as @a at @s run playsound minecraft:item.goat_horn.sound.2 master @s ~ ~ ~ 0.8 ' + R.son)
  var place = ['1er', '2e', '3e'][rang]
  server.players.forEach(q => {
    if (q.username == p.username) atheriaHudBanniere(q, 'danger', 'Traque · ' + place + ' de la cote', 'Tu es repéré', 'Fumée et fusées au-dessus de ta zone pendant 2 minutes. ' + prime + ' bons sur ta tête. Bouge !')
    else atheriaHudBanniere(q, 'danger', 'Traque · ' + place + ' de la cote', p.username + ' est repéré', 'Suis la fumée et les fusées ' + (rang == 0 ? 'dorées' : rang == 1 ? 'argentées' : 'bronze') + ', ou ouvre ta carte. ' + prime + ' bons.')
  })
  atheriaHudRadioTous(server, 'primes', '« ' + p.username + ' (' + place + ' de la cote) repéré vers X ' + Math.round(cx / 50) * 50 + ', Z ' + Math.round(cz / 50) * 50 + '. ' + prime + ' bons pour qui l\'abat. »')
  if (typeof atheriaJournal == 'function') atheriaJournal(server, 'minecraft:spyglass', p.username + ', ' + place + ' de la cote de combat, a été repéré.', 'rouge', p.username)
  console.info('[Atheria traque] ' + p.username + ' (' + place + ') révélé, zone ' + cx + ' ' + cz + ', prime ' + prime)
}

function atheriaTraqueFumee(server) {
  var now = Date.now()
  TRAQUE.fumees = TRAQUE.fumees.filter(f => f[3] > now)
  ATHERIA_CARTE_TRAQUE = ATHERIA_CARTE_TRAQUE.filter(c => TRAQUE.fumees.some(f => f[5] == c[0]))
  TRAQUE.fumees.forEach(f => {
    var R = TRAQUE.rangs[f[6]]
    server.runCommandSilent('execute in minecraft:overworld run particle minecraft:campfire_signal_smoke ' + f[0] + ' ' + (f[1] + 3) + ' ' + f[2] + ' 1.5 1 1.5 0.03 25 force @a')
    f[4] = (f[4] || 0) + 1
    if (f[4] % 5 == 1) server.runCommandSilent('execute in minecraft:overworld run summon minecraft:firework_rocket ' + f[0] + ' ' + (f[1] + 2) + ' ' + f[2] +
      ' {LifeTime:' + TRAQUE.fumee.vie + ',FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:3,explosions:[{shape:"large_ball",colors:[I;' + R.couleurs + '],fade_colors:[I;' + R.fondu + '],has_trail:1b,has_twinkle:' + (f[6] == 0 ? '1b' : '0b') + '}]}}}}')
  })
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 40 == 7) atheriaTraqueFumee(server)
  if (server.tickCount % 20 != 3) return
  var e = atheriaTraqueEtat(server), now = Date.now(), ecrire = false
  atheriaTraqueFuites(server, e)
  // retour après une fuite : révélé tout de suite (garde-fous de lieu compris)
  Object.keys(TRAQUE.revelerVite).forEach(nom => {
    var p = server.getPlayerList().getPlayerByName(nom), top = atheriaTraqueTop(server), r = top.indexOf(nom)
    if (!p || r < 0) { delete TRAQUE.revelerVite[nom]; return }
    if (Date.now() - (TRAQUE.connexions[nom] || 0) < 30000) return     // le temps que son monde charge
    if (!atheriaTraqueRefus(p, e)) { atheriaTraqueReveler(server, p, r, e); ecrire = true }
  })
  if (now >= e.prochaine - TRAQUE.avisMs) {
    var top = atheriaTraqueTop(server)
    top.forEach((nom, r) => {
      var p = server.getPlayerList().getPlayerByName(nom)
      if (!p) return
      if (now < e.prochaine) {
        if (e.avis[nom] != e.prochaine && !atheriaTraqueRefus(p, e)) {
          e.avis[nom] = e.prochaine; ecrire = true
          atheriaHudAction(p, 'minecraft:clock', (r + 1) + (r ? 'e' : 'er') + ' de la cote : tu seras repéré dans 1 minute.', 'rouge')
        }
        return
      }
      if ((e.revelee[nom] || 0) >= e.prochaine) return   // déjà révélé pour ce créneau
      if (!atheriaTraqueRefus(p, e)) { atheriaTraqueReveler(server, p, r, e); e.revelee[nom] = Math.max(Date.now(), e.prochaine); ecrire = true }
    })
    // le créneau se ferme quand tout le monde est passé, ou au bout de 10 minutes
    if (now >= e.prochaine) {
      var tous = top.every(nom => !server.getPlayerList().getPlayerByName(nom) || (e.revelee[nom] || 0) >= e.prochaine)
      if (tous || now - e.prochaine > TRAQUE.retardMaxMs) { e.prochaine = now + TRAQUE.periodeMs; ecrire = true }
    }
  }
  if (ecrire) atheriaTraqueEcrire(server, e)
})

// ---------------------------------------------------------------- connexions, dégâts, alliances
PlayerEvents.loggedIn(event => {
  var p = event.player, server = p.server
  TRAQUE.connexions[p.username] = Date.now()
  var c = atheriaCoteEtat(server)
  atheriaCoteDe(c, p.username).vu = Date.now()
  atheriaCoteEcrire(server, c)
  var e = atheriaTraqueEtat(server)
  if (e.fuyards[p.username]) {
    // revenu à temps : pas de pénalité, mais révélé tout de suite
    delete e.fuyards[p.username]
    atheriaTraqueEcrire(server, e)
    TRAQUE.revelerVite[p.username] = true
    server.scheduleInTicks(200, () => atheriaHudAction(p, 'minecraft:spyglass', 'Tu as quitté un combat : tu es révélé dès ton retour.', 'rouge'))
  }
})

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

function atheriaTraqueAlliances(server) {
  var e = atheriaTraqueEtat(server), now = Date.now(), change = false
  server.players.forEach(p => {
    var a = typeof atheriaAllianceEquipe == 'function' ? atheriaAllianceEquipe(p) : null
    var id = a ? a.id : '', m = e.equipes[p.username]
    if (!m) { e.equipes[p.username] = { id: id, ancien: '', quitte: 0 }; change = true; return }
    if (m.id != id) { if (m.id) { m.ancien = m.id; m.quitte = now } m.id = id; change = true }
  })
  if (change) atheriaTraqueEcrire(server, e)
}
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 1200 == 600) atheriaTraqueAlliances(server)
  // déclin des absents, une fois par jour
  if (server.tickCount % 6000 == 3000) {
    var c = atheriaCoteEtat(server), j = atheriaTraqueJour()
    if (c.declin != j) {
      c.declin = j
      Object.keys(c.j).forEach(n => { var x = c.j[n]; if (Date.now() - (x.vu || 0) > COTE.actifMs) x.c = Math.round(COTE.depart + (x.c - COTE.depart) * (1 - COTE.declin)) })
      atheriaCoteEcrire(server, c)
    }
  }
})

function atheriaTraqueExAllie(e, a, b) {
  var ma = e.equipes[a], mb = e.equipes[b], now = Date.now()
  if (!ma || !mb) return false
  if (ma.ancien && ma.ancien == mb.id && now - ma.quitte < TRAQUE.exAllieMs) return true
  if (mb.ancien && mb.ancien == ma.id && now - mb.quitte < TRAQUE.exAllieMs) return true
  return false
}

// ---------------------------------------------------------------- éliminations
EntityEvents.death('minecraft:player', event => {
  var v = event.entity, src = event.source, k = src ? src.player : null
  var degats = TRAQUE.degats[v.username] || {}
  delete TRAQUE.degats[v.username]
  if (!k || !k.isPlayer() || k.uuid.equals(v.uuid)) return
  var server = k.server, now = Date.now()
  if (typeof atheriaZoneSure == 'function' && atheriaZoneSure(v.level, v.x, v.z) != null) return
  if (typeof atheriaMemeAlliance == 'function' && atheriaMemeAlliance(k, v)) return
  atheriaTraqueAlliances(server)
  var e = atheriaTraqueEtat(server)
  var dire = t => atheriaHudAction(k, 'minecraft:skeleton_skull', t, 'ambre')
  if (atheriaTraqueExAllie(e, k.username, v.username)) return dire('Vous étiez alliés il y a moins de 7 jours : rien ne compte.')
  var total = 0
  Object.keys(degats).forEach(n => { if (now - degats[n][1] < 60000) total += degats[n][0] })
  var mien = degats[k.username] && now - degats[k.username][1] < 60000 ? degats[k.username][0] : 0
  if (total > 0 && mien < total / 2) return dire('Tu n\'as pas porté l\'essentiel des coups : rien ne compte.')
  var top = atheriaTraqueTop(server), rang = top.indexOf(v.username)
  // répétitions : même paire le même jour
  var c = atheriaCoteEtat(server), jour = atheriaTraqueJour()
  if (c.rep.jour != jour) c.rep = { jour: jour }
  var paire = k.username + '|' + v.username, fois = (c.rep[paire] || 0) + 1
  c.rep[paire] = fois
  var facteur = fois == 1 ? 1 : fois == 2 ? 0.5 : 0
  var sansValeur = atheriaCoteSansValeur(server, v.username)
  var ck = atheriaCoteDe(c, k.username), cv = atheriaCoteDe(c, v.username)
  ck.n++; cv.n++; ck.vu = now; cv.vu = now
  var gain = 0, perte = 0
  if (!sansValeur && facteur > 0) {
    var attendu = 1 / (1 + Math.pow(10, (cv.c - ck.c) / 400))
    gain = COTE.k(ck) * (1 - attendu) * facteur
    if (rang >= 0) gain += TRAQUE.rangs[rang].bonus * facteur
    perte = Math.min(cv.c - COTE.plancher, gain * COTE.perteVictime)
    gain = Math.round(gain) | 0; perte = Math.max(0, Math.round(perte)) | 0
    ck.c += gain; cv.c -= perte
  }
  atheriaCoteEcrire(server, c)
  // prime du traqué (seulement s'il a été révélé et que la paire n'a pas déjà été payée aujourd'hui)
  var prime = 0
  if (rang >= 0 && e.primes[v.username] && !sansValeur) {
    if (e.payes.jour != jour) e.payes = { jour: jour }
    if (!e.payes[paire]) {
      prime = e.primes[v.username]
      e.payes[paire] = 1
    }
  }
  if (rang >= 0) {
    e.revel[v.username] = 0
    delete e.primes[v.username]
    e.repit[v.username] = now + TRAQUE.mort.repitMs
    try {
      var h = atheriaHonneurEtat(server), sc = h.scores.experience || {}
      if (sc[v.username]) { sc[v.username] = Math.floor(sc[v.username] * (1 - TRAQUE.mort.perte)); atheriaHonneurEcrire(server, h) }
    } catch (err) {}
    ATHERIA_CARTE_TRAQUE = ATHERIA_CARTE_TRAQUE.filter(x => x[0] != v.username)
    TRAQUE.fumees = TRAQUE.fumees.filter(f => f[5] != v.username)
  }
  atheriaTraqueEcrire(server, e)
  if (prime > 0) {
    if (typeof atheriaEcoDonner == 'function') atheriaEcoDonner(k, prime, 'prime_traque')
    else server.runCommandSilent('give ' + k.username + ' atheria:bon_caf ' + prime)
  }
  // ce que chacun voit (icône + chiffres, rien à lire de long)
  if (sansValeur) dire(v.username + ' est en bas du classement : ça ne rapporte rien.')
  else if (facteur == 0) dire('Tu l\'as déjà abattu deux fois aujourd\'hui : plus rien ne compte.')
  else {
    atheriaHudBanniere(k, 'quete', 'Cote de combat', '+' + gain + ' (' + ck.c + ')', prime > 0 ? 'Prime prise : ' + prime + ' bons CAF.' : v.username + ' abattu.')
    server.scheduleInTicks(60, () => { if (v.isAlive()) atheriaHudBanniere(v, 'danger', 'Cote de combat', '−' + perte + ' (' + cv.c + ')', rang >= 0 ? 'Ta prime est tombée et tu perds 10 % de tes points. 30 minutes sans être repéré.' : 'Abattu par ' + k.username + '.') })
  }
  if (prime > 0) atheriaHudRadioTous(server, 'primes', '« ' + k.username + ' a abattu ' + v.username + ' (' + (rang + 1) + (rang ? 'e' : 'er') + ' de la cote) et prend sa prime : ' + prime + ' bons CAF. »')
})

// ---------------------------------------------------------------- fuite
PlayerEvents.loggedOut(event => {
  var p = event.player, server = p.server
  try { if (!server.isRunning()) return } catch (x) {}
  var now = Date.now(), e = atheriaTraqueEtat(server)
  if (typeof atheriaZoneSure == 'function' && atheriaZoneSure(p.level, p.x, p.z) != null) return
  var top = atheriaTraqueTop(server), rang = top.indexOf(p.username)
  var d = TRAQUE.degats[p.username] || {}, chasseur = '', dernier = 0
  Object.keys(d).forEach(n => { if (d[n][1] > dernier) { dernier = d[n][1]; chasseur = n } })
  var apresRevel = rang >= 0 && now - (e.revelee[p.username] || 0) < TRAQUE.fuite.apresRevelationMs
  var apresCoup = now - dernier < TRAQUE.fuite.apresCoupMs
  if (!apresRevel && !apresCoup) return
  e.fuyards[p.username] = { t: now, chasseur: chasseur, rang: rang }
  atheriaTraqueEcrire(server, e)
  console.info('[Atheria traque] ' + p.username + ' déconnecté en plein combat (chasseur ' + (chasseur || 'aucun') + ')')
})

function atheriaTraqueFuites(server, e) {
  var now = Date.now(), change = false
  Object.keys(e.fuyards).forEach(nom => {
    var f = e.fuyards[nom]
    if (now - f.t < TRAQUE.fuite.retourMs) return
    if (server.getPlayerList().getPlayerByName(nom)) { delete e.fuyards[nom]; change = true; return }
    delete e.fuyards[nom]; change = true
    var c = atheriaCoteEtat(server), x = atheriaCoteDe(c, nom)
    var moins = f.rang >= 0 ? TRAQUE.rangs[f.rang].fuite : TRAQUE.fuite.horsTop
    x.c = Math.max(COTE.plancher, x.c - moins)
    atheriaCoteEcrire(server, c)
    var h = typeof atheriaHonneurEtat == 'function' ? atheriaHonneurEtat(server) : null
    if (h) {
      var sc = h.scores.experience || {}
      if (sc[nom]) sc[nom] = Math.floor(sc[nom] * 0.9)
      var demi = Math.floor((e.primes[nom] || 0) / 2)
      if (demi > 0 && f.chasseur) {
        e.primes[nom] -= demi
        var q = server.getPlayerList().getPlayerByName(f.chasseur)
        if (q && typeof atheriaEcoDonner == 'function') { atheriaEcoDonner(q, demi, 'prime_traque_fuite'); atheriaHudBanniere(q, 'quete', 'Traque', nom + ' a fui', 'La moitié de sa prime est pour toi : ' + demi + ' bons CAF.') }
        else atheriaHonneurDonner(h, f.chasseur, demi, [], nom + ' a fui le combat : la moitié de sa prime est pour toi')
      }
      atheriaHonneurEcrire(server, h)
    }
    atheriaHudRadioTous(server, 'primes', '« ' + nom + ' a fui le combat en se déconnectant. Sa cote baisse de ' + moins + '. »')
    if (typeof atheriaJournal == 'function') atheriaJournal(server, 'minecraft:feather', nom + ' a fui un combat en se déconnectant.', 'rouge', nom)
    console.info('[Atheria traque] fuite de ' + nom + ' : -' + moins + ' de cote')
  })
  if (change) atheriaTraqueEcrire(server, e)
}

// ---------------------------------------------------------------- texte du tableau d'honneur
// [nom, prime] des traqués qui ont une prime en cours, dans l'ordre du top 3
function atheriaTraqueAvis(server) {
  var e = atheriaTraqueEtat(server)
  return atheriaTraqueTop(server).filter(n => e.primes[n] > 0).map(n => [n, e.primes[n]])
}
function atheriaCoteTexte(server, moi) {
  var cl = atheriaCoteClasse(server), top = atheriaTraqueTop(server), e = atheriaTraqueEtat(server), c = atheriaCoteEtat(server)
  var t = top.length ? 'Cote de combat : ' + top.map((n, i) => (i + 1) + '. ' + n + ' (' + c.j[n].c + (e.primes[n] ? ', ' + e.primes[n] + ' bons' : '') + ')').join(', ') + '.' : 'Cote de combat : pas encore de top 3.'
  var i = cl.map(x => x[0]).indexOf(moi)
  return t + (i >= 0 ? ' Ta cote : ' + cl[i][1].c + (cl[i][1].n < COTE.provisoire ? ' (provisoire)' : '') + '.' : '')
}

ServerEvents.commandRegistry(event => {
  var C = event.commands, A = event.arguments
  event.register(C.literal('traque').requires(s => s.hasPermission(2))
    .then(C.literal('etat').executes(ctx => {
      var server = ctx.source.server, e = atheriaTraqueEtat(server)
      ctx.source.sendSystemMessage(Text.of('Traque : top ' + JSON.stringify(atheriaTraqueTop(server)) + ', prochaine dans ' + Math.round((e.prochaine - Date.now()) / 60000) +
        ' min, indice ' + atheriaTraqueIndice(server, e) + ' ' + JSON.stringify(e.indice) + ', primes ' + JSON.stringify(e.primes) + ', fuyards ' + JSON.stringify(e.fuyards) +
        ', cotes ' + JSON.stringify(atheriaCoteClasse(server).slice(0, 8).map(x => [x[0], x[1].c, x[1].n]))))
      return 1
    }))
    .then(C.literal('maintenant').executes(ctx => {
      var server = ctx.source.server, e = atheriaTraqueEtat(server)
      e.prochaine = Date.now()
      delete e.indice                     // recalcule l'indice économique
      atheriaTraqueEcrire(server, e)
      return 1
    }))
    .then(C.literal('cote').then(C.argument('nom', A.STRING.create(event)).then(C.argument('valeur', A.INTEGER.create(event)).then(C.argument('combats', A.INTEGER.create(event)).executes(ctx => {
      var server = ctx.source.server, c = atheriaCoteEtat(server), x = atheriaCoteDe(c, A.STRING.getResult(ctx, 'nom'))
      x.c = A.INTEGER.getResult(ctx, 'valeur'); x.n = A.INTEGER.getResult(ctx, 'combats'); x.vu = Date.now()
      atheriaCoteEcrire(server, c)
      return 1
    }))))))
})
