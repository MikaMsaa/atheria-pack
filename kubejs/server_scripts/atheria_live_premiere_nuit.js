// Atheria - « La première nuit » (audit « impressionner » du 6/12, choisi par Mika) : la toute première nuit de horde du
// serveur devient un moment scénarisé à Longoni, pour les nouveaux comme pour les habitués.
// Elle se lance toute seule, une seule fois, au début de la première nuit de horde (The Hordes, #horde à 1), si aucune
// soirée live n'est en cours (sinon : la nuit de horde suivante). Elle s'appuie sur le cadre des soirées (atheria_live.js) :
// présence, récompenses, insigne, joueurs absents payés à la connexion, nettoyage.
// Déroulé :
//  1. haut-parleur de la PAF : une horde monte par la RN1, tous les survivants à la porte du district ; six gardes de la PAF
//     prennent position sur le chemin de ronde et devant la porte (immobiles, armés, invulnérables : ils tiennent la ligne
//     sans la tenir seuls) ;
//  2. chaque joueur qui arrive à la porte reçoit deux fusées éclairantes, une fois ;
//  3. quatre vagues d'infectés montent de la RN1 (même vague que « La fermeture des portes », taille selon le nombre de
//     joueurs présents) ; chaque infecté qui touche la porte l'abîme ;
//  4. fin au lever du jour, quand les quatre vagues sont abattues, ou si la porte cède ; la porte qui tient vaut un bonus
//     à tous ceux qui sont venus. Rien n'est perdu si elle cède.
// Rejouer (opérateurs) : /live premiere_nuit start 0 ; /premiere_nuit remise remet la nuit automatique à zéro.
// Elle ne double pas la soirée du 2/1 : pas de réfugiés ni de décret, c'est la nuit d'apprentissage de la défense.
var PNUIT = {
  vagues: 4,
  pasSec: 90,            // une vague toutes les 90 s (une nuit dure environ 8 minutes)
  premiereSec: 25,
  rayonPresence: 120,
  rayonFusees: 40,
  bonusPorte: 100,
  pointsInfecte: 10,
  // chemin de ronde au-dessus de la porte du district (repères de ronde des habitants, vérifiés praticables) et devant la porte
  postes: [[2470, 72, -2959, 'garde_01_sergent', 'Sergent Ali'], [2488, 72, -2959, 'garde_07_guetteuse', 'Faouzia'],
    [2507, 72, -2959, 'garde_03_veterane', 'Zaïnaba'], [2538, 71, -2962, 'garde_04_balafre', 'Saïd'],
    [2482, 66, -2962, 'garde_05_lunettes', 'Anli'], [2493, 66, -2962, 'garde_08_ancien', 'Mohamed']]
}

function pnuitDefenseurSnbt(ctx, i) {
  var poste = PNUIT.postes[i]
  var tenue = typeof atheriaEqpTenue === 'function' ? atheriaEqpTenue('paf', i) : null
  var main = typeof HAB_ARMES !== 'undefined' ? HAB_ARMES.pistolet : '{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_data":{GunId:"tacz:glock_17",GunCurrentAmmoCount:17}}}'
  var nom = typeof atheriaPnjNom === 'function' ? atheriaPnjNom(poste[4], '#D8D2C4') : '\'{"text":"' + poste[4] + '"}\''
  var aff = typeof atheriaPnjAffichage === 'function' ? atheriaPnjAffichage('MOUSE_OVER') + ',' : ''
  // « ahab » : camp des gardes pour le tir des PNJ (pas de balle perdue entre eux) ; pas de « ahab.<ville> » : le
  // recensement des habitants de Longoni ne les prend pas pour des doublons
  return '{EasyNPCVersion:3,PersistenceRequired:1b,CustomName:' + nom + ',CustomNameVisible:0b,' + aff +
    'Tags:["ahab","atheria_live","' + ctx.marque + '","atheria_pnuit_garde"],' +
    'EntityAttribute:{IsAttackableByPlayers:0b,IsAttackableByMonsters:1b,IsAttackableByFactions:1b,IsInvulnerable:1b,IsKnockbackResistant:1b,IsExplosionResistant:1b,HealthRegeneration:0.0d},' +
    'VariantType:"STEVE",SkinData:{Type:"RESOURCE_LOCATION",Texture:"atheria:textures/entity/habitants/' + poste[3] + '.png"},' +
    'HandItems:[' + main + ',{}],HandDropChances:[0.0f,0.0f],' + (tenue ? 'ArmorItems:' + tenue + ',' : '') + 'ArmorDropChances:[0.0f,0.0f,0.0f,0.0f],' +
    // vitesse nulle : il tire depuis son poste, il ne descend pas du mur pour courir après un infecté
    'attributes:[{id:"minecraft:generic.follow_range",base:40.0d},{id:"minecraft:generic.movement_speed",base:0.0d},{id:"minecraft:generic.attack_damage",base:5.0d}],' +
    'ObjectiveData:{ObjectiveDataSet:[{Type:"FLOAT",Prio:0},{Type:"GUN_ATTACK",Prio:2,SpeedModifier:1.0d,AttackInterval:30,AttackRadius:24.0f},{Type:"ATTACK_MONSTER",Prio:2},{Type:"LOOK_AT_PLAYER",Prio:7}]}}'
}

function pnuitPresent(p) {
  var dx = p.x - PORTES.porte[0], dz = p.z - PORTES.porte[2]
  return dx * dx + dz * dz < PNUIT.rayonPresence * PNUIT.rayonPresence
}

// la nuit du monde est finie (aube) : temps du monde entre 23 000 et 12 500
function pnuitAube(server) {
  var t = server.overworld().getDayTime() % 24000
  return t >= 23000 || t < 12500
}

atheriaLiveDeclarer('premiere_nuit', {
  titre: 'La première nuit',
  surtitre: 'Nuit de horde',
  radio: 'semaine',
  annonce: 'PAF, haut-parleur : horde en approche par la RN1.',
  consigne: 'Une horde monte par la RN1. La PAF tient la porte du district de Longoni : viens l\'aider jusqu\'au lever du jour.',
  dureeMin: 15,
  sansConsolation: true,
  objets: [['atheria:ration', 2]],
  titreGagnant: ['premiere_nuit', 'Veilleur de la première nuit'],
  surPlace: (ctx, p) => pnuitPresent(p),
  debut: ctx => {
    var d = ctx.d
    d.integrite = PORTES.integrite; d.vagues = 0; d.abattus = 0; d.fusees = {}
    for (var i = 0; i < PNUIT.postes.length; i++) {
      var pt = PNUIT.postes[i]
      ctx.server.runCommandSilent('execute in minecraft:overworld positioned ' + (pt[0] + 0.5) + ' ' + pt[1] + ' ' + (pt[2] + 0.5) +
        ' summon easy_npc:humanoid run data merge entity @s ' + pnuitDefenseurSnbt(ctx, i))
    }
    ctx.radio('Horde en approche par la RN1. Tous les survivants valides à la porte du district. Montez sur le mur, les gardes tiennent la ligne avec vous.', 'PAF, haut-parleur :')
    ctx.joueurs().forEach(p => { if (!atheriaLiveFaux(p) && typeof atheriaRepere === 'function') try { atheriaRepere(p, 'porte_rn1') } catch (e) {} })
  },
  seconde: (ctx, s) => {
    var d = ctx.d, joueurs = ctx.joueurs()
    joueurs.forEach(p => {
      if (!pnuitPresent(p)) return
      ctx.inscrire(p)
      var dx = p.x - PORTES.porte[0], dz = p.z - PORTES.porte[2]
      if (!d.fusees[p.username] && dx * dx + dz * dz < PNUIT.rayonFusees * PNUIT.rayonFusees && !atheriaLiveFaux(p)) {
        d.fusees[p.username] = true
        ctx.server.runCommandSilent('give ' + p.username + ' atheria:fusee_eclairante 2')
        ctx.action(p, 'atheria:fusee_eclairante', 'La PAF te donne 2 fusées éclairantes : clic droit pour éclairer la RN1.', 'ambre')
      }
    })
    // vagues
    if (d.vagues < PNUIT.vagues && s >= PNUIT.premiereSec + d.vagues * PNUIT.pasSec) {
      d.vagues++
      var n = portesVague(ctx, d.vagues)
      ctx.radio('Vague ' + d.vagues + ' sur ' + PNUIT.vagues + ' : ' + n + ' infectés sur la RN1. Porte à ' + d.integrite + ' %.', 'PAF, haut-parleur :')
    }
    var horde = portesEntites(ctx, 'atheria_horde_porte')
    horde.forEach(m => {
      var dx = m.x - PORTES.porte[0], dz = m.z - PORTES.porte[2]
      if (dx * dx + dz * dz <= PORTES.rayonPorte * PORTES.rayonPorte) {
        m.discard()
        d.integrite = Math.max(0, d.integrite - PORTES.degatInfecte)
        if (d.integrite % 20 == 0) ctx.radio('La porte cède : ' + d.integrite + ' %.', 'PAF, haut-parleur :')
        return
      }
      if (m.getTarget() == null) m.getNavigation().moveTo(PORTES.porte[0] + 0.5, PORTES.porte[1], PORTES.porte[2] + 3.5, 1.0)
    })
    // état de la porte sous l'objectif, pour ceux qui sont là
    if (s % 5 == 0) joueurs.forEach(p => { if (pnuitPresent(p)) ctx.action(p, 'minecraft:iron_door', 'Porte du district : ' + d.integrite + ' %. Vague ' + d.vagues + ' sur ' + PNUIT.vagues + '.', d.integrite > 40 ? 'vert' : 'rouge', d.integrite / 100) })
    if (d.integrite <= 0) {
      d.tenue = false
      ctx.radio('La porte du district a cédé. La PAF recule derrière le second mur. Personne n\'a démérité : la prochaine nuit, on sera prêts.', 'PAF, haut-parleur :')
      ctx.terminer()
      return
    }
    var vaguesFinies = d.vagues >= PNUIT.vagues && s > PNUIT.premiereSec + (PNUIT.vagues - 1) * PNUIT.pasSec + 30 && !horde.length
    if (vaguesFinies || (s > 120 && pnuitAube(ctx.server))) {
      d.tenue = true
      ctx.etat.inscrits.forEach(k => ctx.score(k, PNUIT.bonusPorte))
      ctx.radio('La porte a tenu, à ' + d.integrite + ' %. ' + d.abattus + ' infectés abattus devant le mur. Merci à tous ceux qui sont montés.', 'PAF, haut-parleur :')
      ctx.terminer()
    }
  },
  fin: ctx => {
    ctx.server.getAllLevels().forEach(level => level.getEntities().forEach(m => { if (m.tags.contains(ctx.marque)) m.discard() }))
  }
})

// infecté de la vague abattu : compté pour tous ; 10 points au joueur qui l'abat
EntityEvents.death(event => {
  try {
    var m = event.entity
    if (!m.tags.contains('atheria_horde_porte')) return
    var p = event.source ? event.source.actual : null
    var server = m.server, e = atheriaLiveEtat(server)
    if (!e || e.nom != 'premiere_nuit' || e.phase != 'encours') return
    var ctx = atheriaLiveCtx(server, e)
    ctx.d.abattus++   // joueurs et gardes : le compte du mur
    if (p && p.isPlayer()) {
      ctx.score(p, PNUIT.pointsInfecte)
      ctx.inscrire(p)
    }
    atheriaLiveEcrire(server, e)
  } catch (x) {
    console.error('[Atheria première nuit] ' + x)
  }
})

// lancement automatique : début de la première nuit de horde, une seule fois
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 200 != 131) return
  try {
    // Bêta 20/12 (Mika) : la défense automatique de la porte est retirée, remplacée par « L'attaque de Longoni ». Elle ne se
    // lance plus toute seule ; l'équipe peut encore la jouer à la main (/live premiere_nuit start 0).
    return
    if (server.persistentData.getBoolean('atheria_premiere_nuit_faite')) return
    if (typeof atheriaHordeActive !== 'function' || !atheriaHordeActive(server)) return
    var t = server.overworld().getDayTime() % 24000
    if (t < 12500 || t > 15000) return
    var vrais = 0
    server.players.forEach(p => { if (!p.isSpectator() && ('' + p.level.dimension) === 'minecraft:overworld') vrais++ })
    if (vrais == 0 || atheriaLiveEtat(server)) return
    server.persistentData.putBoolean('atheria_premiere_nuit_faite', true)
    console.info('[Atheria première nuit] ' + atheriaLiveLancer(server, 'premiere_nuit', 0))
  } catch (x) {
    console.error('[Atheria première nuit] lancement : ' + x)
  }
})

ServerEvents.commandRegistry(event => {
  event.register(event.commands.literal('premiere_nuit').requires(s => s.hasPermission(2))
    .then(event.commands.literal('remise').executes(ctx => {
      ctx.source.server.persistentData.remove('atheria_premiere_nuit_faite')
      ctx.source.sendSystemMessage(Text.of('La première nuit se relancera à la prochaine nuit de horde.'))
      return 1
    })))
})
