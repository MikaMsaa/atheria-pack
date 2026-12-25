// Atheria - soirée live « La chasse de Zamani » (piste 5 des dinosaures, validée par Mika le 1/12).
// Une tyrannosaure énorme est sortie du Parc de Zamani : la Reine. La PAF met une prime sur elle. Elle est marquée
// sur la carte (/carte, mise à jour toutes les 2 secondes), la radio donne sa position toutes les 5 minutes, et des
// vélociraptors l'escortent quand des joueurs approchent. L'alliance qui l'abat touche la prime.
// /live zamani start [minutes]
// Score : les dégâts infligés à la Reine (1 point par point de vie), 200 pour le coup final, 100 de plus à chaque membre
// de l'alliance du tueur qui est connecté. Prime : 60 bons CAF et un trophée pour chaque membre de cette alliance.
var CHASSE = {
  // où elle sort : un point tiré dans le parc, la hauteur prise au moment de l'apparition
  parc: [-1408, 4544, -1280, 4672],
  vie: 500,
  degats: 18,
  radioSec: 300,
  escorteSec: 240, escorteTaille: 2, escorteRayon: 96, escorteMax: 8,
  brillanceVie: 0.5,       // sous la moitié de sa vie, elle brille (visible de loin)
  prime: 60,
  points: { coup: 200, alliance: 100 },
  dureeMin: 50
}

var CHASSE_REINE = null   // l'entité de la Reine, gardée pendant la soirée

function chasseReine(ctx) {
  var d = ctx.d
  if (!d.reine) return null
  if (CHASSE_REINE == null || CHASSE_REINE.isRemoved() || String(CHASSE_REINE.getUuid()) != d.reine) {
    // après un redémarrage ou un rechargement des scripts : on la retrouve par son étiquette
    CHASSE_REINE = null
    ctx.server.overworld().getEntities().forEach(m => { if (CHASSE_REINE == null && String(m.getUuid()) == d.reine) CHASSE_REINE = m })
  }
  return CHASSE_REINE != null && CHASSE_REINE.isAlive() ? CHASSE_REINE : null
}

function chasseVaincue(ctx, p) {
  var d = ctx.d, server = ctx.server
  if (d.vaincue) return
  d.vaincue = true
  ATHERIA_CARTE_CIBLES = []
  if (!p) { ctx.radio('La Reine est tombée. Personne réclame la prime.', 'PAF :'); ctx.terminer(); return }
  ctx.inscrire(p)
  ctx.score(p, CHASSE.points.coup)
  var a = typeof atheriaAlliance == 'function' ? atheriaAlliance(p) : { id: String(p.uuid), nom: String(p.username) }
  var membres = []
  // la prime va aux membres de l'alliance qui ont pris part à la chasse (inscrits) ou qui sont sur place (160 blocs) ;
  // un allié resté à sa base touchait aussi 60 bons et le trophée (relecture anti-triche 25/12)
  server.players.forEach(q => {
    if ((typeof atheriaAlliance == 'function' ? atheriaAlliance(q).id : String(q.uuid)) != a.id) return
    var surPlace = q.level == p.level && q.distanceToSqr(p.x, p.y, p.z) < 160 * 160
    if (q == p || surPlace || ctx.inscrit(q)) membres.push(q)
  })
  if (membres.indexOf(p) < 0) membres.push(p)
  membres.forEach(q => {
    ctx.inscrire(q)
    ctx.score(q, CHASSE.points.alliance)
    server.runCommandSilent('give ' + q.username + ' atheria:bon_caf ' + CHASSE.prime)
    server.runCommandSilent('give ' + q.username + ' atheria:trophee_zamani 1')
  })
  ctx.radio(p.username + ' a abattu la Reine de Zamani. La prime va à ' + (membres.length > 1 ? 'l\'alliance ' + a.nom : p.username) + ' : ' + CHASSE.prime + ' bons CAF chacun.', 'PAF :')
  ctx.banniere('quete', 'La chasse de Zamani', 'La Reine est tombée', 'Abattue par ' + p.username + '. Prime de la PAF : ' + CHASSE.prime + ' bons CAF pour ' + (membres.length > 1 ? 'chaque membre de ' + a.nom : p.username) + '.')
  ctx.terminer()
}

atheriaLiveDeclarer('zamani', {
  titre: 'La chasse de Zamani',
  radio: 'paf',
  annonce: 'Un T-rex énorme est sorti du Parc de Zamani. On l\'appelle la Reine. La PAF paye ' + CHASSE.prime + ' bons CAF à chaque membre de l\'alliance qui l\'abat.',
  rappel: 'La Reine de Zamani sort bientôt du parc. Prenez des armes lourdes et venez à plusieurs.',
  consigne: 'La Reine est marquée sur ta carte. Abats-la avec ton alliance : la prime est pour vous.',
  dureeMin: CHASSE.dureeMin,
  objets: [['atheria:sang_zamani', 1]],
  titreGagnant: ['chasseur_reine', 'Chasseur de la Reine'],
  debut: ctx => {
    var d = ctx.d, level = ctx.server.overworld()
    if (d.reine) return
    var HM = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
    var x = 0, z = 0, y = 0
    for (var essai = 0; essai < 12; essai++) {
      x = CHASSE.parc[0] + Math.floor(Math.random() * (CHASSE.parc[2] - CHASSE.parc[0]))
      z = CHASSE.parc[1] + Math.floor(Math.random() * (CHASSE.parc[3] - CHASSE.parc[1]))
      level.getChunk(x >> 4, z >> 4)
      y = level.getHeight(HM.MOTION_BLOCKING_NO_LEAVES, x, z)
      if (level.getBlock(x, y - 1, z).id != 'minecraft:water') break
    }
    var reine = level.createEntity('jurassicreborn:tyrannosaurus')
    reine.setPosition(x + 0.5, y, z + 0.5)
    reine.addTag('atheria_live'); reine.addTag(ctx.marque); reine.addTag('atheria_reine')
    reine.setCustomName(Text.of('La Reine de Zamani').color(0xE03A2E))
    reine.setCustomNameVisible(true)
    reine.spawn()
    d.reine = String(reine.getUuid())
    CHASSE_REINE = reine
    reine.setAge(reine.getDinosaur().getMaximumAge())
    reine.setPersistenceRequired()
    // Jurassic Reborn recalcule la valeur de base de la vie et des dégâts selon l'âge : on passe par des modificateurs
    var A = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
    var AM = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
    var OP = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
    var RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
    var vie = reine.getAttribute(A.MAX_HEALTH)
    vie.addOrReplacePermanentModifier(new AM(RL.fromNamespaceAndPath('atheria', 'reine_vie'), CHASSE.vie - vie.getBaseValue(), OP.ADD_VALUE))
    reine.setHealth(CHASSE.vie)
    var deg = reine.getAttribute(A.ATTACK_DAMAGE)
    if (deg) deg.addOrReplacePermanentModifier(new AM(RL.fromNamespaceAndPath('atheria', 'reine_degats'), Math.max(0, CHASSE.degats - deg.getBaseValue()), OP.ADD_VALUE))
    d.degats = {}
    d.vaincue = false
    d.vue = [x, z]
    ATHERIA_CARTE_CIBLES = [['La Reine', x, z]]
    ctx.radio('La Reine est sortie du parc, vers X ' + Math.round(x / 50) * 50 + ', Z ' + Math.round(z / 50) * 50 + '. Elle est sur vos cartes.', 'PAF :')
  },
  seconde: (ctx, s) => {
    var d = ctx.d
    if (d.vaincue) return
    var reine = chasseReine(ctx)
    if (reine == null) {
      // Introuvable ne veut pas dire abattue : tant que personne n'est près d'elle, son tronçon est déchargé et elle
      // n'est plus dans le monde chargé (la soirée se terminait seule quelques secondes après le début, tout le monde
      // étant encore à Longoni). Elle attend là où elle a été vue ; elle n'est comptée perdue que si l'endroit est
      // chargé et qu'elle n'y est plus depuis 10 s.
      var charge = false
      try { charge = d.vue && ctx.server.overworld().isPositionEntityTicking(ATHERIA_BP.containing(d.vue[0], 64, d.vue[1])) } catch (e) { charge = false }
      if (!charge) { d.absente = 0; return }
      d.absente = (d.absente || 0) + 1
      if (d.absente < 10) return
    }
    if (reine == null || reine.isCarcass()) {
      chasseVaincue(ctx, d.dernier ? ctx.trouver(d.dernier) : null)
      return
    }
    d.absente = 0
    d.vue = [Math.round(reine.x), Math.round(reine.z)]
    if (s % 2 == 0) ATHERIA_CARTE_CIBLES = [['La Reine', Math.round(reine.x), Math.round(reine.z)]]
    if (s > 0 && s % CHASSE.radioSec == 0) ctx.radio('La Reine a été vue vers X ' + Math.round(reine.x / 50) * 50 + ', Z ' + Math.round(reine.z / 50) * 50 + '. Il lui reste ' + Math.round(100 * reine.getHealth() / CHASSE.vie) + ' % de sa vie.', 'PAF :')
    if (reine.getHealth() < CHASSE.vie * CHASSE.brillanceVie && s % 10 == 0) reine.potionEffects.add('minecraft:glowing', 240, 0, false, false)
    // l'escorte : des vélociraptors quand des joueurs approchent
    if (s > 0 && s % CHASSE.escorteSec == 0) {
      var proche = false, n = 0
      ctx.joueurs().forEach(p => { if (!atheriaLiveFaux(p) && p.distanceToEntity(reine) < CHASSE.escorteRayon) proche = true })
      ctx.server.overworld().getEntities().forEach(m => { if (m.tags.contains(ctx.marque) && !m.tags.contains('atheria_reine') && m.isAlive()) n++ })
      if (proche && n < CHASSE.escorteMax) {
        for (var i = 0; i < CHASSE.escorteTaille; i++) {
          var r = ctx.server.overworld().createEntity('jurassicreborn:velociraptor')
          r.setPosition(reine.x + (Math.random() - 0.5) * 8, reine.y + 1, reine.z + (Math.random() - 0.5) * 8)
          r.addTag('atheria_live'); r.addTag(ctx.marque); r.addTag('atheria_reine_escorte')
          r.spawn()
          r.setAge(r.getDinosaur().getMaximumAge())
        }
        ctx.radio('Des vélociraptors rejoignent la Reine.', 'PAF :')
      }
    }
  },
  fin: ctx => {
    ATHERIA_CARTE_CIBLES = []
    if (!ctx.d.vaincue) ctx.radio('La Reine est repartie dans la jungle. La prime tient toujours, pour la prochaine fois.', 'PAF :')
    ctx.server.getAllLevels().forEach(level => level.getEntities().forEach(m => { if (m.tags.contains(ctx.marque)) m.discard() }))
  }
})

// Les dégâts sur la Reine : le score, et qui a porté le dernier coup (Jurassic Reborn en fait une carcasse)
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingDamageEvent$Post', event => {
  try {
    var m = event.getEntity()
    if (!m.tags || !m.tags.contains('atheria_reine')) return
    var server = m.server, e = atheriaLiveEtat(server)
    if (!e || e.nom != 'zamani' || e.phase != 'encours') return
    var src = event.getSource(), p = src ? src.actual : null
    if (!p || !p.isPlayer()) return
    var ctx = atheriaLiveCtx(server, e)
    ctx.inscrire(p)
    ctx.score(p, Math.round(event.getNewDamage()))
    ctx.d.dernier = String(p.username)
    atheriaLiveEcrire(server, e)
  } catch (err) { console.warn('[Atheria live zamani] dégâts : ' + err) }
})

// Le coup final : Jurassic Reborn la change en carcasse sans dégâts ni mort, le mod atheria_zamani prévient
NativeEvents.onEvent('fr.atheria.zamani.AbattuEvent', event => {
  try {
    var m = event.getDinosaur()
    if (!m.tags.contains('atheria_reine')) return
    var server = m.server, e = atheriaLiveEtat(server)
    if (!e || e.nom != 'zamani' || e.phase != 'encours') return
    var p = event.getPlayer(), ctx = atheriaLiveCtx(server, e)
    if (p) {
      ctx.inscrire(p)
      ctx.score(p, Math.round(m.getHealth()))
      ctx.d.dernier = String(p.username)
    }
    chasseVaincue(ctx, p)
    atheriaLiveEcrire(server, e)
  } catch (err) { console.warn('[Atheria live zamani] abattue : ' + err) }
})
