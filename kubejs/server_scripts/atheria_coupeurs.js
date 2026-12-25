// Atheria - les Coupeurs de route tendent des embuscades (Mika 22/11, « pillards humains » validé).
// Lore : les Coupeurs « facturent l'immobilité » (Bacar B., Kavelia). Ils ne tuent pas d'abord : ils demandent un péage.
//  - de jour, au stade 2 et plus, loin du spawn et à découvert, un joueur peut être arrêté par une voix :
//    « Frais de route : N bons CAF. » Deux choix cliquables dans le chat : payer, ou refuser ;
//  - payer : les Coupeurs le laissent passer pendant 2 heures (laissez-passer) ;
//  - refuser, ne pas répondre en 20 s, ou ne pas avoir les bons : 2 à 4 Coupeurs sortent des fourrés et attaquent ;
//  - ils lâchent des bons, parfois des munitions ou des soins ; ils repartent après 4 minutes ou si le joueur s'éloigne.
// Fréquence : au plus une fois par heure de jeu et par joueur, une chance par minute ensuite (environ toutes les 1 h 30).
// À plusieurs (Mika 4/12 : « anticiper quand ce sera des alliances, ou plusieurs en même temps ») : les joueurs à moins de
// 40 blocs de celui qui est arrêté sont arrêtés avec lui. Un seul prix pour le groupe (par tête, sauf ceux qui ont déjà un
// laissez-passer), le premier qui répond décide pour tous ; un refus fait sortir une seule bande, plus nombreuse (+1 par
// joueur, +3 au plus). Une bande dont le joueur s'est déconnecté ou dont tout le monde est loin repart d'elle-même.
var COUPEURS = {
  stadeMini: 2,
  // retours des testeurs du 25/11 (Mika : « 2 sont gérables trop facilement ») : deux fois plus fréquents, plus nombreux
  ecartMin: 30,             // minutes de temps réel entre deux arrêts pour un joueur
  chanceParMinute: 1 / 15,
  distanceSpawnMin: 600,    // pas d'embuscade près de Longoni et du point d'arrivée
  delaiReponse: 20,         // secondes pour payer
  laissezPasserMin: 120,
  // audit qualité 4/12 (usure sur 30 jours) : au stade 5 le péage (20) coûtait plus qu'un contrat du jour (14) ;
  // plafonné à 12 pour rester un choix, pas une taxe
  peage: [0, 0, 6, 8, 10, 12],
  // bêta 20/12 (Mika : « un joueur armé peut très facilement s'en débarrasser… seul armé d'un glock et ils étaient 4 ; il faut
  // que le fait de refuser de payer soit dangereux, il faut équilibrer cependant ») : un tireur dès le stade 2, plus de vie,
  // tir plus rapide et plus loin, des renforts quand la bande fond, et un joueur mis à terre est dépouillé (2 fois le péage).
  nombre: [0, 0, 4, 5, 6, 8],
  tireurs: [0, 0, 1, 2, 3, 4], // postés en hauteur quand le terrain le permet
  renforts: [0, 0, 2, 2, 3, 3], // sifflés quand la moitié de la bande est tombée, une fois
  // revue du 20/12 : refuser puis semer la bande à la course ne coûtait rien. Celui qui a refusé et leur échappe leur doit
  // le péage : il s'ajoute au prochain arrêt (une fois), et à ce qu'ils prennent s'il est mis à terre. Payer, être dépouillé ou
  // battre la bande efface la dette.
  dette: true,
  course: 1.4,                 // allure des Coupeurs à l'arme blanche : 4,7 blocs/s mesurés (1.15 = 2,7 ; 1.6 = plus vite qu'un sprint)
  volFois: 2,                  // à terre : ils prennent 2 fois le péage (ce qu'il a sur lui au plus) et s'en vont
  vieMin: 4,                // minutes avant qu'ils repartent
  rayonGroupe: 40,          // blocs : les joueurs proches sont arrêtés ensemble
  skins: ['coupeur_1', 'coupeur_2', 'coupeur_3', 'coupeur_4']
}

function atheriaCoupeursStade(p) {
  var sb = p.server.scoreboard, o = sb.getObjective('atheria_stade')
  if (!o) return 1
  var SH = Java.loadClass('net.minecraft.world.scores.ScoreHolder')
  return Math.max(1, sb.getOrCreatePlayerScore(SH.forNameOnly(p.username), o).get())
}

function atheriaCoupeursTireur(stade, i) {
  return i < COUPEURS.tireurs[Math.min(5, stade)]
}

function atheriaCoupeursArme(stade, i) {
  // tireurs : arme à feu selon le stade (pistolets, puis Uzi et fusil court) ; les autres : arme blanche.
  // Tout ce qu'ils tiennent tombe à leur mort (atheria_equipement_pnj.js).
  var eqp = typeof atheriaEqpFeuStade == 'function'
  if (atheriaCoupeursTireur(stade, i)) return eqp ? atheriaEqpFeuStade(stade, i) : '{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_data":{GunId:"tacz:glock_17",GunCurrentAmmoCount:17}}}'
  return eqp ? atheriaEqpBlanche(i) : ['{id:"minecraft:iron_axe",count:1}', '{id:"minecraft:stone_axe",count:1}', '{id:"minecraft:iron_sword",count:1}'][i % 3]
}

// main gauche : le tireur garde un couteau à la ceinture
function atheriaCoupeursMainGauche(stade, i) {
  if (!atheriaCoupeursTireur(stade, i) || typeof atheriaEqpCouteau != 'function') return '{}'
  return atheriaEqpCouteau()
}

// gilet (casque au stade 4 et plus), tenue de Fracture Point si le mod est là
function atheriaCoupeursTenue(stade, i) {
  var t = typeof atheriaEqpTenue == 'function' ? atheriaEqpTenue(stade >= 4 ? 'coupeur_casque' : 'coupeur', i) : null
  if (t) return t
  return '[{},{},' + (stade >= 4 ? '{id:"militaristic_armor:light_camo_chestplate",count:1}' : '{id:"minecraft:leather_chestplate",count:1,components:{"minecraft:dyed_color":{rgb:4210752}}}') + ',{}]'
}

function atheriaCoupeursSnbt(stade, i, cible) {
  var tireur = atheriaCoupeursTireur(stade, i)
  var obj = tireur
    ? '{Type:"GUN_ATTACK",Prio:2,SpeedModifier:1.0d,AttackInterval:18,AttackRadius:26.0f}'
    : '{Type:"MELEE_ATTACK",Prio:2,SpeedModifier:1.15d}'
  var skin = COUPEURS.skins[Math.floor(Math.random() * COUPEURS.skins.length)]
  var vie = 24 + stade * 5
  return '{CustomName:\'{"text":"Coupeur de route","color":"#C84A3A"}\',' + atheriaPnjAffichage('NEVER') + ',EasyNPCVersion:3,PersistenceRequired:1b,EntityAttribute:{IsAttackableByPlayers:1b,IsAttackableByMonsters:1b,IsAttackableByFactions:1b,IsInvulnerable:0b,IsKnockbackResistant:0b,IsExplosionResistant:0b,HealthRegeneration:0.0d},Tags:["atheria_coupeur","atheria_coupeur_' + cible + '","atheria_ne_' + Math.floor(Date.now() / 60000) + '"],' +
    'VariantType:"STEVE",SkinData:{Type:"RESOURCE_LOCATION",Texture:"atheria:textures/entity/coupeurs/' + skin + '.png"},' +
    'HandItems:[' + atheriaCoupeursArme(stade, i) + ',' + atheriaCoupeursMainGauche(stade, i) + '],HandDropChances:[0.0f,0.0f],' +
    'ArmorItems:' + atheriaCoupeursTenue(stade, i + Math.floor(Math.random() * 3)) + ',ArmorDropChances:[0.0f,0.0f,0.0f,0.0f],' +
    'attributes:[{id:"minecraft:generic.max_health",base:' + vie + '.0d},{id:"minecraft:generic.movement_speed",base:0.3d},{id:"minecraft:generic.attack_damage",base:' + (2 + stade) + '.0d}],Health:' + vie + '.0f,' +
    'ObjectiveData:{ObjectiveDataSet:[{Type:"FLOAT",Prio:0},' + obj + ',{Type:"ATTACK_PLAYER",Prio:2},{Type:"HURT_BY_TARGET",Prio:1},{Type:"RANDOM_STROLL",Prio:6},{Type:"LOOK_AT_PLAYER",Prio:7}]}}'
}

function atheriaCoupeursSol(level, x, z) {
  var BP = Java.loadClass('net.minecraft.core.BlockPos')
  var HM = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
  var y = level.getHeight(HM.MOTION_BLOCKING_NO_LEAVES, x, z)
  var sol = level.getBlockState(new BP(x, y - 1, z))
  if (!sol.getFluidState().isEmpty()) return null
  return y
}

function atheriaCoupeursSortir(p, groupe, renfort) {
  groupe = groupe || [p]
  var stade = atheriaCoupeursStade(p), n = renfort ? COUPEURS.renforts[Math.min(5, stade)] : COUPEURS.nombre[Math.min(5, stade)] + Math.min(3, groupe.length - 1)
  var level = p.level, faits = 0
  // ils sortent derrière et sur les côtés du joueur, à 18-26 blocs (14-22 avant le 20/12 : maintenant qu'ils courent,
  // il faut laisser à un joueur armé les 4 à 5 secondes qui permettent d'en abattre un avant le contact)
  var yaw = (p.yRot + 180) * Math.PI / 180
  for (var essai = 0; essai < 48 && faits < n; essai++) {
    // les tireurs cherchent d'abord une hauteur (talus, toit, carcasse) à 18-26 blocs, 2 à 12 blocs au-dessus du joueur
    var tireur = atheriaCoupeursTireur(stade, faits), haut = tireur && essai < 24
    var a = yaw + (Math.random() - 0.5) * (haut ? 3.2 : 2.2), d = 18 + Math.random() * 8
    var x = Math.floor(p.x - Math.sin(a) * d), z = Math.floor(p.z + Math.cos(a) * d)
    var y = atheriaCoupeursSol(level, x, z)
    if (y == null) continue
    if (haut ? (y - p.y < 2 || y - p.y > 12) : Math.abs(y - p.y) > 8) continue
    // « execute summon … data merge » : Easy NPC ne lit ses attributs (attaquable par les joueurs) qu'au chargement après l'apparition
    p.server.runCommandSilent('execute in ' + level.dimension + ' positioned ' + (x + 0.5) + ' ' + y + ' ' + (z + 0.5) + ' summon easy_npc:humanoid run data merge entity @s ' + atheriaCoupeursSnbt(stade, faits, p.username))
    faits++
  }
  if (faits == 0) return
  if (!renfort) { p.persistentData.putInt('atheria_coupeurs_n', faits); p.persistentData.putBoolean('atheria_coupeurs_renfort', false); p.persistentData.putBoolean('atheria_coupeurs_vole', false) }
  else { atheriaHudAction(p, 'minecraft:goat_horn', 'Un sifflet : d\'autres Coupeurs arrivent.', 'rouge'); return }
  // la bande est rattachée à p (départ après 4 min ou s'il s'éloigne) ; les autres ne sont pas arrêtés une deuxième fois entre-temps
  groupe.forEach(q => {
    q.persistentData.putLong('atheria_coupeurs_fin', Date.now() + COUPEURS.vieMin * 60 * 1000)
    atheriaHudBanniere(q, 'danger', 'Coupeurs', 'Mauvaise réponse', 'Des silhouettes sortent des fourrés.')
    q.server.runCommandSilent('execute as ' + q.username + ' at @s run playsound minecraft:entity.pillager.celebrate hostile @s ~ ~ ~ 1 0.8')
  })
}

// Pas de péage pour un joueur qui ne peut pas répondre : en plein dialogue ou cinématique (l'écran du péage remplaçait
// celui du dialogue et les 20 s couraient), à terre, porté, ou en train de dormir.
function atheriaCoupeursOccupe(p) {
  try {
    if (typeof atheriaCineProtege === 'function' && atheriaCineProtege(p)) return true
    if (typeof atheriaATerre === 'function' && atheriaATerre(p)) return true
    if (typeof atheriaPorteur === 'function' && atheriaPorteur(p)) return true
    if (p.isSleeping() || !p.isAlive()) return true
  } catch (e) { }
  return false
}

// joueurs arrêtés avec p : proches, dans le même monde, sans arrêt ni bande en cours
function atheriaCoupeursGroupe(p) {
  var g = [p], now = Date.now(), r2 = COUPEURS.rayonGroupe * COUPEURS.rayonGroupe
  p.server.players.forEach(q => {
    if (q == p || q.isSpectator() || q.isCreative() || String(q.level.dimension) != String(p.level.dimension)) return
    var d = q.persistentData
    if (d.getLong('atheria_peage_fin') > now || d.getLong('atheria_coupeurs_fin') > now) return
    if (q.distanceToSqr(p) <= r2 && !atheriaCoupeursOccupe(q)) g.push(q)
  })
  return g
}

// les membres d'un même arrêt encore en attente de réponse
function atheriaCoupeursMembres(server, chef) {
  var g = []
  server.players.forEach(q => { var d = q.persistentData; if (d.getLong('atheria_peage_fin') && d.getString('atheria_peage_chef') == chef) g.push(q) })
  return g
}

function atheriaCoupeursArreter(p) {
  var groupe = atheriaCoupeursGroupe(p), now = Date.now()
  // carte de survivant avec la mention « Péage RN1 réglé » : les hommes de Bacar laissent passer (une fois par jour)
  if (typeof atheriaSurvPeage === 'function' && atheriaSurvPeage(p, groupe)) { p.persistentData.putLong('atheria_coupeurs_dernier', now); return }
  // prix par tête ; un joueur qui a déjà son laissez-passer ne paie pas une deuxième fois
  var tetes = groupe.filter(q => q == p || !(q.persistentData.getLong('atheria_laissez_passer') > now)).length
  var stade = atheriaCoupeursStade(p), prix = COUPEURS.peage[Math.min(5, stade)] * tetes
  // un bandana de Coupeur sur soi : « t'es de la famille ? » le prix est divisé par deux (audit 6/12 : une utilité par objet)
  if (atheriaCompter(p, 'atheria:bandana_coupeur') > 0) prix = Math.ceil(prix / 2)
  var dette = 0
  groupe.forEach(q => { dette += q.persistentData.getInt('atheria_coupeurs_dette') })
  prix += dette
  groupe.forEach(q => atheriaCoupeursDemander(q, p.username, prix, groupe.length))
  if (dette > 0) groupe.forEach(q => atheriaHudAction(q, 'atheria:bon_caf', '« La dernière fois, quelqu\'un est parti sans payer. » ' + dette + ' bons de plus dans le prix.', 'ambre'))
}

function atheriaCoupeursDemander(p, chef, prix, nb) {
  var d = p.persistentData
  d.putLong('atheria_peage_fin', Date.now() + COUPEURS.delaiReponse * 1000)
  d.putInt('atheria_peage_prix', prix)
  d.putString('atheria_peage_chef', chef)
  d.putLong('atheria_coupeurs_dernier', Date.now())
  p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:block.note_block.bell hostile @s ~ ~ ~ 0.6 0.6')
  if (nb > 1) atheriaHudAction(p, 'atheria:bon_caf', 'Un prix pour vous ' + nb + ' : le premier qui répond décide pour tout le groupe.', '')
  if (typeof atheriaHud === 'function') {
    // le péage à l'écran (mod atheria_hud) : la voix, le prix, deux boutons et le temps qui reste
    atheriaHud(p, { t: 'ecran', genre: 'peage', json: JSON.stringify({ prix: prix, solde: atheriaCompter(p, 'atheria:bon_caf'), delai: COUPEURS.delaiReponse, pause: COUPEURS.laissezPasserMin }) })
    return
  }
  p.tell(Text.gray('Une voix, quelque part dans les fourrés : ').append(Text.white('« Frais de route, chef. ' + prix + ' bons CAF et tu passes. Sinon, on se sert. »')))
  p.tell(Text.of('   ')
    .append(Text.green('[Payer ' + prix + ' bons]').clickRunCommand('/peage payer').hover(Text.gray('Les Coupeurs te laissent tranquille pendant 2 heures.')))
    .append(Text.of('   '))
    .append(Text.red('[Refuser]').clickRunCommand('/peage refuser').hover(Text.gray('Ils sont plusieurs, et armés.'))))
  p.setStatusMessage(Text.yellow('Tu as ' + COUPEURS.delaiReponse + ' secondes pour répondre.'))
}

function atheriaCoupeursRepondre(p, payer, silence) {
  var d = p.persistentData
  if (!d.getLong('atheria_peage_fin')) { if (!silence) atheriaHudAction(p, '', 'Personne ne te demande rien.', ''); return 0 }
  var prix = d.getInt('atheria_peage_prix'), chef = d.getString('atheria_peage_chef') || p.username
  // le premier qui répond décide pour tout le groupe : l'arrêt est clos pour tous
  var groupe = atheriaCoupeursMembres(p.server, chef)
  if (groupe.indexOf(p) < 0) groupe.push(p)
  groupe.forEach(q => { q.persistentData.remove('atheria_peage_fin'); if (typeof atheriaHud === 'function') atheriaHud(q, { t: 'ecran', genre: 'fermer' }) })
  if (payer) {
    if (atheriaCompter(p, 'atheria:bon_caf') >= prix && atheriaRetirer(p, 'atheria:bon_caf', prix) === prix) {
      if (typeof atheriaEcoNoter === 'function') atheriaEcoNoter(p, 'peage_coupeurs', -prix)
      groupe.forEach(q => {
        q.persistentData.remove('atheria_coupeurs_dette')
        q.persistentData.putLong('atheria_laissez_passer', Date.now() + COUPEURS.laissezPasserMin * 60 * 1000)
        atheriaHudBanniere(q, 'fin', 'Péage payé', q == p ? 'En règle pour 2 heures' : p.username + ' a payé pour le groupe', '« Merci pour l\'entretien des routes. On fera passer le mot. »')
      })
      return 1
    }
    atheriaHudAction(p, 'atheria:bon_caf', '« Y en a pas assez. Bacar prend pas les paiements en plusieurs fois. »', 'rouge')
  }
  if (!silence && groupe.length > 1) groupe.forEach(q => { if (q != p) atheriaHudAction(q, '', p.username + (payer ? ' n\'avait pas assez de bons.' : ' a refusé de payer.'), 'rouge') })
  atheriaCoupeursSortir(p, groupe)
  return 1
}

function atheriaCoupeursPeutArreter(p) {
  if (p.isSpectator() || p.isCreative() || String(p.level.dimension) != 'minecraft:overworld') return false
  if (atheriaCoupeursStade(p) < COUPEURS.stadeMini) return false
  if (atheriaCoupeursOccupe(p)) return false
  var t = p.level.getDayTime() % 24000
  if (t < 1000 || t > 11500) return false   // la nuit appartient aux infectés
  var d = p.persistentData, now = Date.now()
  if (d.getLong('atheria_laissez_passer') > now || d.getLong('atheria_coupeurs_fin') > now) return false
  var dernier = d.getLong('atheria_coupeurs_dernier')
  if (dernier && now - dernier < COUPEURS.ecartMin * 60 * 1000) return false
  var sp = p.level.getSharedSpawnPos(), dx = p.x - sp.x, dz = p.z - sp.z
  if (dx * dx + dz * dz < COUPEURS.distanceSpawnMin * COUPEURS.distanceSpawnMin) return false
  // pas de racket au hasard pendant la scène du péage de la RN1, ni à ses abords (les vrais Coupeurs y sont déjà)
  if (typeof PEAGE !== 'undefined') {
    if (PEAGE.scene) return false
    var px = p.x - PEAGE.centre[0], pz = p.z - PEAGE.centre[2]
    if (px * px + pz * pz < 120 * 120) return false
  }
  var BP = Java.loadClass('net.minecraft.core.BlockPos')
  if (!p.level.canSeeSky(new BP(Math.floor(p.x), Math.floor(p.y + 1.7), Math.floor(p.z)))) return false
  var sb = p.server.scoreboard, o = sb.getObjective('atheria')
  if (o) {
    var SH = Java.loadClass('net.minecraft.world.scores.ScoreHolder')
    if (sb.getOrCreatePlayerScore(SH.forNameOnly('#horde'), o).get() > 0 || sb.getOrCreatePlayerScore(SH.forNameOnly('#tempete'), o).get() > 0) return false
  }
  return true
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 20 != 7) return
  var now = Date.now()
  server.players.forEach(p => {
    var d = p.persistentData
    // pas de réponse à temps
    var fin = d.getLong('atheria_peage_fin')
    if (fin && now >= fin) {
      var chef = d.getString('atheria_peage_chef') || p.username
      atheriaCoupeursMembres(server, chef).forEach(q => atheriaHudAction(q, '', '« Le silence, c\'est un non. »', 'rouge'))
      atheriaCoupeursRepondre(p, false, true)
    }
    // départ des Coupeurs : après 4 min, ou si le joueur est loin
    var fc = d.getLong('atheria_coupeurs_fin')
    // à terre pendant l'embuscade : ils le dépouillent et s'en vont
    if (fc && now < fc && !d.getBoolean('atheria_coupeurs_vole') && typeof atheriaATerre === 'function' && atheriaATerre(p)) {
      d.putBoolean('atheria_coupeurs_vole', true)
      var du = COUPEURS.peage[Math.min(5, atheriaCoupeursStade(p))] * COUPEURS.volFois + d.getInt('atheria_coupeurs_dette')
      d.remove('atheria_coupeurs_dette')
      var pris = atheriaRetirer(p, 'atheria:bon_caf', Math.min(du, atheriaCompter(p, 'atheria:bon_caf'))) || 0
      if (pris > 0 && typeof atheriaEcoNoter === 'function') atheriaEcoNoter(p, 'peage_coupeurs', -pris)
      atheriaHudBanniere(p, 'danger', 'Coupeurs', 'Dépouillé', pris > COUPEURS.peage[Math.min(5, atheriaCoupeursStade(p))] ? '« On avait dit ' + COUPEURS.peage[Math.min(5, atheriaCoupeursStade(p))] + '. Maintenant c\'est ' + pris + '. » Ils prennent tes bons et disparaissent.' : pris > 0 ? '« On avait dit ' + COUPEURS.peage[Math.min(5, atheriaCoupeursStade(p))] + '. On prend tout ce que tu as : ' + pris + '. » Ils vident tes poches et disparaissent.' : '« Même pas de quoi payer ? » Ils te laissent là et disparaissent.')
      server.scheduleInTicks(60, () => { p.level.getEntities().filter(e => e.tags.contains('atheria_coupeur_' + p.username)).forEach(e => e.discard()); d.remove('atheria_coupeurs_fin') })
    }
    if (fc && server.tickCount % 100 == 7) {
      var restants = p.level.getEntities().filter(e => e.tags.contains('atheria_coupeur_' + p.username))
      var partis = restants.filter(e => e.isAlive() && (now >= fc || e.distanceTo(p) > 80)).length
      restants.forEach(e => { if (now >= fc || e.distanceTo(p) > 80) e.discard() })
      if (now >= fc || restants.every(e => !e.isAlive() || e.distanceTo(p) > 80)) {
        d.remove('atheria_coupeurs_fin')
        // ni payés, ni battus, ni servis : ils s'en souviendront
        if (COUPEURS.dette && partis > 0 && !d.getBoolean('atheria_coupeurs_vole')) {
          d.putInt('atheria_coupeurs_dette', COUPEURS.peage[Math.min(5, atheriaCoupeursStade(p))])
          atheriaHudAction(p, 'atheria:bon_caf', 'Les Coupeurs te lâchent. Ils n\'oublient pas : au prochain arrêt, tu leur devras ce péage en plus.', 'ambre')
        }
      }
    }
  })
  // bande orpheline : son joueur s'est déconnecté (ou a changé de monde) et personne n'est à moins de 96 blocs -> elle repart
  if (server.tickCount % 600 == 107) {
    var noms = {}, partis = 0
    server.players.forEach(p => { noms[p.username] = p })
    server.overworld().getEntities().forEach(e => {
      if (!e.tags.contains('atheria_coupeur')) return
      var cible = null
      e.tags.forEach(t => { var m = String(t).match(/^atheria_coupeur_(.+)$/); if (m) cible = m[1] })
      if (!cible) return   // Coupeurs de la scène du péage : gérés par atheria_peage_scene.js
      var q = noms[cible]
      // bande restée dans le monde alors que son joueur n'a plus d'embuscade en cours (monde quitté en plein combat) : elle repart
      if (q && !q.persistentData.getLong('atheria_coupeurs_fin')) { e.discard(); partis++; return }
      // bande trop vieille (née il y a plus de 12 min, ou avant que l'heure de naissance soit notée) dont le joueur n'est
      // plus là : elle repart même si d'autres joueurs sont près d'elle. Les Coupeurs des soirées live ne sont pas concernés.
      if (!q && !e.tags.contains('atheria_live')) {
        var ne = 0
        e.tags.forEach(t => { var m2 = String(t).match(/^atheria_ne_(\d+)$/); if (m2) ne = parseInt(m2[1]) })
        if (!ne || Date.now() / 60000 - ne > 12) { e.discard(); partis++; return }
      }
      if (q && String(q.level.dimension) == 'minecraft:overworld' && e.distanceTo(q) <= 96) return
      var proche = false
      server.players.forEach(o => { if (String(o.level.dimension) == 'minecraft:overworld' && e.distanceTo(o) <= 96) proche = true })
      if (!proche) { e.discard(); partis++ }
    })
    if (partis) console.log('[Atheria coupeurs] ' + partis + ' Coupeur(s) sans embuscade en cours : repartis')
  }
  if (server.tickCount % 1200 != 307) return
  server.players.forEach(p => {
    if (atheriaCoupeursPeutArreter(p) && Math.random() < COUPEURS.chanceParMinute * (atheriaSemaine() == 'coupeurs' ? 2 : 1)) atheriaCoupeursArreter(p)
  })
})

// Bêta 20/12 (Mika : « un joueur armé peut très facilement s'en débarrasser »), mesuré sur le banc : les Coupeurs à l'arme
// blanche s'arrêtaient à chaque recalcul de chemin et avançaient à 2 blocs par seconde en moyenne, moins vite qu'un joueur
// qui marche (4,3). Il suffisait de reculer en tirant : aucun n'arrivait au contact. Ici, deux fois par seconde, on les
// relance vers leur cible : ils courent sans s'arrêter (4,7 blocs par seconde mesurés, moins qu'un sprint à 5,6). Reculer en
// marchant ne suffit plus ; courir, prendre de la hauteur ou viser juste, si. Les tireurs gardent leur distance.
function atheriaCoupeursCourir(server) {
  var now = Date.now()
  server.players.forEach(p => {
    if (!(p.persistentData.getLong('atheria_coupeurs_fin') > now) || String(p.level.dimension) != 'minecraft:overworld') return
    var r = 48, marque = 'atheria_coupeur_' + p.username
    var libre = p.isAlive() && !p.isSpectator() && !p.isCreative() && !(typeof atheriaATerre === 'function' && atheriaATerre(p))
    p.level.getEntitiesWithin(AABB.of(p.x - r, p.y - 16, p.z - r, p.x + r, p.y + 16, p.z + r)).forEach(e => {
      if (!e.tags.contains(marque) || !e.isAlive()) return
      if (String(e.getMainHandItem().id) == 'tacz:modern_kinetic_gun') return
      var c = e.getTarget()
      if ((!c || !c.isAlive()) && libre) { e.setTarget(p); c = p }
      if (c && c.isAlive() && c.isPlayer() && e.distanceToSqr(c) > 6.25) e.getNavigation().moveTo(c, COUPEURS.course)
    })
  })
}
ServerEvents.tick(event => {
  if (event.server.tickCount % 10 != 3) return
  try { atheriaCoupeursCourir(event.server) } catch (e) { console.warn('[Atheria coupeurs] course : ' + e) }
})

// Audit qualité 4/12 : gagner le combat vaut autant que payer. Quand le dernier Coupeur d'une embuscade tombe,
// le joueur visé a 2 heures de paix (« on fera passer le mot »), comme avec un péage payé.
function atheriaCoupeursVictoire(mort) {
  var cible = null
  mort.tags.forEach(t => { t = '' + t; if (t.indexOf('atheria_coupeur_') == 0) cible = t.substring(16) })
  if (!cible) return
  // le Coupeur qui meurt n'est déjà plus vivant (vie à 0) : il ne compte pas
  var vivants = 0
  mort.level.getEntities().forEach(x => { if (x.isAlive() && x.tags.contains('atheria_coupeur_' + cible)) vivants++ })
  var p = mort.server.getPlayerList().getPlayerByName(cible)
  if (!p) return
  var d = p.persistentData
  // la moitié de la bande est tombée : ils sifflent des renforts (une fois)
  if (vivants > 0) {
    if (!d.getBoolean('atheria_coupeurs_renfort') && vivants * 2 <= d.getInt('atheria_coupeurs_n') && d.getLong('atheria_coupeurs_fin') > Date.now()) {
      d.putBoolean('atheria_coupeurs_renfort', true)
      d.putBoolean('atheria_coupeurs_attente', true)
      p.server.runCommandSilent('execute at ' + p.username + ' run playsound minecraft:item.goat_horn.sound.0 hostile @a[distance=..60] ~ ~ ~ 1 1.2')
      p.server.scheduleInTicks(100, () => {
        d.remove('atheria_coupeurs_attente')
        if (!(d.getLong('atheria_coupeurs_fin') > Date.now())) return
        if (p.isAlive()) atheriaCoupeursSortir(p, [p], true)
        // personne n'est sorti (pas de place) et le reste de la bande est tombé entre-temps : la victoire est acquise
        var reste = 0
        p.level.getEntities().forEach(x => { if (x.isAlive() && x.tags.contains('atheria_coupeur_' + cible)) reste++ })
        if (reste == 0) atheriaCoupeursPaix(p)
      })
    }
    return
  }
  // les renforts sont sifflés mais pas encore sortis : abattre les derniers en 5 s ne les annule plus (revue du 20/12)
  if (d.getBoolean('atheria_coupeurs_attente')) return
  atheriaCoupeursPaix(p)
}

function atheriaCoupeursPaix(p) {
  var d = p.persistentData
  d.remove('atheria_coupeurs_dette')
  d.putLong('atheria_laissez_passer', Date.now() + COUPEURS.laissezPasserMin * 60 * 1000)
  d.remove('atheria_coupeurs_fin')
  atheriaHudBanniere(p, 'fin', 'Coupeurs repoussés', 'Tranquille pour 2 heures', '« Lui, on le laisse passer. Faites tourner. »')
}

// butin : de quoi rendre le combat rentable, sans fusil ni blindage (ils ne lâchent pas leur équipement)
EntityEvents.death('easy_npc:humanoid', event => {
  var e = event.entity
  if (!e.tags.contains('atheria_coupeur')) return
  var lvl = e.level, x = e.x, y = e.y + 0.5, z = e.z
  function lacher(id, n, extra) { e.server.runCommandSilent('execute in ' + lvl.dimension + ' run summon item ' + x + ' ' + y + ' ' + z + ' {Item:{id:"' + id + '",count:' + n + (extra || '') + '}}') }
  lacher('atheria:bon_caf', (1 + Math.floor(Math.random() * 3)) * (atheriaSemaine() == 'coupeurs' ? 2 : 1))
  if (Math.random() < 0.4) lacher('tacz:ammo', 6 + Math.floor(Math.random() * 7), ',components:{"minecraft:custom_data":{AmmoId:"tacz:9mm"}}')
  if (Math.random() < 0.25) lacher('firstaid:bandage', 1 + Math.floor(Math.random() * 2))
  if (Math.random() < 0.1) lacher('atheria:bidon_essence', 1)
  atheriaCoupeursVictoire(e)
  var src = event.source, p = src ? src.player : null
  if (p && p.isPlayer()) {
    p.addXP(15)
    routeXp(p, 8)
    if (typeof atheriaCarnetNoter === 'function' && atheriaCarnetNoter(p, 'atheria_carnet_familles_humains', 'Coupeurs de route'))
      atheriaHud(p, { t: 'note', titre: 'Coupeurs de route', texte: 'ils demandent avant de tirer. Payer coûte moins cher que se soigner, mais leurs poches valent le coup.' })
  }
})

ServerEvents.commandRegistry(event => {
  var Commands = event.commands
  event.register(Commands.literal('peage')
    .then(Commands.literal('payer').executes(ctx => { var p = ctx.source.player; return p ? atheriaCoupeursRepondre(p, true) : 0 }))
    .then(Commands.literal('refuser').executes(ctx => { var p = ctx.source.player; return p ? atheriaCoupeursRepondre(p, false) : 0 })))
  // test et réglage : /atheria_coupeurs <joueur>
  event.register(Commands.literal('atheria_coupeurs').requires(src => src.hasPermission(2))
    .then(Commands.argument('joueur', event.arguments.PLAYER.create(event)).executes(ctx => { atheriaCoupeursArreter(event.arguments.PLAYER.getResult(ctx, 'joueur')); return 1 })))
})
