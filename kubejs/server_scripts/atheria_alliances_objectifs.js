// Atheria - objectifs communs des alliances (Mika 6/12 : « donner plus d'objectifs communs : contrats d'équipe et
// avant-postes à tenir »). Le PvP coupé les premières heures, les alliances de 4 et les primes existent déjà.
// 1. CONTRATS D'ALLIANCE de la semaine (lundi minuit, heure de La Réunion) : chaque alliance d'au moins 2 joueurs
//    (équipe FTB Teams) tire 3 contrats que tous ses membres font avancer ensemble. Chacun rempli paye CHAQUE membre,
//    même hors ligne (il touche à sa reconnexion) ; les 3 remplis donnent en plus une caisse d'alliance à chacun.
//    /alliance_contrats montre la liste et l'avancée (carnet à gauche de l'écran).
// 2. AVANT-POSTES À TENIR : un avant-poste tenu (atheria_avantpostes.js) se fait attaquer de temps en temps par des
//    infectés quand un membre de l'alliance qui le tient est dans le coin (80 blocs). Repousser l'attaque en moins de
//    5 minutes paye chaque membre présent et compte pour le contrat « Tenir les avant-postes ». Échouer ne fait rien
//    perdre : l'attaque se disperse. Au plus une attaque toutes les 90 minutes par avant-poste.
var ALLIANCE_OBJ = {
  parSemaine: 3,
  bons: 15,
  caisse: [['atheria:trousse_soins', 2], ['atheria:ration', 4], ['tacz:ammo[minecraft:custom_data={AmmoId:"tacz:9mm"}]', 30], ['atheria:filtre', 2]],
  // [clé, texte (« N » = objectif), objectif par membre (au moins 2 membres comptés), objectif fixe]
  pool: [
    ['infectes', 'Abattre N infectés, à plusieurs', 60, 0],
    ['contrats', 'Remplir N contrats de Hodina FM', 6, 0],
    ['horde', 'Repousser une horde sans mourir (N membres)', 0, 2],
    ['avantposte', 'Repousser N attaques sur vos avant-postes', 0, 2],
    ['raid', 'Repousser N raids sur vos bases', 0, 2],
    ['danger', 'Passer N minutes dans les zones les plus dangereuses (palier 5)', 15, 0],
    ['eniy', 'Rapporter N bons de butin à Eniy', 40, 0]
  ],
  attaque: { verifTicks: 12000, chance: 0.35, delaiMs: 90 * 60 * 1000, rayon: 80, base: 5, parMembre: 2, dureeMs: 5 * 60 * 1000, bons: 6 },
  attaques: {}
}

// ---------------------------------------------------------------- alliances
function atheriaAllianceEquipe(p) {
  try {
    var api = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI').api()
    if (!api.isManagerLoaded()) return null
    var t = api.getManager().getTeamForPlayerID(p.uuid)
    if (!t.isPresent() || t.get().isPlayerTeam()) return null
    var team = t.get(), membres = []
    team.getMembers().forEach(u => membres.push(String(u)))
    return { id: String(team.getId()), nom: String(team.getName().getString()), membres: membres }
  } catch (e) {
    return null
  }
}

function atheriaAoLire(server) {
  var brut = String(server.persistentData.getString('atheria_alliances_obj') || ''), e = null
  try { e = brut ? JSON.parse(brut) : null } catch (x) { e = null }
  var w = atheriaEniySemaine()
  if (e && e.semaine != w) atheriaAoClassement(server, e)
  if (!e || e.semaine != w) e = { semaine: w, equipes: {} }
  return e
}

// Classement de la semaine finie (audit 6/12 : l'habitué veut voir où il en est face aux autres) : contrats remplis,
// puis avancée moyenne. Annoncé à la radio et au journal de l'île, gardé pour la note des contrats.
function atheriaAoClassement(server, e) {
  try {
    // atheriaAoLire est appelé souvent : une seule annonce par semaine finie
    if (String(server.persistentData.getString('atheria_alliances_classement_sem')) == String(e.semaine)) return
    server.persistentData.putString('atheria_alliances_classement_sem', String(e.semaine))
    var liste = Object.keys(e.equipes || {}).map(id => {
      var f = e.equipes[id], faits = 0, avance = 0
      f.c.forEach(c => { if (c.fini) faits++; avance += Math.min(1, c.n / Math.max(1, c.but)) })
      return { nom: f.nom, faits: faits, avance: avance / Math.max(1, f.c.length) }
    }).filter(x => x.avance > 0)
    if (liste.length == 0) return
    liste.sort((a, b) => b.faits - a.faits || b.avance - a.avance)
    var texte = liste.slice(0, 3).map((x, i) => (i + 1) + '. ' + x.nom + ' (' + x.faits + '/' + ALLIANCE_OBJ.parSemaine + ')').join('   ')
    server.persistentData.putString('atheria_alliances_classement', texte)
    // revue du 16/12 : un seul classement des alliances passe à la radio le lundi, celui de la renommée
    // (atheria_alliance_renommee.js), où un contrat rempli compte pour 5 points. Celui-ci reste dans la note des contrats.
    console.info('[Atheria alliances] classement : ' + texte)
  } catch (x) {
    console.error('[Atheria alliances] classement : ' + x)
  }
}

function atheriaAoEcrire(server, e) {
  server.persistentData.putString('atheria_alliances_obj', JSON.stringify(e))
}

// contrats de la semaine de cette alliance (tirés une fois, au premier passage)
function atheriaAoFiche(e, eq) {
  var f = e.equipes[eq.id]
  var n = Math.min(4, Math.max(2, eq.membres.length))
  if (!f) {
    var pool = ALLIANCE_OBJ.pool.slice(), choisis = []
    var graine = eq.id + ':' + e.semaine
    for (var i = 0; i < ALLIANCE_OBJ.parSemaine && pool.length > 0; i++) {
      var k = Math.floor(atheriaEniyHash(graine + i) * pool.length)
      var c = pool.splice(k, 1)[0]
      choisis.push({ k: c[0], but: c[3] > 0 ? c[3] : c[2] * n, n: 0, fini: false })
    }
    f = { nom: eq.nom, c: choisis, payes: {}, caisse: {} }
    e.equipes[eq.id] = f
  }
  f.nom = eq.nom
  return f
}

function atheriaAoTexte(c) {
  var def = ALLIANCE_OBJ.pool.filter(x => x[0] == c.k)[0]
  return def ? def[1].replace('N', c.but) : c.k
}

// fait avancer le contrat « cle » de l'alliance du joueur de « n »
function atheriaAoAvancer(p, cle, n) {
  try {
    var eq = atheriaAllianceEquipe(p)
    if (!eq || eq.membres.length < 2) return
    var server = p.server, e = atheriaAoLire(server), f = atheriaAoFiche(e, eq), change = false
    f.c.forEach(c => {
      if (c.k != cle || c.fini) return
      c.n = Math.min(c.but, c.n + n)
      change = true
      if (c.n >= c.but) {
        c.fini = true
        // triche du 25/12 : seuls les membres présents dans l'alliance quand le contrat est rempli le touchent
        // (un joueur qui rejoignait une alliance aux contrats finis touchait 45 bons et la caisse, d'alliance en alliance)
        c.ayants = eq.membres.slice()
        if (typeof atheriaRenommee === 'function') atheriaRenommee(server, eq.id, eq.nom, 'contrat')
        eq.membres.forEach(u => {
          var q = server.getPlayerList().getPlayer(Java.loadClass('java.util.UUID').fromString(u))
          if (q) atheriaHudBanniere(q, 'quete', 'Contrat d\'alliance rempli', eq.nom, atheriaAoTexte(c) + ' : ' + ALLIANCE_OBJ.bons + ' bons CAF pour chaque membre.')
        })
        if (typeof atheriaJournal === 'function') atheriaJournal(server, 'minecraft:white_banner', 'L\'alliance ' + eq.nom + ' a rempli un contrat : ' + atheriaAoTexte(c) + '.', 'bleu')
      }
    })
    if (change) { atheriaAoEcrire(server, e); atheriaAoPayer(server, e, eq) }
  } catch (x) {
    console.error('[Atheria alliances] ' + x)
  }
}

// Plafond par joueur et par semaine, toutes alliances confondues (25/12 : dissoudre puis recréer l'alliance donnait 3
// nouveaux contrats ; changer d'alliance faisait toucher ceux des autres) : 3 contrats payés et 1 caisse.
function atheriaAoQuota(q, semaine) {
  var d = q.persistentData, o = null
  try { o = JSON.parse(String(d.getString('atheria_ao_quota') || '')) } catch (x) { o = null }
  if (!o || o.s != semaine) o = { s: semaine, n: 0, caisse: false }
  return o
}

// paye les membres connectés de ce qui leur revient (contrats remplis pas encore touchés)
function atheriaAoPayer(server, e, eq) {
  var f = e.equipes[eq.id]
  if (!f) return
  var change = false
  eq.membres.forEach(u => {
    var q = server.getPlayerList().getPlayer(Java.loadClass('java.util.UUID').fromString(u))
    if (!q) return
    // contrats remplis pendant qu'il était membre (fiches d'avant le 25/12 sans liste : tous les membres actuels)
    var siens = f.c.filter(c => c.fini && (!c.ayants || c.ayants.indexOf(u) >= 0))
    var deja = f.payes[u] || 0, finis = siens.length, quota = atheriaAoQuota(q, e.semaine)
    if (finis > deja) {
      var dus = Math.min(finis - deja, Math.max(0, ALLIANCE_OBJ.parSemaine - quota.n))
      if (dus > 0) atheriaEcoDonner(q, dus * ALLIANCE_OBJ.bons, 'alliance_contrat')
      quota.n += dus
      f.payes[u] = finis
      q.persistentData.putString('atheria_ao_quota', JSON.stringify(quota))
      change = true
    }
    if (finis >= f.c.length && !f.caisse[u]) {
      f.caisse[u] = true
      change = true
      if (quota.caisse) return
      quota.caisse = true
      q.persistentData.putString('atheria_ao_quota', JSON.stringify(quota))
      ALLIANCE_OBJ.caisse.forEach(o => server.runCommandSilent('give ' + q.username + ' ' + o[0] + ' ' + o[1]))
      atheriaHudBanniere(q, 'fin', 'Semaine d\'alliance', 'Les 3 contrats sont remplis', 'Une caisse d\'alliance t\'attend dans ton sac : soins, rations, munitions et filtres.')
      change = true
    }
  })
  if (change) atheriaAoEcrire(server, e)
}

function atheriaAoMontrer(p) {
  var eq = atheriaAllianceEquipe(p)
  if (!eq || eq.membres.length < 2) {
    atheriaHudNoteDemandee(p, 'Contrats d\'alliance', 'Rejoins ou crée une alliance d\'au moins 2 joueurs (touche des équipes, ou /ftbteams) : chaque semaine, elle reçoit 3 contrats à remplir ensemble.', '')
    return 1
  }
  var e = atheriaAoLire(p.server), f = atheriaAoFiche(e, eq)
  atheriaAoEcrire(p.server, e)
  var lignes = f.c.map(c => (c.fini ? '[fait] ' : '[' + c.n + '/' + c.but + '] ') + atheriaAoTexte(c))
  lignes.push('Chaque contrat : ' + ALLIANCE_OBJ.bons + ' bons par membre. Les 3 : une caisse d\'alliance. Nouveaux contrats lundi.')
  var classement = String(p.server.persistentData.getString('atheria_alliances_classement') || '')
  if (classement) lignes.push('Semaine dernière : ' + classement)
  atheriaHudNoteDemandee(p, 'Alliance ' + eq.nom, lignes.join('\n'), f.c.filter(c => c.fini).length + '/' + f.c.length)
  return 1
}

ServerEvents.commandRegistry(event => {
  event.register(event.commands.literal('alliance_contrats').executes(ctx => ctx.source.player ? atheriaAoMontrer(ctx.source.player) : 0))
})

PlayerEvents.loggedIn(event => {
  var p = event.player
  p.server.scheduleInTicks(300, () => {
    var eq = atheriaAllianceEquipe(p)
    if (eq && eq.membres.length >= 2) atheriaAoPayer(p.server, atheriaAoLire(p.server), eq)
  })
})

// infectés abattus
EntityEvents.death(event => {
  var e = event.entity, src = event.source, t = src ? src.actual : null
  if (!t || !t.isPlayer() || e.isPlayer() || typeof bruitEstInfecte !== 'function' || !bruitEstInfecte(e)) return
  atheriaAoAvancer(t, 'infectes', 1)
})

// minutes en palier 5
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 1200 != 333 || typeof atheriaPalierLieu !== 'function') return
  server.players.forEach(p => {
    if (!p.isAlive() || p.isCreative() || ('' + p.level.dimension) != 'minecraft:overworld') return
    if (atheriaPalierLieu(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)) >= 5) atheriaAoAvancer(p, 'danger', 1)
  })
})

// ---------------------------------------------------------------- attaques des avant-postes
function atheriaAoAttaqueMobs(level, tag) {
  var l = []
  level.getEntities().forEach(m => { if (m.tags.contains(tag) && m.isAlive()) l.push(m) })
  return l
}

function atheriaAoDefenseurs(server, l, allianceId) {
  var r2 = ALLIANCE_OBJ.attaque.rayon * ALLIANCE_OBJ.attaque.rayon, out = []
  server.overworld().getPlayers().forEach(q => {
    if (!q.isAlive() || q.isSpectator() || q.isCreative()) return
    var dx = q.x - l[2], dz = q.z - l[3]
    if (dx * dx + dz * dz <= r2 && atheriaAlliance(q).id == allianceId) out.push(q)
  })
  return out
}

function atheriaAoAttaquer(server, l, s, force) {
  var A = ALLIANCE_OBJ.attaque, cle = l[0]
  if (ALLIANCE_OBJ.attaques[cle]) return false
  var def = atheriaAoDefenseurs(server, l, s.tenu)
  if (def.length == 0) return false
  var level = server.overworld(), HM = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types'), BP = Java.loadClass('net.minecraft.core.BlockPos')
  var a = Math.random() * Math.PI * 2, x = Math.floor(l[2] + Math.cos(a) * 30), z = Math.floor(l[3] + Math.sin(a) * 30)
  if (!level.isLoaded(BP.containing(x, 64, z))) return false
  var y = level.getHeight(HM.MOTION_BLOCKING_NO_LEAVES, x, z)
  var stade = 1
  def.forEach(q => { var st = typeof atheriaStadeLu === 'function' ? atheriaStadeLu(q) : 1; if (st > stade) stade = st })
  var n = A.base + A.parMembre * Math.min(4, def.length), tag = 'atheria_ap_attaque_' + cle
  for (var i = 0; i < n; i++) {
    var m = level.createEntity(typeof atheriaRaidTirer === 'function' ? atheriaRaidTirer(stade) : 'minecraft:zombie')
    if (!m) continue
    m.setPos(x + 0.5 + (Math.random() - 0.5) * 6, y, z + 0.5 + (Math.random() - 0.5) * 6)
    m.addTag('atheria_raid'); m.addTag(tag)
    m.spawn()
    m.getNavigation().moveTo(l[2] + 0.5, y, l[3] + 0.5, 1.0)
  }
  ALLIANCE_OBJ.attaques[cle] = { debut: Date.now(), tag: tag, alliance: s.tenu, l: l }
  server.persistentData.putLong('atheria_ap_attaque_' + cle, Date.now())
  def.forEach(q => atheriaHudBanniere(q, 'danger', 'Avant-poste', 'Attaque sur ' + l[1], 'Des infectés montent sur l\'avant-poste. Tenez la position : chaque défenseur présent sera payé.'))
  return true
}

function atheriaAoAttaqueFin(server, cle, gagne) {
  var at = ALLIANCE_OBJ.attaques[cle]
  if (!at) return
  delete ALLIANCE_OBJ.attaques[cle]
  atheriaAoAttaqueMobs(server.overworld(), at.tag).forEach(m => m.discard())
  var def = atheriaAoDefenseurs(server, at.l, at.alliance)
  if (!gagne) { def.forEach(q => atheriaHudAction(q, 'minecraft:white_banner', 'L\'attaque sur ' + at.l[1] + ' s\'est dispersée.', 'ambre')); return }
  def.forEach(q => {
    atheriaEcoDonner(q, ALLIANCE_OBJ.attaque.bons, 'avantposte_defense')
    atheriaHudBanniere(q, 'fin', 'Avant-poste', at.l[1] + ' tient', ALLIANCE_OBJ.attaque.bons + ' bons CAF pour la défense.')
  })
  if (def.length > 0) atheriaAoAvancer(def[0], 'avantposte', 1)
  if (def.length > 0 && typeof atheriaRenommeeJoueur === 'function') atheriaRenommeeJoueur(def[0], 'avantposte_defense')
  // l'avant-poste défendu compte comme visité (atheria_avantpostes.js : abandon après 24 h sans visite)
  var e = atheriaApEtat(server)
  if (e[cle] && e[cle].tenu == at.alliance) { e[cle].vu = Date.now(); atheriaApEcrire(server, e) }
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 100 == 81) {
    Object.keys(ALLIANCE_OBJ.attaques).forEach(cle => {
      var at = ALLIANCE_OBJ.attaques[cle]
      if (Date.now() - at.debut > ALLIANCE_OBJ.attaque.dureeMs || atheriaAoDefenseurs(server, at.l, at.alliance).length == 0) { atheriaAoAttaqueFin(server, cle, false); return }
      var mobs = atheriaAoAttaqueMobs(server.overworld(), at.tag)
      if (mobs.length == 0) { atheriaAoAttaqueFin(server, cle, true); return }
      mobs.forEach(m => { if (!m.getTarget || m.getTarget() == null) m.getNavigation().moveTo(at.l[2] + 0.5, m.y, at.l[3] + 0.5, 1.0) })
    })
  }
  if (server.tickCount % ALLIANCE_OBJ.attaque.verifTicks != 777 || typeof AP === 'undefined') return
  var e = atheriaApEtat(server)
  AP.lieux.forEach(l => {
    var s = e[l[0]]
    if (!s || !s.tenu) return
    if (Date.now() - server.persistentData.getLong('atheria_ap_attaque_' + l[0]) < ALLIANCE_OBJ.attaque.delaiMs) return
    if (Math.random() >= ALLIANCE_OBJ.attaque.chance) return
    try { atheriaAoAttaquer(server, l, s, false) } catch (x) { console.error('[Atheria avant-postes] attaque : ' + x) }
  })
})

ServerEvents.commandRegistry(event => {
  var Commands = event.commands
  event.register(Commands.literal('atheria_alliances').requires(s => s.hasPermission(2))
    .then(Commands.literal('attaque').executes(ctx => {
      var server = ctx.source.server, e = atheriaApEtat(server), n = 0
      AP.lieux.forEach(l => { if (e[l[0]].tenu && atheriaAoAttaquer(server, l, e[l[0]], true)) n++ })
      return n
    }))
    .then(Commands.literal('avancer').then(Commands.argument('cle', event.arguments.STRING.create(event)).executes(ctx => {
      var p = ctx.source.player
      if (p) atheriaAoAvancer(p, String(event.arguments.STRING.getResult(ctx, 'cle')), 1000)
      return 1
    }))))
})
