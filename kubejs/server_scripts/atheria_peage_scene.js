// Atheria - démo PNJ vivants 3 (Mika 3/12, plan https://claude.ai/artifact/WaFV7AS8rQ2p4JwRuW71fy) : l'embuscade du
// péage de la RN1. Le joueur refuse de payer Bacar (« Je paye rien du tout. ») :
//  1. cinématique quete_peage_embuscade : Vinicius recule derrière les cabines et siffle, les Coupeurs en sortent ;
//  2. combat : bannière « Abats Vinicius », compteur des Coupeurs restants au-dessus de la barre d'objets ;
//  3. à mi-combat (moitié des Coupeurs à terre, ou 35 s), un tireur touche les fûts d'essence : explosion (sans casser
//     de bloc), fumée et feu ; le bruit attire une horde depuis la forêt, l'objectif devient « Tiens 60 s ou fuis » ;
//  4. Vinicius tombe : ralenti de 2 s (seulement si tous les joueurs en ligne sont au péage, sinon caméra seule),
//     puis Bacar lève les mains et vient parler au joueur (nœud q_ch2_peage_vaincu de bacar_b.json).
// En alliance, la scène se joue une fois pour tous les membres présents à moins de 48 blocs. Un joueur mort, parti à
// plus de 90 blocs ou déconnecté sort de la scène ; quand il n'en reste aucun, tout est nettoyé (Coupeurs, horde, fûts).
// Une seule scène à la fois sur le serveur. /atheria_peage lancer <joueur> | arreter | etat
var PEAGE = {
  centre: [1616.5, 69, -40.5],
  vinicius: 'dialogue.vinicius',
  bacar: 'dialogue.bacar_b',
  repli: [1610.5, 69, -40.5],            // Vinicius recule derrière les cabines
  cabines: [[1615.5, 70, -48.5], [1617.5, 70, -36.5], [1615.5, 70, -42.5], [1617.5, 70, -30.5], [1615.5, 70, -48.5], [1617.5, 70, -36.5]],
  futs: [1623.5, 69, -46.5],
  horde: { x: [1596, 1640], z: -74, nombre: 14, duree: 60 },
  rayonEquipe: 48,
  rayonFuite: 90,
  scene: null
}

function peageJ() {
  if (!PEAGE.J) PEAGE.J = { AABB: Java.loadClass('net.minecraft.world.phys.AABB'), EI: Java.loadClass('net.minecraft.world.level.Level$ExplosionInteraction') }
  return PEAGE.J
}

function peageTrouver(level, tag) {
  var c = PEAGE.centre, best = null, bd = 1e9
  level.getEntities(null, new (peageJ().AABB)(c[0] - 40, c[1] - 12, c[2] - 40, c[0] + 40, c[1] + 12, c[2] + 40)).forEach(e => {
    if (!e.isAlive() || !e.tags.contains(tag)) return
    var d = e.distanceToSqr(c[0], c[1], c[2])
    if (d < bd) { bd = d; best = e }
  })
  return best
}

function peageJoueurs(server, sc) {
  var l = []
  sc.joueurs.forEach(n => { var p = server.getPlayerList().getPlayerByName(n); if (p && p.isAlive()) l.push(p) })
  return l
}

// les joueurs autour du péage
function peageSel(r) { var c = PEAGE.centre; return '@a[x=' + c[0] + ',y=' + c[1] + ',z=' + c[2] + ',distance=..' + r + ']' }

function peageCmd(server, c) { server.runCommandSilent('execute in minecraft:overworld run ' + c) }

function peageBanniere(server, sc, titre, texte) {
  peageJoueurs(server, sc).forEach(p => { try { atheriaHudBanniere(p, 'danger', 'Péage de la RN1', titre, texte) } catch (x) {} })
}

function peageLancer(server, chef) {
  if (PEAGE.scene) return 'une scène est déjà en cours'
  var level = server.overworld()
  var vin = peageTrouver(level, PEAGE.vinicius)
  if (!vin) return 'Vinicius absent (mort, ou pas chargé)'
  // l'alliance présente
  var eq = null
  try { eq = atheriaEquipeDe(chef) } catch (x) {}
  var noms = [String(chef.username)]
  server.players.forEach(q => {
    if (q.username == chef.username || q.isSpectator()) return
    if (q.distanceToSqr(chef) > PEAGE.rayonEquipe * PEAGE.rayonEquipe) return
    var e2 = null
    try { e2 = atheriaEquipeDe(q) } catch (x) {}
    if (eq && e2 && eq.id == e2.id) noms.push(String(q.username))
  })
  var t = server.tickCount
  var sc = { joueurs: noms, debut: t, phase: 'intro', coupeurs: [], total: 0, horde: 0, hordeFin: 0, explose: false, fini: false, vin: String(vin.uuid) }
  PEAGE.scene = sc
  // pendant la scène seulement, Vinicius peut être abattu (hors scène il reste intouchable, comme les autres PNJ de quête)
  peageVinTouchable(vin, true)
  noms.forEach(n => server.runCommandSilent('recit cinematique quete_peage_embuscade ' + n))
  // Vinicius rit, recule derrière les cabines et siffle
  try { atheriaEmoteJouer(vin, 'rire', 0, 0) } catch (x) {}
  server.scheduleInTicks(56, () => {
    var v = peageTrouver(server.overworld(), PEAGE.vinicius)
    if (v) { try { v.getNavigation().moveTo(PEAGE.repli[0], PEAGE.repli[1], PEAGE.repli[2], 0.7) } catch (x) {} }
  })
  server.scheduleInTicks(76, () => {
    peageCmd(server, 'playsound minecraft:block.note_block.flute hostile ' + peageSel(64) + ' ' + PEAGE.repli.join(' ') + ' 1.4 2')
    server.scheduleInTicks(5, () => peageCmd(server, 'playsound minecraft:block.note_block.flute hostile ' + peageSel(64) + ' ' + PEAGE.repli.join(' ') + ' 1.4 1.6'))
  })
  // les Coupeurs sortent des cabines
  server.scheduleInTicks(84, () => peageCoupeurs(server, sc))
  // les fûts d'essence, posés pour la scène (entités d'affichage, retirées à la fin)
  var f = PEAGE.futs
  ;[[0, 0], [0.8, 0.1], [0.35, 0.75]].forEach((o, i) => {
    peageCmd(server, 'summon minecraft:block_display ' + (f[0] + o[0] - 0.4) + ' ' + f[1] + ' ' + (f[2] + o[1] - 0.4) + ' {Tags:["atheria_peage_scene","atheria_peage_fut"],block_state:{Name:"minecraft:red_terracotta"},transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[0f,0f,0f],scale:[0.72f,1.05f,0.72f]}}')
  })
  console.info('[PEAGE] scène lancée par ' + chef.username + ' pour ' + noms.join(', '))
  return null
}

function peageCoupeurs(server, sc) {
  if (PEAGE.scene !== sc) return
  var stade = 3
  try { stade = Math.max(2, atheriaCoupeursStade(server.getPlayerList().getPlayerByName(sc.joueurs[0]))) } catch (x) {}
  var n = Math.min(PEAGE.cabines.length, 3 + sc.joueurs.length + (stade >= 4 ? 1 : 0))
  for (var i = 0; i < n; i++) {
    var c = PEAGE.cabines[i]
    // les deux premiers sont des tireurs, quel que soit le stade : la scène doit montrer des tirs
    var snbt = atheriaCoupeursSnbt(Math.max(stade, 4), i < 2 ? 0 : 9, sc.joueurs[i % sc.joueurs.length])
    snbt = snbt.replace('Tags:["atheria_coupeur",', 'Tags:["atheria_coupeur","atheria_peage_scene",')
    server.runCommandSilent('execute in minecraft:overworld positioned ' + c[0] + ' ' + c[1] + ' ' + c[2] + ' summon easy_npc:humanoid run data merge entity @s ' + snbt)
  }
  sc.total = n
  peageCmd(server, 'playsound minecraft:entity.pillager.celebrate hostile ' + peageSel(64) + ' ' + PEAGE.centre.join(' ') + ' 1 0.8')
}

function peageVivants(level, tag) {
  var c = PEAGE.centre, n = 0
  level.getEntities(null, new (peageJ().AABB)(c[0] - 70, c[1] - 20, c[2] - 70, c[0] + 70, c[1] + 20, c[2] + 70)).forEach(e => {
    if (e.isAlive() && e.tags.contains(tag)) n++
  })
  return n
}

function peageCoupeursVivants(level) {
  var c = PEAGE.centre, n = 0
  level.getEntities(null, new (peageJ().AABB)(c[0] - 70, c[1] - 20, c[2] - 70, c[0] + 70, c[1] + 20, c[2] + 70)).forEach(e => {
    if (e.isAlive() && e.tags.contains('atheria_peage_scene') && e.tags.contains('atheria_coupeur')) n++
  })
  return n
}

function peageExplosion(server, sc) {
  sc.explose = true
  var level = server.overworld(), f = PEAGE.futs
  peageCmd(server, 'kill @e[type=minecraft:block_display,tag=atheria_peage_fut]')
  try { level['explode(net.minecraft.world.entity.Entity,double,double,double,float,net.minecraft.world.level.Level$ExplosionInteraction)'](null, f[0], f[1] + 0.5, f[2], 3.0, peageJ().EI.NONE) } catch (x) { console.warn('[PEAGE] explosion : ' + x) }
  peageCmd(server, 'particle minecraft:explosion_emitter ' + f.join(' ') + ' 0 0 0 0 1 force')
  peageCmd(server, 'particle minecraft:flame ' + f[0] + ' ' + (f[1] + 1) + ' ' + f[2] + ' 2 1.5 2 0.12 160 force')
  peageCmd(server, 'particle minecraft:large_smoke ' + f[0] + ' ' + (f[1] + 2) + ' ' + f[2] + ' 1.5 2 1.5 0.05 120 force')
  peageCmd(server, 'playsound minecraft:entity.generic.explode hostile @a[x=' + f[0] + ',y=' + f[1] + ',z=' + f[2] + ',distance=..160] ' + f.join(' ') + ' 4 0.7')
  // la fumée et le feu restent pendant la suite du combat
  sc.fumee = server.tickCount + 20 * 70
  // la horde arrive de la forêt, au nord de la route
  var h = PEAGE.horde, types = (typeof ATHERIA_HORDE == 'object' && ATHERIA_HORDE.dakouane) ? ATHERIA_HORDE.dakouane : ['minecraft:zombie']
  var n = h.nombre + 4 * (sc.joueurs.length - 1)
  for (var i = 0; i < n; i++) {
    server.scheduleInTicks(40 + i * 6, () => {
      if (PEAGE.scene !== sc) return
      var x = h.x[0] + Math.random() * (h.x[1] - h.x[0]), z = h.z - Math.random() * 6
      var y = 69
      try { y = atheriaHauteur(level, Math.floor(x), Math.floor(z)) } catch (e) {}
      var m = level.createEntity(types[Math.floor(Math.random() * types.length)])
      if (!m) return
      m.setPos(x, y, z)
      m.addTag('atheria_peage_scene'); m.addTag('atheria_peage_horde')
      m.setPersistenceRequired()
      m.spawn()
      var cible = peageJoueurs(server, sc)[0]
      if (cible) { try { m.getNavigation().moveTo(cible.x, cible.y, cible.z, 1.1) } catch (e) {} }
    })
  }
  sc.horde = n
  sc.hordeFin = server.tickCount + 20 * h.duree
  peageBanniere(server, sc, 'Une horde arrive', "L'explosion les a attirés. Tiens 60 s ou fuis vers l'est.")
  console.info('[PEAGE] explosion des fûts, horde de ' + n)
}

function peageViniciusMort(server, sc, x, y, z) {
  if (sc.vinMort) return
  sc.vinMort = true
  // ralenti de 2 s : la vitesse du serveur entier change, donc seulement si tous les joueurs en ligne sont là
  var tous = true
  server.players.forEach(p => { if (sc.joueurs.indexOf(String(p.username)) < 0) tous = false })
  sc.joueurs.forEach(n => { var p = server.getPlayerList().getPlayerByName(n); if (p) peageCineVinicius(p, x, y, z) })
  sc.ralenti = tous
  if (tous) {
    server.runCommandSilent('tick rate 7')
    server.scheduleInTicks(14, () => server.runCommandSilent('tick rate 20'))   // 14 ticks à 7/s = 2 s
  }
  // Bacar sort de sa guérite les mains en l'air
  server.scheduleInTicks(tous ? 30 : 50, () => {
    var b = peageTrouver(server.overworld(), PEAGE.bacar)
    if (!b) return
    sc.bacar = String(b.uuid)
    try { atheriaEmoteJouer(b, 'sp_calmer', 200, 0) } catch (x) {}
    peageBanniere(server, sc, 'Vinicius est tombé', 'Bacar lève les mains. Les Coupeurs décrochent.')
    sc.joueurs.forEach(n => { var p = server.getPlayerList().getPlayerByName(n); if (p) p.addTag('peage_vaincu') })
    peageFuite(server)
    // un Coupeur en fuite tire au hasard dans les fûts : l'explosion arrive quand même, et la horde avec
    if (!sc.explose) server.scheduleInTicks(50, () => { if (PEAGE.scene === sc && !sc.explose) peageExplosion(server, sc) })
  })
}

// le ralenti sur Vinicius : une cinématique faite sur place, autour de l'endroit où il est tombé
function peageCineVinicius(p, x, y, z) {
  try {
    if (!PEAGE.R) PEAGE.R = { D: Java.loadClass('fr.atheria.recit.Donnees'), C: Java.loadClass('fr.atheria.recit.Donnees$Cinematique'), P: Java.loadClass('fr.atheria.recit.Protection'), JP: Java.loadClass('com.google.gson.JsonParser') }
    var sc = {
      passable: 'toujours', origine: [x, y, z], attente: 0, entree: 0.5, bandes: true, debut_noir: false, eviter_sol: false, montrer_joueur: true,
      plans: [
        { duree: 2.6, regard: [0, 0.7, 0], points: [{ pos: [2.6, 1.3, 1.6] }, { pos: [1.4, 0.9, 2.6] }] },
        { duree: 1.6, regard: [0, 0.8, 0], points: [{ pos: [1.4, 0.9, 2.6] }, { pos: [0.8, 3, 4.5] }] }
      ],
      evenements: [{ t: 0.4, texte: "Vinicius regarde ses mains : « Même ici, ils me l'enlèvent. »", duree: 3.4 }]
    }
    var json = JSON.stringify(sc), nom = 'peage_vinicius_' + String(p.username).toLowerCase()
    PEAGE.R.D.CINEMATIQUES.put(nom, new PEAGE.R.C(json, 4.2, 'toujours', PEAGE.R.JP.parseString(json).getAsJsonObject()))
    PEAGE.R.P.lancerCinematique(p, nom)
  } catch (e) { console.warn('[PEAGE] ralenti : ' + e) }
}

// sans chef, les Coupeurs encore debout s'enfuient vers le nord-ouest et disparaissent dans la végétation
function peageFuite(server) {
  var level = server.overworld(), c = PEAGE.centre
  level.getEntities(null, new (peageJ().AABB)(c[0] - 70, c[1] - 20, c[2] - 70, c[0] + 70, c[1] + 20, c[2] + 70)).forEach(e => {
    if (!e.isAlive() || !e.tags.contains('atheria_peage_scene') || !e.tags.contains('atheria_coupeur')) return
    try {
      server.runCommandSilent('data merge entity ' + e.uuid + ' {ObjectiveData:{ObjectiveDataSet:[{Type:"FLOAT",Prio:0}]},HandItems:[{},{}]}')
      e.getNavigation().moveTo(c[0] - 40, c[1], c[2] - 30, 1.3)
    } catch (x) {}
  })
  server.scheduleInTicks(20 * 7, () => peageCmd(server, 'execute as @e[tag=atheria_peage_scene,tag=atheria_coupeur] at @s run particle minecraft:poof ~ ~1 ~ 0.3 0.6 0.3 0.02 12'))
  server.scheduleInTicks(20 * 7 + 2, () => peageCmd(server, 'kill @e[tag=atheria_peage_scene,tag=atheria_coupeur]'))
}

function peageVinTouchable(v, oui) {
  try {
    v.server.runCommandSilent('data merge entity ' + v.uuid + ' {EntityAttribute:{IsAttackableByPlayers:' + (oui ? '1b' : '0b') + ',IsAttackableByMonsters:0b,IsAttackableByFactions:0b,IsInvulnerable:0b,IsKnockbackResistant:0b,IsExplosionResistant:1b,HealthRegeneration:0.0d}}')
  } catch (x) { console.warn('[PEAGE] Vinicius touchable : ' + x) }
}

function peageNettoyer(server, raison) {
  var sc = PEAGE.scene
  PEAGE.scene = null
  var v = peageTrouver(server.overworld(), PEAGE.vinicius)
  if (v) peageVinTouchable(v, false)
  peageCmd(server, 'kill @e[tag=atheria_peage_scene,type=!minecraft:player]')
  // les zombies de la horde transformés par Spore (nouvelle entité, sans nos marques) : retirés aussi autour du péage
  try {
    var c = PEAGE.centre
    server.overworld().getEntities(null, new (peageJ().AABB)(c[0] - 90, c[1] - 30, c[2] - 90, c[0] + 90, c[1] + 30, c[2] + 90)).forEach(m => {
      if (m.isAlive() && ('' + m.type).indexOf('spore:') == 0 && sc && server.tickCount - sc.debut < 20 * 60 * 9) m.discard()
    })
  } catch (x) {}
  if (sc) {
    server.runCommandSilent('tick rate 20')
    sc.joueurs.forEach(n => { var p = server.getPlayerList().getPlayerByName(n); if (p) { try { atheriaHudAction(p, '', '', '') } catch (x) {} } })
  }
  console.info('[PEAGE] scène terminée : ' + raison)
}

function peageTour(server) {
  var sc = PEAGE.scene
  if (!sc) return
  var t = server.tickCount, level = server.overworld(), c = PEAGE.centre
  // qui est encore dans la scène
  sc.joueurs = sc.joueurs.filter(n => {
    var p = server.getPlayerList().getPlayerByName(n)
    return p && p.isAlive() && p.distanceToSqr(c[0], c[1], c[2]) < PEAGE.rayonFuite * PEAGE.rayonFuite
  })
  if (sc.joueurs.length == 0) { peageNettoyer(server, 'plus aucun joueur'); return }
  if (t - sc.debut > 20 * 60 * 8) { peageNettoyer(server, 'durée maximale'); return }
  if (t - sc.debut < 236) return   // la cinématique dure 11,6 s
  if (sc.phase == 'intro') { sc.phase = 'combat'; peageBanniere(server, sc, 'Abats Vinicius', 'Les Coupeurs sortent des cabines.') }

  var reste = peageCoupeursVivants(level)
  if (reste > 0) sc.vus = true
  var vinVivant = !!peageTrouver(level, PEAGE.vinicius)
  if (!vinVivant && !sc.vinMort) {
    var p0 = peageJoueurs(server, sc)[0]
    peageViniciusMort(server, sc, Math.floor(p0.x) + 0.5, Math.floor(p0.y), Math.floor(p0.z) + 0.5)
  }
  // mi-combat : les fûts
  if (!sc.explose && sc.total > 0 && ((sc.vus && reste <= Math.floor(sc.total / 2)) || t - sc.debut > 20 * 35)) peageExplosion(server, sc)
  if (sc.fumee && t < sc.fumee && t % 10 == 2) {
    var f = PEAGE.futs
    peageCmd(server, 'particle minecraft:campfire_signal_smoke ' + f[0] + ' ' + (f[1] + 0.5) + ' ' + f[2] + ' 0.6 0.3 0.6 0.01 3 force')
    peageCmd(server, 'particle minecraft:flame ' + f[0] + ' ' + (f[1] + 0.3) + ' ' + f[2] + ' 0.7 0.2 0.7 0.02 6 force')
  }
  // compteur (une fois par seconde)
  if (t % 20 == 2) {
    var texte, prog, coul = 'rouge'
    if (sc.hordeFin && t < sc.hordeFin) { var s = Math.ceil((sc.hordeFin - t) / 20); texte = 'Horde : tiens ' + s + ' s' + (sc.vinMort ? ' · Vinicius est à terre' : ' · ' + reste + ' Coupeur' + (reste > 1 ? 's' : '')); prog = s / PEAGE.horde.duree }
    else if (sc.vinMort) { texte = sc.bacarParle ? 'Le péage est à toi' : (sc.hordeFin ? 'Va voir Bacar, il a levé les mains' : 'Vinicius est à terre'); prog = null; coul = 'ambre' }
    else { texte = 'Abats Vinicius · ' + reste + ' Coupeur' + (reste > 1 ? 's' : '') + ' sur ' + sc.total; prog = sc.total ? reste / sc.total : null }
    peageJoueurs(server, sc).forEach(p => { try { atheriaHudAction(p, 'minecraft:crossbow', texte, coul, prog) } catch (x) {} })
    // la horde suit les joueurs
    if (sc.horde && t % 60 == 2) {
      var cible = peageJoueurs(server, sc)[0]
      level.getEntities(null, new (peageJ().AABB)(c[0] - 90, c[1] - 20, c[2] - 90, c[0] + 90, c[1] + 20, c[2] + 90)).forEach(m => {
        if (!m.isAlive() || !m.tags.contains('atheria_peage_horde') || m.getTarget() != null) return
        try { m.getNavigation().moveTo(cible.x, cible.y, cible.z, 1.1) } catch (x) {}
      })
    }
  }
  // la horde a tenu ses 60 s : ce qui en reste repart vers la forêt et s'y perd
  if (sc.hordeFin && t > sc.hordeFin && !sc.hordePartie) {
    sc.hordePartie = true
    level.getEntities(null, new (peageJ().AABB)(c[0] - 90, c[1] - 20, c[2] - 90, c[0] + 90, c[1] + 20, c[2] + 90)).forEach(m => {
      if (!m.isAlive() || !m.tags.contains('atheria_peage_horde')) return
      try { m.setTarget(null); m.getNavigation().moveTo(c[0] - 10, c[1], c[2] - 60, 1.0) } catch (x) {}
    })
    peageBanniere(server, sc, 'La horde passe', 'Elle repart vers la forêt.')
    server.scheduleInTicks(20 * 6, () => peageCmd(server, 'execute as @e[tag=atheria_peage_horde] at @s run particle minecraft:poof ~ ~1 ~ 0.3 0.6 0.3 0.02 10'))
    server.scheduleInTicks(20 * 6 + 2, () => peageCmd(server, 'kill @e[tag=atheria_peage_horde]'))
  }
  // fin : la horde est passée, les Coupeurs sont à terre ou en fuite, Vinicius est tombé ; Bacar vient parler
  if (sc.vinMort && sc.bacar && !sc.bacarParle && sc.explose && sc.hordeFin && t > sc.hordeFin + 20 * 7) {
    var b = peageTrouver(level, PEAGE.bacar)
    var proche = null
    peageJoueurs(server, sc).forEach(p => { if (b && p.distanceToSqr(b) < 4.5 * 4.5 && (!proche || p.distanceToSqr(b) < proche.distanceToSqr(b))) proche = p })
    if (b && proche) {
      sc.bacarParle = true
      server.runCommandSilent('execute as ' + proche.username + ' at @s run tp @s ~ ~ ~ facing entity ' + String(b.uuid) + ' eyes')
      server.runCommandSilent('recit dialogue bacar_b ' + proche.username + ' ' + String(b.uuid))
      server.scheduleInTicks(20 * 40, () => { if (PEAGE.scene === sc) peageNettoyer(server, 'fin de la scène') })
      console.info('[PEAGE] Bacar se rend à ' + proche.username)
    } else if (b && t % 40 == 2) {
      // il vient lui-même, les mains levées, vers le joueur le plus proche
      var loin = null
      peageJoueurs(server, sc).forEach(p => { if (!loin || p.distanceToSqr(b) < loin.distanceToSqr(b)) loin = p })
      try {
        if (loin) b.getNavigation().moveTo(loin.x, loin.y, loin.z, 0.6)
        if (t % 120 == 2) atheriaEmoteJouer(b, 'sp_calmer', 90, 0)
      } catch (x) {}
    }
  }
}

ServerEvents.tick(event => {
  if (!PEAGE.scene || event.server.tickCount % 5 != 2) return
  try { peageTour(event.server) } catch (e) { console.error('[PEAGE] ' + e) }
})

// le coup qui devrait tuer Vinicius ne le tue pas tout de suite : il tombe à genoux, la caméra vient sur lui (ralenti),
// puis il s'effondre à la fin du plan. Sans ça, le corps disparaît avant que la caméra arrive.
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  var sc = PEAGE.scene
  if (!sc) return
  var e = event.getEntity()
  // la horde est pour les joueurs : les gardes des tours du péage (habitants) ne la tuent pas à leur place
  if (e.tags.contains('atheria_peage_horde')) {
    try { var a = event.getSource().actual; if (a && a.tags.contains('ahab')) event.setCanceled(true) } catch (x) {}
    return
  }
  if (!e.tags.contains(PEAGE.vinicius)) return
  if (sc.vinMort) { event.setCanceled(true); return }
  if (event.getAmount() < e.getHealth()) return
  try {
    e.setHealth(1)
    e.getNavigation().stop()
    atheriaEmoteJouer(e, 'assis_genoux', 120, 0)
    peageViniciusMort(e.server, sc, e.x, e.y, e.z)
    e.server.scheduleInTicks(sc.ralenti ? 44 : 88, () => {
      var v = peageTrouver(e.server.overworld(), PEAGE.vinicius)
      if (v) { peageCmd(e.server, 'kill ' + v.uuid) }
    })
  } catch (x) { console.warn('[PEAGE] chute de Vinicius : ' + x) }
  event.setCanceled(true)
})

// Vinicius mort pendant la scène (/kill ou autre ; le tour suivant le voit aussi)
EntityEvents.death('easy_npc:humanoid', event => {
  var sc = PEAGE.scene
  if (!sc || sc.vinMort || !event.entity.tags.contains(PEAGE.vinicius)) return
  var e = event.entity
  peageViniciusMort(event.server, sc, e.x, e.y, e.z)
})

ServerEvents.commandRegistry(event => {
  var Commands = event.commands, A = event.arguments
  event.register(Commands.literal('atheria_peage').requires(s => s.hasPermission(2))
    .then(Commands.literal('lancer').then(Commands.argument('joueur', A.PLAYER.create(event)).executes(ctx => {
      var p = A.PLAYER.getResult(ctx, 'joueur')
      var refus = null
      try { refus = peageLancer(ctx.source.server, p) } catch (e) { refus = 'erreur ' + e; PEAGE.scene = null }
      if (refus) { console.info('[PEAGE] refus : ' + refus); return 0 }
      return 1
    })))
    .then(Commands.literal('arreter').executes(ctx => { peageNettoyer(ctx.source.server, 'commande'); return 1 }))
    .then(Commands.literal('etat').executes(ctx => {
      var sc = PEAGE.scene
      console.info('[PEAGE] ' + (sc ? ('scène : ' + sc.phase + ', joueurs ' + sc.joueurs.join(', ') + ', Coupeurs ' + sc.total + ', explosion ' + sc.explose + ', Vinicius mort ' + !!sc.vinMort) : 'aucune scène'))
      return 1
    })))
})
