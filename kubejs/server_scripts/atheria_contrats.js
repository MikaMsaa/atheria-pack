// Atheria - contrats radio du jour (Mika 22/11, idée validée).
// Chaque jour (minuit, heure de La Réunion), chaque joueur reçoit 3 petits contrats tirés selon son stade :
// éliminer des infectés, explorer un lieu de l'île, fabriquer un objet d'un mod du pack, rouler en véhicule.
// Ils récompensent l'exploration et les nouveautés du pack plutôt que le jeu « classique » (principe de Mika).
// /contrats affiche la liste ; la barre d'action montre la progression ; les 3 faits = bonus.
var CONTRATS = {
  parJour: 3,
  recompense: [0, 6, 8, 10, 12, 14],   // bons CAF par contrat, selon le stade
  bonus: 10,                            // les 3 contrats du jour
  rayonLieu: 64,
  xpCompetence: 25,                     // expérience de l'arbre Survivant par contrat (40 de plus pour les trois)
}
// [type, clé, texte, cible, nombre, stade mini, tag exigé (facultatif)]
var CONTRATS_POOL = [
  ['tuer', 'humains', 'Éliminer 15 infectés humains', ['spore:inf_human', 'spore:inf_villager', 'spore:inf_wanderer', 'spore:inf_player', 'minecraft:zombie'], 15, 1],
  ['tuer', 'noyes', 'Éliminer 6 noyés', ['spore:inf_drowned', 'minecraft:drowned', 'spore:naiad'], 6, 1],
  ['tuer', 'cendreux', 'Éliminer 6 cendreux', ['spore:inf_husk', 'minecraft:husk', 'spore:thorn', 'spore:scavenger'], 6, 1],
  ['tuer', 'soldats', 'Éliminer 5 soldats infectés de la ICE', ['spore:inf_pillager', 'spore:inf_vindicator', 'spore:knight'], 5, 2],
  ['tuer', 'cracheurs', 'Éliminer 4 cracheurs', ['spore:spitter', 'spore:mephitic'], 4, 2],
  ['tuer', 'sauteurs', 'Éliminer 3 sauteurs', ['spore:leaper', 'spore:slasher', 'spore:scamper'], 3, 3],
  ['tuer', 'koro', 'Éliminer 2 Koro', ['spore:brute', 'spore:gargoyle', 'spore:ogre'], 2, 4],
  ['lieu', 'coconi', 'Faire un relevé à Coconi', [-1041, -849], 1, 1],
  ['lieu', 'total', 'Passer à la station Total de la RN1', [2791, -553], 1, 1],
  ['lieu', 'kaweni', 'Explorer Kawéni', [1503, -2369], 1, 1],
  ['lieu', 'majicavo', 'Fouiller Majicavo', [2559, -2001], 1, 1],
  ['lieu', 'mamoudzou', 'Atteindre le CHM de Mamoudzou', [2887, -1209], 1, 1],
  ['lieu', 'dembeni', 'Explorer Dembeni', [2047, 255], 1, 2],
  ['lieu', 'peage', 'Repérer le péage de la RN1', [1615, -49], 1, 2],
  ['lieu', 'somaco', 'Approcher le campus de Somaco', [4207, -705], 1, 3, 'traversee_ok'], // Petite-Terre : après la traversée (atheria_zones_histoire.js)
  ['lieu', 'handrema', 'Traverser Handrema', [1599, 2735], 1, 3],
  ['lieu', 'chirongui', 'Atteindre Chirongui', [799, 3775], 1, 3],
  ['lieu', 'sada', 'Atteindre Sada', [-3937, 511], 1, 3],
  ['lieu', 'vahibe', 'Descendre à Vahibe', [-2033, 2063], 1, 4],
  ['lieu', 'mtsamboro', 'Atteindre Mtsamboro', [-3089, -5249], 1, 4],
  ['fabriquer', 'marmite', 'Fabriquer une marmite (Farmer\'s Delight)', 'farmersdelight:cooking_pot', 1, 1],
  ['fabriquer', 'planche', 'Fabriquer une planche à découper (Farmer\'s Delight)', 'farmersdelight:cutting_board', 1, 1],
  ['fabriquer', 'sac', 'Coudre un sac à dos', 'sophisticatedbackpacks:backpack', 1, 1],
  ['fabriquer', 'alliage', 'Fabriquer 8 alliages d\'andésite (Create)', 'create:andesite_alloy', 8, 2],
  ['fabriquer', 'engrenage', 'Fabriquer 4 engrenages (Create)', 'create:cogwheel', 4, 2],
  ['rouler', 'route', 'Rouler 800 blocs en véhicule', null, 800, 1],
  // Zamani (atheria_zamani.js, Mika 1/12) : les Goblini veulent du sang, la PAF des carnivores abattus près des routes
  ['zamani', 'sang_goblini', 'Goblini : prélever le sang de 2 Zamani endormis', 'sang', 2, 2],
  ['zamani', 'chasse_paf', 'PAF : abattre un carnivore près d\'une route', 'route', 1, 2],
  ['zamani', 'apprivoiser', 'Apprivoiser un Zamani', 'apprivoiser', 1, 1]
]
var CONTRATS_ICONES = { tuer: 'minecraft:iron_sword', lieu: 'minecraft:compass', rouler: 'minecraft:minecart', sang: 'jurassicreborn:empty_syringe', route: 'jurassicreborn:dart_gun', apprivoiser: 'minecraft:saddle' }
function atheriaContratIcone(d) {
  return d[0] == 'fabriquer' ? d[3] : CONTRATS_ICONES[d[0] == 'zamani' ? d[3] : d[0]] || 'minecraft:paper'
}

function atheriaContratsJour() {
  return Math.floor((Date.now() + 4 * 3600 * 1000) / 86400000)
}

function atheriaContratsStade(p) {
  var sb = p.server.scoreboard, o = sb.getObjective('atheria_stade')
  if (!o) return 1
  var SH = Java.loadClass('net.minecraft.world.scores.ScoreHolder')
  return Math.max(1, sb.getOrCreatePlayerScore(SH.forNameOnly(p.username), o).get())
}

// tirage déterministe par joueur et par jour : un type de chaque sorte quand c'est possible
function atheriaContratsTirer(p, jour) {
  var stade = atheriaContratsStade(p)
  var graine = atheriaEniyHash(p.username + ':' + jour)
  var dispo = CONTRATS_POOL.filter(c => c[5] <= stade && (!c[6] || p.tags.contains(c[6])))
  var types = ['tuer', 'lieu', 'fabriquer', 'rouler', 'zamani']
  var debut = Math.floor(graine * types.length)
  var choisis = []
  for (var i = 0; i < types.length && choisis.length < CONTRATS.parJour; i++) {
    var t = types[(debut + i) % types.length]
    var l = dispo.filter(c => c[0] == t)
    if (!l.length) continue
    var c = l[Math.floor(atheriaEniyHash(p.username + t + jour) * l.length)]
    choisis.push({ cle: c[1], fait: 0 })
  }
  return { jour: jour, stade: stade, liste: choisis, bonus: false }
}

function atheriaContratsLire(p) {
  var jour = atheriaContratsJour()
  var brut = String(p.persistentData.getString('atheria_contrats') || '')
  var etat = null
  try { etat = brut ? JSON.parse(brut) : null } catch (e) { etat = null }
  if (!etat || etat.jour != jour) {
    etat = atheriaContratsTirer(p, jour)
    atheriaContratsEcrire(p, etat)
  }
  return etat
}

function atheriaContratsEcrire(p, etat) {
  p.persistentData.putString('atheria_contrats', JSON.stringify(etat))
}

function atheriaContratDef(cle) {
  return CONTRATS_POOL.filter(c => c[1] == cle)[0]
}

function atheriaContratsAfficher(p) {
  var etat = atheriaContratsLire(p)
  if (typeof atheriaHud === 'function') {
    // tableau des contrats à l'écran (mod atheria_hud) : icône, progression, lieu sur la carte
    var maintenant = Date.now() + 4 * 3600 * 1000
    var liste = []
    etat.liste.forEach(c => {
      var d = atheriaContratDef(c.cle)
      if (!d) return
      var icone = atheriaContratIcone(d)
      liste.push([d[2], Math.min(c.fait, d[4]), d[4], d[0], icone, d[0] == 'lieu' ? d[3] : null])
    })
    // missions de la semaine (atheria_missions_semaine.js) : sous les contrats du jour
    if (typeof atheriaMissionsLignes === 'function') try { atheriaMissionsLignes(p).forEach(l => liste.push(l)) } catch (e) { console.warn('[Atheria contrats] missions ' + e) }
    // la paie des missions de la semaine n'est pas celle des contrats : le HUD (1.1.26) l'écrit sur leurs fiches
    var semaine = null
    if (typeof MISSIONS !== 'undefined') semaine = { bons: MISSIONS.bons, xp: MISSIONS.xp, bonus: MISSIONS.bonus,
      fin: 7 * 86400000 - ((maintenant + 3 * 86400000) % (7 * 86400000)) }
    atheriaHud(p, { t: 'ecran', genre: 'contrats', json: JSON.stringify({
      // 25/12 : la paie affichée est celle qui sera versée (semaine « radio » +50 %, compétence +2), plus la paie de base
      liste: liste, recompense: Math.round(CONTRATS.recompense[etat.stade] * (atheriaSemaine() == 'radio' ? 1.5 : 1)) + (p.tags.contains('skill_debrouille_2') ? 2 : 0), bonus: CONTRATS.bonus,
      minuit: 86400000 - (maintenant % 86400000), x: p.x, z: p.z, semaine: semaine
    }) })
    return 1
  }
  p.tell(Text.gold('— Contrats du jour de Hodina FM —'))
  etat.liste.forEach(c => {
    var d = atheriaContratDef(c.cle)
    if (!d) return
    var fini = c.fait >= d[4]
    var ligne = (fini ? '✔ ' : '• ') + d[2] + (d[4] > 1 ? ' (' + Math.min(c.fait, d[4]) + '/' + d[4] + ')' : '')
    p.tell(fini ? Text.green(ligne) : Text.gray(ligne))
  })
  p.tell(Text.darkGray('Récompense : ' + CONTRATS.recompense[etat.stade] + ' bons par contrat, ' + CONTRATS.bonus + ' de plus pour les 3. Nouveaux contrats à minuit.'))
  return 1
}

function atheriaContratsAvancer(p, type, test, combien) {
  var etat = atheriaContratsLire(p), change = false
  etat.liste.forEach(c => {
    var d = atheriaContratDef(c.cle)
    if (!d || d[0] != type || c.fait >= d[4] || !test(d)) return
    c.fait = Math.min(d[4], c.fait + combien)
    change = true
    if (c.fait >= d[4]) {
      var gain = Math.round(CONTRATS.recompense[etat.stade] * (atheriaSemaine() == 'radio' ? 1.5 : 1)) + (p.tags.contains('skill_debrouille_2') ? 2 : 0)
      routeXp(p, CONTRATS.xpCompetence)
      atheriaHonneur(p, 'contrats', 1)
      p.server.runCommandSilent('give ' + p.username + ' atheria:bon_caf ' + gain)
      if (typeof atheriaEcoNoter === 'function') atheriaEcoNoter(p, 'contrats', gain)
      if (typeof atheriaAoAvancer === 'function') atheriaAoAvancer(p, 'contrats', 1)
      atheriaHudRadio(p, 'contrats', d[2] + '. ' + gain + ' bons CAF.', 'Contrat rempli :')
      p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:entity.experience_orb.pickup master @s ~ ~ ~ 0.7 1.1')
    } else if (d[4] > 1) {
      var icone = atheriaContratIcone(d)
      atheriaHudAction(p, icone, d[2] + ' : ' + c.fait + '/' + d[4], '', c.fait / d[4])
    }
  })
  if (!change) return
  if (!etat.bonus && etat.liste.every(c => { var d = atheriaContratDef(c.cle); return d && c.fait >= d[4] })) {
    etat.bonus = true
    p.server.runCommandSilent('give ' + p.username + ' atheria:bon_caf ' + CONTRATS.bonus)
    if (typeof atheriaEcoNoter === 'function') atheriaEcoNoter(p, 'contrats', CONTRATS.bonus)
    p.server.runCommandSilent('xp add ' + p.username + ' 200 points')
    routeXp(p, 40)
    atheriaHudRadio(p, 'contrats', 'Prime : ' + CONTRATS.bonus + ' bons CAF. Reviens demain.', 'Les 3 contrats du jour sont remplis.')
  }
  atheriaContratsEcrire(p, etat)
}

EntityEvents.death(event => {
  var src = event.source
  var p = src ? src.player : null
  if (!p || !p.isPlayer()) return
  var id = '' + event.entity.getEncodeId()
  atheriaContratsAvancer(p, 'tuer', d => d[3].indexOf(id) >= 0, 1)
})

ItemEvents.crafted(event => {
  var p = event.player
  if (!p) return
  var id = String(event.item.id), n = event.item.count
  atheriaContratsAvancer(p, 'fabriquer', d => d[3] == id, n)
})

// lieux et véhicule : toutes les 5 s
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 100 != 40) return
  server.players.forEach(p => {
    if (p.isSpectator()) return
    var etat = atheriaContratsLire(p)
    var d = p.persistentData
    // distance parcourue assis dans un véhicule (MTS : le joueur est passager d'un siège)
    var x = p.x, z = p.z
    // pendant une cinématique le joueur est assis sur la caméra : ce n'est pas rouler
    var enCine = false
    try { enCine = (typeof CINE_PROT === 'object' && CINE_PROT.Protection.protege(p)) || (typeof atheriaCineProtege === 'function' && atheriaCineProtege(p)) } catch (e) {}
    if (!enCine && p.isPassenger() && ('' + p.getVehicle().getType()).indexOf('jurassicreborn') < 0 && d.contains('atheria_contrat_x')) {
      var dx = x - d.getDouble('atheria_contrat_x'), dz = z - d.getDouble('atheria_contrat_z')
      var parcouru = Math.sqrt(dx * dx + dz * dz)
      if (parcouru > 2 && parcouru < 400) atheriaContratsAvancer(p, 'rouler', c => true, Math.round(parcouru))
    }
    d.putDouble('atheria_contrat_x', x)
    d.putDouble('atheria_contrat_z', z)
    var r2 = CONTRATS.rayonLieu * CONTRATS.rayonLieu
    atheriaContratsAvancer(p, 'lieu', c => { var a = x - c[3][0], b = z - c[3][1]; return a * a + b * b <= r2 }, 1)
  })
})

PlayerEvents.loggedIn(event => {
  var p = event.player
  // première heure de jeu : pas de rappel des contrats à la connexion (découverte progressive, Mika 3/12)
  if (typeof atheriaProgDebutant === 'function' && atheriaProgDebutant(p)) return
  var etat = atheriaContratsLire(p)
  var reste = etat.liste.filter(c => { var d = atheriaContratDef(c.cle); return d && c.fait < d[4] }).length
  if (reste > 0) atheriaHudRadio(p, 'contrats', 't\'attendent aujourd\'hui. Tape /contrats pour les voir.', reste + (reste > 1 ? ' contrats' : ' contrat'))
})

ServerEvents.commandRegistry(event => {
  event.register(event.commands.literal('contrats').executes(ctx => {
    var p = ctx.source.player
    return p ? atheriaContratsAfficher(p) : 0
  }))
})
