// Atheria - missions de la semaine (Mika 18/12, point 7 « Quêtes et fil rouge » : guidage, un chapitre par semaine).
// Chaque semaine (lundi minuit, heure de La Réunion), chaque joueur a 3 missions liées à SON chapitre : celui qu'il
// joue, pas forcément le dernier ouvert. Un joueur en retard est donc ramené vers les lieux de son histoire, et celui
// qui est à jour joue autour du nouveau chapitre. Limité : 3 missions par semaine, pas de nouvelles avant lundi.
// Récompense modeste (Mika : équilibre, ne pas tout donner) : 15 bons et 60 d'expérience d'arbre par mission, 20 bons
// de plus pour les 3. À comparer aux contrats du jour (environ 40 bons par jour) : c'est un fil, pas une source de revenus.
// Rattrapage : un joueur qui a 2 chapitres de retard ou plus sur le calendrier gagne l'expérience d'arbre ×1,5
// (atheria_rattrapage.js, comme le « Second souffle »), jamais d'équipement.
// /missions montre la liste (avec les contrats du jour, écran du HUD).
var MISSIONS = {
  parSemaine: 3,
  bons: 15,
  xp: 60,
  bonus: 20,
  retardRattrapage: 2,
  // chapitre -> [clé, texte, type, cible, nombre, [x, z, rayon] facultatif]
  //   tuer : liste d'entités (préfixe 'spore:' = tout infecté) ; lieu : [x, z] ; rouler : blocs ; fabriquer : objet
  pool: {
    1: [
      ['c1_abords', 'Nettoyer les abords de Longoni : 30 infectés', 'tuer', ['spore:'], 30, [2500, -3000, 350]],
      ['c1_phare', 'Monter voir le phare de Longoni', 'lieu', [2920, -2929], 1],
      ['c1_kaweni', 'Pousser jusqu\'à Kawéni', 'lieu', [1503, -2369], 1],
      ['c1_filtres', 'Fabriquer 2 filtres', 'fabriquer', 'atheria:filtre', 2]
    ],
    2: [
      ['c2_rn1', 'Dégager la RN1 : 30 infectés autour du péage', 'tuer', ['spore:'], 30, [1615, -49, 400]],
      ['c2_total', 'Passer à la station Total', 'lieu', [2791, -553], 1],
      ['c2_rouler', 'Rouler 3000 blocs en véhicule', 'rouler', null, 3000],
      ['c2_dembeni', 'Explorer Dembeni', 'lieu', [2047, 255], 1]
    ],
    3: [
      ['c3_coconi', 'Tenir Coconi : 30 infectés autour du Refuge', 'tuer', ['spore:'], 30, [-1010, -860, 300]],
      ['c3_camp', 'Retrouver le camp des Goblini', 'lieu', [-2117, -95], 1],
      ['c3_kits', 'Fabriquer 1 kit d\'analyse', 'fabriquer', 'atheria:kit_analyse', 1],
      ['c3_rouler', 'Rouler 2000 blocs en véhicule', 'rouler', null, 2000]
    ],
    4: [
      ['c4_koro', 'Abattre 2 Koro', 'tuer', ['spore:brute', 'spore:gargoyle', 'spore:ogre'], 2],
      ['c4_station', 'Descendre à la station des veilleurs', 'lieu', [2120, -2753], 1],
      ['c4_chm', 'Atteindre le CHM de Mamoudzou', 'lieu', [2887, -1209], 1],
      ['c4_ville', 'Nettoyer Mamoudzou : 40 infectés', 'tuer', ['spore:'], 40, [2887, -1209, 400]]
    ],
    5: [
      ['c5_somaco', 'Approcher le campus de Somaco', 'lieu', [4207, -705], 1],
      ['c5_noyes', 'Éliminer 8 noyés', 'tuer', ['spore:inf_drowned', 'minecraft:drowned', 'spore:naiad'], 8],
      ['c5_ponton', 'Passer au ponton des Pêcheurs du Sud', 'lieu', [2532, 5181], 1],
      ['c5_rouler', 'Rouler 3000 blocs en véhicule', 'rouler', null, 3000]
    ],
    6: [
      ['c6_chm', 'Nettoyer le CHM : 50 infectés', 'tuer', ['spore:'], 50, [2887, -1209, 250]],
      ['c6_koro', 'Abattre 3 Koro', 'tuer', ['spore:brute', 'spore:gargoyle', 'spore:ogre'], 3],
      ['c6_handrema', 'Traverser Handrema', 'lieu', [1599, 2735], 1],
      ['c6_filtres', 'Fabriquer 4 filtres', 'fabriquer', 'atheria:filtre', 4]
    ]
  },
  rayonLieu: 64,
  icones: { tuer: 'minecraft:iron_sword', lieu: 'minecraft:compass', rouler: 'minecraft:minecart', fabriquer: 'minecraft:crafting_table' }
}

// chapitre où en est le joueur : le plus haut chapitre (atheria_actes_calendrier.js) où il a fini au moins une quête
// qui demande autre chose qu'une étape (la porte d'un chapitre, tâche « acte_N » ou « chapitre_4 », se coche toute seule
// pour tout le monde à l'ouverture : elle ne prouve pas que le joueur y est)
function atheriaChapitreJoueur(p) {
  var n = 1
  try {
    var J = preuvesJ(), td = J.TD.get(p), f = J.SQF.INSTANCE
    if (!td) return 1
    ACTES.chapitres.forEach(c => {
      if (c.n <= n) return
      var ch = f.getChapter(J.QOB.parseCodeString(c.id))
      if (!ch) return
      var joue = false
      ch.getQuests().forEach(q => {
        if (joue || !td.isCompleted(q)) return
        q.getTasks().forEach(k => { if (String(k.getType().getTypeForNBT()) != 'gamestage') joue = true })
      })
      if (joue) n = c.n
    })
  } catch (e) { console.warn('[Atheria missions] chapitre ' + p.username + ' : ' + e) }
  return n
}

// chapitres de retard sur le calendrier (0 = à jour)
function atheriaRetardChapitres(p) {
  try { return Math.max(0, actesChapitreOuvert(p.server, Date.now()) - atheriaChapitreJoueur(p)) } catch (e) { return 0 }
}

function missionsDef(cle) {
  var r = null
  Object.keys(MISSIONS.pool).forEach(k => MISSIONS.pool[k].forEach(m => { if (m[0] == cle) r = m }))
  return r
}

function missionsTirer(p, semaine) {
  var ch = 1
  try { ch = Math.min(atheriaChapitreJoueur(p), actesChapitreOuvert(p.server, Date.now())) } catch (e) { }
  var pool = (MISSIONS.pool[ch] || MISSIONS.pool[1]).slice()
  var choisies = []
  while (choisies.length < MISSIONS.parSemaine && pool.length) {
    var i = Math.floor(atheriaEniyHash(p.username + ':mission:' + semaine + ':' + choisies.length) * pool.length)
    choisies.push({ cle: pool[i][0], fait: 0 })
    pool.splice(i, 1)
  }
  return { semaine: semaine, chapitre: ch, liste: choisies, bonus: false }
}

function missionsLire(p) {
  var w = atheriaEniySemaine(), etat = null
  try { etat = JSON.parse(String(p.persistentData.getString('atheria_missions') || '') || 'null') } catch (e) { etat = null }
  if (!etat || etat.semaine != w) {
    etat = missionsTirer(p, w)
    p.persistentData.putString('atheria_missions', JSON.stringify(etat))
  }
  return etat
}

function missionsAvancer(p, type, test, combien) {
  var etat = missionsLire(p), change = false
  etat.liste.forEach(m => {
    var d = missionsDef(m.cle)
    if (!d || d[2] != type || m.fait >= d[4] || !test(d)) return
    m.fait = Math.min(d[4], m.fait + combien)
    change = true
    if (m.fait >= d[4]) {
      p.server.runCommandSilent('give ' + p.username + ' atheria:bon_caf ' + MISSIONS.bons)
      if (typeof atheriaEcoNoter === 'function') atheriaEcoNoter(p, 'missions', MISSIONS.bons)
      routeXp(p, MISSIONS.xp)
      atheriaHudRadio(p, 'contrats', d[1] + '. ' + MISSIONS.bons + ' bons CAF.', 'Mission de la semaine :')
      p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:ui.toast.challenge_complete master @s ~ ~ ~ 0.6 1')
    } else if (d[4] > 1 && (d[4] <= 10 || m.fait % 5 == 0 || type == 'rouler')) {
      if (type != 'rouler' || Math.floor((m.fait - combien) / 500) != Math.floor(m.fait / 500))
        atheriaHudAction(p, MISSIONS.icones[type], 'Semaine : ' + d[1] + ' (' + m.fait + '/' + d[4] + ')', '', m.fait / d[4])
    }
  })
  if (!change) return
  if (!etat.bonus && etat.liste.every(m => { var d = missionsDef(m.cle); return d && m.fait >= d[4] })) {
    etat.bonus = true
    p.server.runCommandSilent('give ' + p.username + ' atheria:bon_caf ' + MISSIONS.bonus)
    if (typeof atheriaEcoNoter === 'function') atheriaEcoNoter(p, 'missions', MISSIONS.bonus)
    atheriaHudRadio(p, 'contrats', 'Prime : ' + MISSIONS.bonus + ' bons CAF. Nouvelles missions lundi.', 'Les 3 missions de la semaine sont faites.')
  }
  p.persistentData.putString('atheria_missions', JSON.stringify(etat))
}

// lignes pour l'écran des contrats (atheria_contrats.js) : [texte, fait, total, type, icône, lieu]
function atheriaMissionsLignes(p) {
  var etat = missionsLire(p), l = []
  etat.liste.forEach(m => {
    var d = missionsDef(m.cle)
    if (d) l.push(['★ Semaine : ' + d[1], Math.min(m.fait, d[4]), d[4], d[2], MISSIONS.icones[d[2]], d[2] == 'lieu' ? d[3] : (d[5] ? [d[5][0], d[5][1]] : null)])
  })
  return l
}

function missionsDansZone(p, d) {
  if (!d[5]) return true
  var dx = p.x - d[5][0], dz = p.z - d[5][1]
  return dx * dx + dz * dz <= d[5][2] * d[5][2]
}

EntityEvents.death(event => {
  var src = event.source, p = src ? src.player : null
  if (!p || !p.isPlayer()) return
  var id = '' + event.entity.getEncodeId()
  missionsAvancer(p, 'tuer', d => d[3].some(c => c.charAt(c.length - 1) == ':' ? id.indexOf(c) == 0 : id == c) && missionsDansZone(p, d), 1)
})

ItemEvents.crafted(event => {
  var p = event.player
  if (!p) return
  missionsAvancer(p, 'fabriquer', d => d[3] == String(event.item.id), event.item.count)
})

// lieux et route : toutes les 5 s (la distance roulée est celle mesurée par les contrats : atheria_contrats.js)
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 100 != 60) return
  var r2 = MISSIONS.rayonLieu * MISSIONS.rayonLieu
  server.players.forEach(p => {
    if (p.isSpectator() || String(p.level.dimension) != 'minecraft:overworld') return
    var x = p.x, z = p.z, d = p.persistentData
    missionsAvancer(p, 'lieu', m => { var a = x - m[3][0], b = z - m[3][1]; return a * a + b * b <= r2 }, 1)
    if (p.isPassenger() && ('' + p.getVehicle().getType()).indexOf('jurassicreborn') < 0 && d.contains('atheria_mission_x')) {
      var dx = x - d.getDouble('atheria_mission_x'), dz = z - d.getDouble('atheria_mission_z'), l = Math.sqrt(dx * dx + dz * dz)
      if (l > 2 && l < 400) missionsAvancer(p, 'rouler', m => true, Math.round(l))
    }
    d.putDouble('atheria_mission_x', x); d.putDouble('atheria_mission_z', z)
  })
})

PlayerEvents.loggedIn(event => {
  var p = event.player
  if (typeof atheriaProgDebutant === 'function' && atheriaProgDebutant(p)) return
  var etat = missionsLire(p)
  var reste = etat.liste.filter(m => { var d = missionsDef(m.cle); return d && m.fait < d[4] }).length
  if (reste > 0 && p.persistentData.getInt('atheria_missions_annonce') != etat.semaine) {
    p.persistentData.putInt('atheria_missions_annonce', etat.semaine)
    atheriaHudRadio(p, 'contrats', 'liées à ton chapitre. Tape /contrats pour les voir.', reste + ' missions de la semaine')
  }
  if (atheriaRetardChapitres(p) >= MISSIONS.retardRattrapage)
    atheriaHudAction(p, 'minecraft:experience_bottle', 'Tu as du retard sur l\'histoire : l\'expérience compte 1,5 fois tant que tu rattrapes.', 'vert')
})

ServerEvents.commandRegistry(event => {
  event.register(event.commands.literal('missions').executes(ctx => {
    var p = ctx.source.player
    return p ? atheriaContratsAfficher(p) : 0
  }))
})
