// Talkie-walkie sans pile (Mika 27/12 : « ne doivent pas dépendre de pile […] pas besoin de tenir en main […] fréquences favorites
// et savoir qui sont sur quels fréquences »).
// Le mod écoute déjà tout l'inventaire : il manquait la charge, l'allumage et un écran lisible.
//  - le réglage appartient au JOUEUR, plus à l'objet : allumé ou non, fréquence, favoris. Tout talkie de son inventaire le prend.
//  - la charge est remise à 100 chaque seconde, au même instant que la décharge du mod (toutes les 1 200) : la main ne bouge pas.
//  - avec une alliance, le premier talkie s'allume seul sur la fréquence réservée de l'alliance. Sans alliance il reste éteint :
//    le chat vocal est souvent à activation par la voix, on n'ouvre pas le micro d'un joueur à des inconnus sans son geste.
//  - la fréquence d'une alliance est réservée à ses membres. Les autres sont publiques, et l'arrivée de quelqu'un y est annoncée.
// L'écran est dans le HUD (classe Talkie). /radio l'ouvre, comme le clic droit et le bouton de l'inventaire.
var RADIO = { publique: 745, secours: 0, favorisMax: 6, nomMax: 16, rafraichir: 60, vueMax: 10 * 60 * 1000, erreurs: 0 }
var RADIO_LOC = Java.loadClass('nadumods.walkietalkie.util.WalkieLocator')
var RADIO_COMP = Java.loadClass('nadumods.walkietalkie.registry.ModDataComponents')
var RADIO_DONNEES = Java.loadClass('nadumods.walkietalkie.component.WalkieTalkieData')
var RADIO_CONF = Java.loadClass('nadumods.walkietalkie.common.config.WalkieConfigHolder')
var RADIO_ENTIER = Java.loadClass('java.lang.Integer')
var RADIO_TYPE = Java.loadClass('net.minecraft.core.component.TypedDataComponent')
var RADIO_ETATS = {}     // uuid -> réglage du joueur connecté
var RADIO_TENU = {}      // uuid -> case de la barre où un talkie était tenu à la dernière seconde (voir atheriaRadioPoser)
var RADIO_VUES = {}      // uuid -> heure d'ouverture de l'écran
var RADIO_ALLIANCES = null
var RADIO_ANNONCE = {}   // uuid -> heure de la dernière arrivée annoncée

// 745 -> « 74,5 »
function atheriaRadioTexte(f) { return Math.floor(f / 10) + ',' + (f % 10) }

function atheriaRadioEtat(p) {
  var id = String(p.uuid)
  if (RADIO_ETATS[id]) return RADIO_ETATS[id]
  var e = null
  try { e = JSON.parse(String(p.persistentData.getString('atheria_radio') || '')) } catch (x) { e = null }
  if (!e) e = { on: false, f: RADIO.publique, bip: false, choisi: false, vu: false, fav: [] }
  e.f = e.f | 0
  e.fav.forEach(x => { x.f = x.f | 0 })
  RADIO_ETATS[id] = e
  return e
}
function atheriaRadioGarder(p) { p.persistentData.putString('atheria_radio', JSON.stringify(atheriaRadioEtat(p))) }

function atheriaRadioAlliances(server) {
  if (RADIO_ALLIANCES) return RADIO_ALLIANCES
  var e = null
  try { e = JSON.parse(String(server.persistentData.getString('atheria_radio_alliances') || '')) } catch (x) { e = null }
  if (!e) e = {}
  Object.keys(e).forEach(k => { e[k] = e[k] | 0 })
  RADIO_ALLIANCES = e
  return e
}

// { id, nom, f, rvb } de l'alliance du joueur, ou null s'il est seul ; elle reçoit sa fréquence la première fois
function atheriaRadioAlliance(p) {
  var a = atheriaAlliance(p)
  if (a.id == String(p.uuid)) return null
  var e = atheriaRadioAlliances(p.server)
  if (e[a.id] == null) {
    var prises = Object.keys(e).map(k => e[k]), f
    p.server.players.forEach(q => { prises.push(atheriaRadioEtat(q).f) })
    do { f = 1000 + Math.floor(Math.random() * 8000) } while (prises.indexOf(f) >= 0)
    e[a.id] = f
    p.server.persistentData.putString('atheria_radio_alliances', JSON.stringify(e))
  }
  return { id: a.id, nom: a.nom, f: e[a.id], rvb: atheriaAllianceCouleur(p.server, a.id).rvb }
}

// identifiant de l'alliance qui réserve cette fréquence, ou null ; une alliance dissoute rend la sienne
function atheriaRadioReservee(server, f) {
  var e = atheriaRadioAlliances(server), id = null
  Object.keys(e).forEach(k => { if (e[k] == f) id = k })
  if (id == null || atheriaAllianceExiste(id)) return id
  delete e[id]
  server.persistentData.putString('atheria_radio_alliances', JSON.stringify(e))
  return null
}

function atheriaRadioSurLesOndes(p) { return atheriaRadioEtat(p).on && RADIO_LOC.getAllWalkies(p).size() > 0 }

// met le réglage du joueur sur tous ses talkies ; neuf : le réglage vient de changer, l'objet est donc en retard sur lui
function atheriaRadioPoser(p, neuf) {
  var l = RADIO_LOC.getAllWalkies(p), id = String(p.uuid)
  if (l.isEmpty()) { delete RADIO_TENU[id]; return }
  var e = atheriaRadioEtat(p), al = atheriaRadioAlliance(p), comp = RADIO_COMP.WALKIE_TALKIE_DATA.get(), avant = e.on + '/' + e.f
  // l'écran d'origine du mod (page musique) règle encore l'objet tenu : s'il l'était déjà il y a une seconde, on garde son choix
  var d = p.getMainHandItem().get(comp), place = p.inventory.selected | 0
  if (!neuf && d != null && RADIO_TENU[id] === place && (d.frequency() != e.f || d.powered() != e.on)) {
    var garde = atheriaRadioReservee(p.server, d.frequency())
    if (garde == null || (al && garde == al.id)) e.f = d.frequency()
    e.on = d.powered(); e.choisi = true
  }
  if (d != null) RADIO_TENU[id] = place
  else delete RADIO_TENU[id]
  if (!e.vu) {
    e.vu = true
    // un talkie déjà allumé avant cette mise à jour garde sa fréquence
    var ancien = null
    for (var i = 0; i < l.size(); i++) { var o = l.get(i).get(comp); if (o != null && o.powered()) { ancien = o; break } }
    if (ancien) { e.on = true; e.choisi = true; e.f = ancien.frequency() }
    else if (al) { e.on = true; e.f = al.f }
    atheriaHudNote(p, 'Talkie-walkie', (e.on ? 'Il est allumé sur la fréquence ' + atheriaRadioTexte(e.f) + (al && e.f == al.f ? ', réservée à ton alliance' : '') + '. ' : 'Il est éteint. ')
      + 'Il marche sans pile et sans le tenir en main. Clic droit, ou le bouton Radio de l\'inventaire, pour le régler.', '')
  } else if (al && !e.choisi && !e.on) {   // il vient d'entrer dans une alliance et n'a jamais touché à sa radio
    e.on = true; e.f = al.f
    atheriaHudAction(p, 'walkietalkie:walkie_talkie', 'Talkie allumé sur la fréquence de ton alliance : ' + atheriaRadioTexte(e.f), 'vert')
  }
  // il a quitté l'alliance dont il écoutait la fréquence
  var r = atheriaRadioReservee(p.server, e.f)
  if (r != null && (!al || r != al.id)) {
    e.f = al ? al.f : RADIO.publique
    if (!al) { e.on = false; e.choisi = false; atheriaHudAction(p, 'walkietalkie:walkie_talkie', 'Talkie éteint : tu n\'es plus dans cette alliance', 'ambre') }
  }
  if (avant != e.on + '/' + e.f) atheriaRadioGarder(p)
  for (var j = 0; j < l.size(); j++) {
    var s = l.get(j), v = s.get(comp)
    if (v != null && v.charge() == 100 && v.frequency() == e.f && v.powered() == e.on && v.signalBeepEnabled() == e.bip) continue
    // le « set » de KubeJS passe par du JSON et refuse les données de ce mod : on écrit dans la pile par le jeu lui-même
    RADIO_TYPE.createUnchecked(comp, new RADIO_DONNEES(e.f, e.on, 100, e.bip)).applyTo(s.getComponents())
    RADIO_TYPE.createUnchecked(RADIO_COMP.ENERGY.get(), RADIO_ENTIER.valueOf(10000)).applyTo(s.getComponents())
  }
}

function atheriaRadioEcran(p, maj) {
  var e = atheriaRadioEtat(p), al = atheriaRadioAlliance(p), ondes = {}, conf = RADIO_CONF.get()
  p.server.players.forEach(q => {
    if (!atheriaRadioSurLesOndes(q)) return
    var f = atheriaRadioEtat(q).f, b = al && atheriaAlliance(q).id == al.id
    if (!ondes[f]) {
      var r = atheriaRadioReservee(p.server, f), c = r ? atheriaAllianceCouleur(p.server, r).rvb : -1
      ondes[f] = { f: f, nom: r ? atheriaAlliance(q).nom : '', rvb: c, ferme: r && (!al || r != al.id) ? 1 : 0, j: [] }
    }
    // à portée ou trop loin : dit seulement pour les siens, la distance d'un inconnu ne se donne pas
    var loin = -1
    if (b && !q.equals(p)) {
      var portee = conf.range() * (p.y < 30 || q.y < 30 ? conf.undergroundRangeMultiplier() : 1)
      loin = f == RADIO.secours || (String(p.level.dimension) == String(q.level.dimension) && p.distanceToSqr(q) <= portee * portee) ? 0 : 1
    }
    ondes[f].j.push([String(q.username), loin])
  })
  atheriaHud(p, { t: 'ecran', genre: 'talkie', json: JSON.stringify({
    maj: !!maj, a: RADIO_LOC.getAllWalkies(p).size() > 0 ? 1 : 0, on: e.on ? 1 : 0, f: e.f, bip: e.bip ? 1 : 0, moi: String(p.username),
    tenu: String(p.getMainHandItem().id) == 'walkietalkie:walkie_talkie' ? 1 : 0,
    fav: e.fav, favMax: RADIO.favorisMax, nomMax: RADIO.nomMax, al: al ? { f: al.f, nom: al.nom, rvb: al.rvb } : null, secours: RADIO.secours,
    ondes: Object.keys(ondes).map(k => ondes[k]), portee: conf.range(), sousSol: Math.round(conf.range() * conf.undergroundRangeMultiplier())
  }) })
}

// après tout changement : l'objet, l'écran du joueur et celui de tous ceux qui l'ont ouvert
function atheriaRadioChange(p) {
  atheriaRadioGarder(p)
  atheriaRadioPoser(p, true)
  p.server.players.forEach(q => { if (RADIO_VUES[String(q.uuid)]) atheriaRadioEcran(q, true) })
}

function atheriaRadioRefus(p, texte) { atheriaHudActionDemandee(p, 'walkietalkie:walkie_talkie', texte, 'rouge'); return 0 }

function atheriaRadioRegler(p, f) {
  var e = atheriaRadioEtat(p), al = atheriaRadioAlliance(p), r = atheriaRadioReservee(p.server, f)
  if (r != null && (!al || r != al.id)) { atheriaRadioEcran(p, true); return atheriaRadioRefus(p, 'Fréquence réservée à une autre alliance') }
  var change = !e.on || e.f != f
  e.on = true; e.f = f; e.choisi = true
  atheriaRadioChange(p)
  // personne n'écoute en cachette : l'arrivée est dite à ceux qui y sont (1 fois par 10 s au plus, contre le harcèlement)
  var id = String(p.uuid), t = Date.now()
  if (change && r == null && atheriaRadioSurLesOndes(p) && t - (RADIO_ANNONCE[id] || 0) > 10000) {
    RADIO_ANNONCE[id] = t
    p.server.players.forEach(q => {
      if (!q.equals(p) && atheriaRadioEtat(q).f == f && atheriaRadioSurLesOndes(q)) atheriaHudAction(q, 'walkietalkie:walkie_talkie', p.username + ' arrive sur la fréquence ' + atheriaRadioTexte(f), '')
    })
  }
  return 1
}

ServerEvents.tick(event => {
  event.server.players.forEach(p => {
    // 1 200 (décharge du mod) est un multiple de 20 : la charge est rendue dans le même instant
    if (p.tickCount % 20 == 0) try { atheriaRadioPoser(p) } catch (x) { if (RADIO.erreurs++ < 5) console.error('[Atheria radio] ' + x) }
    var id = String(p.uuid)
    if (RADIO_VUES[id] && p.tickCount % RADIO.rafraichir == 0) {
      if (Date.now() - RADIO_VUES[id] > RADIO.vueMax) delete RADIO_VUES[id]
      else atheriaRadioEcran(p, true)
    }
  })
})
PlayerEvents.loggedOut(event => {
  var id = String(event.player.uuid);
  [RADIO_ETATS, RADIO_TENU, RADIO_VUES, RADIO_ANNONCE].forEach(m => { delete m[id] })
})
ServerEvents.loaded(event => { RADIO_ALLIANCES = null })

ServerEvents.recipes(event => {
  event.remove({ output: 'walkietalkie:battery' })
  event.remove({ output: 'walkietalkie:walkie_talkie' })
  event.shaped('walkietalkie:walkie_talkie', ['  I', ' RI', ' C '], { I: 'minecraft:iron_ingot', R: 'minecraft:redstone', C: 'minecraft:copper_ingot' }).id('atheria:talkie_walkie')
  // les piles déjà trouvées ne sont pas perdues
  event.shapeless('8x minecraft:iron_nugget', ['walkietalkie:battery']).id('atheria:pile_recyclee')
})

ServerEvents.commandRegistry(event => {
  var C = event.commands, A = event.arguments
  var jeu = fn => ctx => { var p = ctx.source.player; return p ? fn(p, ctx) : 0 }
  var freq = () => C.argument('frequence', A.INTEGER.create(event)), lire = ctx => Math.max(0, Math.min(9999, A.INTEGER.getResult(ctx, 'frequence')))
  event.register(C.literal('radio')
    .executes(jeu(p => { RADIO_VUES[String(p.uuid)] = Date.now(); atheriaRadioPoser(p); atheriaRadioEcran(p, false); return 1 }))
    .then(C.literal('fermer').executes(jeu(p => { delete RADIO_VUES[String(p.uuid)]; return 1 })))
    .then(C.literal('marche').executes(jeu(p => atheriaRadioRegler(p, atheriaRadioEtat(p).f))))
    .then(C.literal('arret').executes(jeu(p => { var e = atheriaRadioEtat(p); e.on = false; e.choisi = true; atheriaRadioChange(p); return 1 })))
    .then(C.literal('bip').executes(jeu(p => { var e = atheriaRadioEtat(p); e.bip = !e.bip; atheriaRadioChange(p); return 1 })))
    .then(C.literal('regler').then(freq().executes(jeu((p, ctx) => atheriaRadioRegler(p, lire(ctx))))))
    .then(C.literal('oublier').then(freq().executes(jeu((p, ctx) => {
      var e = atheriaRadioEtat(p), f = lire(ctx)
      e.fav = e.fav.filter(x => x.f != f)
      atheriaRadioChange(p)
      return 1
    }))))
    .then(C.literal('favori').then(freq().then(C.argument('nom', A.GREEDY_STRING.create(event)).executes(jeu((p, ctx) => {
      var e = atheriaRadioEtat(p), f = lire(ctx), nom = String(A.GREEDY_STRING.getResult(ctx, 'nom')).replace(/[^0-9A-Za-zÀ-ÿ '\-]/g, '').trim().substring(0, RADIO.nomMax)
      var deja = e.fav.filter(x => x.f == f)[0]
      if (deja) deja.n = nom
      else if (e.fav.length >= RADIO.favorisMax) return atheriaRadioRefus(p, RADIO.favorisMax + ' favoris au plus')
      else e.fav.push({ f: f, n: nom })
      atheriaRadioChange(p)
      return 1
    }))))))
})
