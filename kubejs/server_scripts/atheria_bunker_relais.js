// Atheria - la garnison du bunker du relais (essai du chapitre 3, 20/12).
// « Bunker : le mois prochain » annonce un bunker « tenu par des agents de la PAF » et conseille d'y aller à plusieurs.
// Sur la carte, le bunker était vide : le journal de l'opérateur et la carabine se ramassaient sans croiser personne.
// Quand un joueur dont l'étape est ouverte descend dans le bunker, des agents de la PAF y prennent poste : 3, plus 1 par
// joueur de plus dans le bunker (6 au plus), sur les deux niveaux. Une seule garnison à la fois, au plus une toutes les
// 20 minutes ; elle se retire quand le bunker est vide depuis 2 minutes. Les agents sont ceux de atheria_coupeurs.js
// (mêmes armes par stade), sans la marque des Coupeurs : pas de butin de route ni de laissez-passer.
var BUNKER = {
  quete: '71C022316E8788CC',
  zone: [-3744, 40, 1024, -3681, 62, 1087],   // sous la surface du lot 21
  postes: [[-3709, 46, 1062], [-3700, 54, 1065], [-3697, 46, 1062], [-3712, 54, 1071], [-3688, 54, 1062], [-3703, 46, 1077]],
  ecartMin: 20, videSec: 120,
  skins: ['garde_01_sergent', 'garde_02_recrue', 'garde_03_veterane', 'garde_04_balafre', 'garde_05_lunettes'],
  dernier: 0, vide: 0, actif: false, pris: [], comptes: {}, poses: 0, stade: 1, chef: ''
}

function atheriaBunkerDedans(p) {
  var z = BUNKER.zone
  return p.level.dimension == 'minecraft:overworld' && p.x >= z[0] && p.x <= z[3] + 1 && p.y >= z[1] && p.y <= z[4] && p.z >= z[2] && p.z <= z[5] + 1
}

// jamais dans le dos du joueur qui descend : les postes les plus loin d'abord (le tireur au plus loin), aucun à moins de 10 blocs
function atheriaBunkerPostes(dedans) {
  var loin = h => { var m = 999; dedans.forEach(p => { m = Math.min(m, Math.hypot(p.x - h[0], p.y - h[1], p.z - h[2])) }); return m }
  return BUNKER.postes.filter(h => loin(h) >= 10).sort((a, b) => loin(b) - loin(a))
}

function atheriaBunkerPoser(server, h, i, stade, chef) {
  var snbt = atheriaCoupeursSnbt(stade, i, chef)
    .replace(/Tags:\["atheria_coupeur","atheria_coupeur_[^"]*"/, 'Tags:["atheria_garde_bunker"')
    .replace('"text":"Coupeur de route","color":"#C84A3A"', '"text":"Agent de la PAF","color":"#C84A3A"')
    .replace(/entity\/coupeurs\/[a-z0-9_]+\.png/, 'entity/habitants/' + BUNKER.skins[i % BUNKER.skins.length] + '.png')
  var tenue = typeof atheriaEqpTenue == 'function' ? atheriaEqpTenue('paf', i) : null
  if (tenue) snbt = snbt.replace(/ArmorItems:\[[^\]]*\]/, 'ArmorItems:' + tenue)
  server.runCommandSilent('execute in minecraft:overworld positioned ' + (h[0] + 0.5) + ' ' + h[1] + ' ' + (h[2] + 0.5) + ' summon easy_npc:humanoid run data merge entity @s ' + snbt)
  BUNKER.pris.push(h)
}

function atheriaBunkerGardes(level) {
  return level.getEntities().filter(e => e.tags.contains('atheria_garde_bunker'))
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 40 != 31 || server.players.isEmpty()) return
  try {
    var dedans = server.players.filter(p => atheriaBunkerDedans(p) && !p.isSpectator())
    if (BUNKER.actif) {
      if (dedans.length) {
        BUNKER.vide = 0; BUNKER.vivants = atheriaBunkerGardes(server.overworld()).length
        // essai du 25/12 : un 2e joueur arrivé 2 s après le 1er ne changeait rien. Chaque nouveau venu ajoute un agent (6 postes au plus)
        dedans.forEach(p => {
          var nom = String(p.username)
          if (BUNKER.comptes[nom]) return
          BUNKER.comptes[nom] = true
          // garnison déjà battue : le nouveau venu ne fait pas revenir d'agent
          if (BUNKER.poses >= BUNKER.postes.length || BUNKER.vivants <= 0) return
          var h = atheriaBunkerPostes(dedans).filter(x => BUNKER.pris.indexOf(x) < 0)[0]
          if (!h) return
          atheriaBunkerPoser(server, h, BUNKER.poses++, BUNKER.stade, BUNKER.chef)
          BUNKER.vivants++
          atheriaHudBanniere(p, 'danger', 'Bunker du relais', 'Agents de la PAF', 'Le bunker est tenu. Ils tirent à vue.')
        })
        return
      }
      BUNKER.vide += 2
      if (BUNKER.vide < BUNKER.videSec) return
      atheriaBunkerGardes(server.overworld()).forEach(e => e.discard())
      BUNKER.actif = false
      // garnison pas battue (joueur mort ou reparti) : elle sera là au retour, le délai ne vaut qu'après une victoire
      if (BUNKER.vivants > 0) BUNKER.dernier = 0
      return
    }
    if (!dedans.length || Date.now() - BUNKER.dernier < BUNKER.ecartMin * 60000) return
    var J = remisesJ(), q = J.F.INSTANCE.getQuest(J.P.parseCodeString(BUNKER.quete))
    var chef = dedans.filter(p => { var td = J.TD.get(p); return q && td && !td.isLocked() && !td.isCompleted(q) && td.canStartTasks(q) })[0]
    if (!chef) return
    var level = server.overworld(), stade = atheriaCoupeursStade(chef), n = Math.min(BUNKER.postes.length, 3 + dedans.length - 1)
    // restes d'une garnison que le déchargement du lieu avait gardés
    atheriaBunkerGardes(level).forEach(e => e.discard())
    var postes = atheriaBunkerPostes(dedans)
    n = Math.min(n, postes.length)
    BUNKER.pris = []; BUNKER.comptes = {}; BUNKER.stade = stade; BUNKER.chef = chef.username
    dedans.forEach(p => { BUNKER.comptes[String(p.username)] = true })
    for (var i = 0; i < n; i++) atheriaBunkerPoser(server, postes[i], i, stade, chef.username)
    BUNKER.poses = n
    BUNKER.actif = true; BUNKER.vide = 0; BUNKER.dernier = Date.now(); BUNKER.vivants = n
    dedans.forEach(p => {
      atheriaHudBanniere(p, 'danger', 'Bunker du relais', 'Agents de la PAF', 'Le bunker est tenu. Ils tirent à vue.')
      server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:block.iron_door.close hostile @s ~ ~ ~ 1 0.6')
    })
    console.info('[Atheria bunker] garnison de ' + n + ' pour ' + chef.username + ' (stade ' + stade + ', ' + dedans.length + ' joueur(s))')
  } catch (e) { console.error('[Atheria bunker] ' + e) }
})
