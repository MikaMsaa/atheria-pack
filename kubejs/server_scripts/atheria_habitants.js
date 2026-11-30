// Atheria - habitants d'ambiance des villes (Mika 25/11 : « peupler les villes, avec des pnj qui ont leurs routines,
// qui circulent » ; une modification de la ville ne doit pas casser leur fonctionnement).
// Chaque ville est décrite dans un fichier atheria_habitants_<ville>.js (atheriaHabitantsVille) :
//  - repères nommés (jamais de coordonnées dans les routines), métiers avec quatre moments (matin, journée, soir, nuit),
//    habitants (prénom, skin unique, métier) ;
//  - les habitants ne sont pas enregistrés dans le monde : ils apparaissent quand un joueur approche et disparaissent
//    30 s après le départ du dernier joueur ; la nuit, les dormeurs rentrent puis disparaissent ;
//  - tempête de cendres : tout le monde à l'abri sauf les sentinelles ; horde : civils aux abris, gardes sur le mur
//    (un métier peut avoir son propre abri « abri » et sa propre consigne de horde « horde ») ;
//  - territoire (option) : les gardes attaquent un joueur entré sur le territoire (Coupeurs de Majicavo) ;
//    métier « fuite » : fuit les joueurs (pillards) ; arme par métier ou par habitant (5e valeur) ;
//  - invulnérables dans les murs, tuables dehors (Mika 25/11) ; un habitant tué revient le matin suivant ;
//  - aucun clic droit (Mika 25/11 : pas d'interaction pour l'instant), pas de nom au-dessus de la tête.
// Repères vérifiés à chaque activation de la ville : un repère muré ou dans le vide est déplacé vers la place libre la
// plus proche (6 blocs au plus), sinon mis de côté et signalé (/atheria_habitants verifier <ville>).
var HAB_AFFICHAGE = Java.loadClass('de.markusbordihn.easynpc.data.display.DisplayAttributeType')
var HAB_NOM_VISIBLE = Java.loadClass('de.markusbordihn.easynpc.data.display.NameVisibilityType')
// En ligne seulement sur le signal de Mika (25/11 : « pas encore » pour Longoni) : false = aucun habitant n'apparaît.
var HAB_EN_LIGNE = false
var HAB = { villes: {}, etat: {}, horloge: 0, pres: 72, loin: 96 }
var HabBP = Java.loadClass('net.minecraft.core.BlockPos')
var HabAABB = Java.loadClass('net.minecraft.world.phys.AABB')

function atheriaHabitantsVille(nom, d) {
  d.nom = nom
  HAB.villes[nom] = d
  HAB.etat[nom] = { actif: false, vide: 0, ents: {}, ronde: {}, jeu: {}, suivi: {}, morts: {}, verifie: false, ecartes: {} }
}

function atheriaHabMoment(t) {
  t = t % 24000
  if (t >= 23000 || t < 3000) return 'matin'
  if (t < 10000) return 'journee'
  if (t < 13000) return 'soir'
  return 'nuit'
}

function atheriaHabScore(server, nom) {
  var sb = server.scoreboard, o = sb.getObjective('atheria')
  if (!o) return 0
  var SH = Java.loadClass('net.minecraft.world.scores.ScoreHolder')
  return sb.getOrCreatePlayerScore(SH.forNameOnly(nom), o).get()
}

// ce que fait l'habitant maintenant : « sorte:groupe »
function atheriaHabConsigne(v, h, moment, alerte) {
  var m = v.metiers[h[3]]
  var abri = 'abri:' + (m.abri || 'abri')
  if (alerte.horde) return m.horde || (m.garde ? (v.rondeHorde || 'ronde:r_mur') : abri)
  if (alerte.tempete && !m.tempete) return abri
  return m[moment]
}

function atheriaHabRepere(v, nom) {
  var r = v.reperes[nom]
  if (!r || HAB.etat[v.nom].ecartes[nom]) return null
  return r
}

function atheriaHabGroupe(v, groupe) {
  return Object.keys(v.reperes).filter(k => k.indexOf(groupe + '_') == 0 && !HAB.etat[v.nom].ecartes[k]).sort()
}

// étape vers un but lointain : le repère praticable à moins de 36 blocs qui rapproche le plus du but
var HAB_PERCHE = /^(mirador|c40guet|poste_|guet_|cellule)/
function atheriaHabEtape(v, ent, tx, tz, dist) {
  // d'abord les repères de plein air (rondes, portes, places, feux, champs), sinon n'importe lequel
  if (!v.cles) {
    v.cles = Object.keys(v.reperes).filter(k => !HAB_PERCHE.test(k))
    v.clesDehors = v.cles.filter(k => HAB_DEHORS.test(k))
  }
  return atheriaHabEtapeDans(v, v.clesDehors, ent, tx, tz, dist) || atheriaHabEtapeDans(v, v.cles, ent, tx, tz, dist)
}
var HAB_DEHORS = /^(r_|porte|place|rue|feu|etal|file|marche|entree|sas|portique|champs|barrage|cour|camp|quai)/
function atheriaHabEtapeDans(v, cles, ent, tx, tz, dist) {
  var best = null, bd = dist - 8, ec = HAB.etat[v.nom].ecartes
  cles.forEach(k => {
    if (ec[k]) return
    var r = v.reperes[k], ax = r[0] + 0.5 - ent.x, az = r[2] + 0.5 - ent.z
    if (ax * ax + az * az > 1296 || ax * ax + az * az < 64) return
    var bx = r[0] + 0.5 - tx, bz = r[2] + 0.5 - tz, d = Math.sqrt(bx * bx + bz * bz)
    if (d < bd) { bd = d; best = r }
  })
  return best
}

function atheriaHabDansMurs(v, x, z) {
  return v.murs.some(m => x >= m[0] && x <= m[2] && z >= m[1] && z <= m[3])
}

var HAB_ARMES = {
  epee: '{id:"minecraft:iron_sword",count:1}', hache: '{id:"minecraft:iron_axe",count:1}', hachette: '{id:"minecraft:stone_axe",count:1}',
  pistolet: '{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_data":{GunId:"tacz:glock_17",GunCurrentAmmoCount:17}}}'
}

function atheriaHabSnbt(v, h) {
  var m = v.metiers[h[3]], arme = h[4] || m.arme || (m.garde ? 'epee' : null)
  // tireurs (pistolet) : tir à distance ; territoire (Coupeurs) : ils rendent les coups
  var attaque = arme == 'pistolet' ? '{Type:"GUN_ATTACK",Prio:2,SpeedModifier:1.0d,AttackInterval:30,AttackRadius:16.0f}' : '{Type:"MELEE_ATTACK",Prio:2,SpeedModifier:1.1d}'
  var obj = m.garde
    ? '{Type:"FLOAT",Prio:0},{Type:"OPEN_DOOR",Prio:1},{Type:"CLOSE_DOOR",Prio:1},' + attaque + ',{Type:"ATTACK_MONSTER",Prio:2},' + (v.territoire ? '{Type:"HURT_BY_TARGET",Prio:1},' : '') + '{Type:"LOOK_AT_PLAYER",Prio:7}'
    : '{Type:"FLOAT",Prio:0},{Type:"OPEN_DOOR",Prio:1},{Type:"CLOSE_DOOR",Prio:1},{Type:"FLEE_MONSTER",Prio:1},' + (m.fuite ? '{Type:"FLEE_PLAYER",Prio:1},' : '') + '{Type:"LOOK_AT_PLAYER",Prio:7},{Type:"LOOK_RANDOM_AROUND",Prio:8}'
  var main = arme ? HAB_ARMES[arme] : '{}'
  var attr = '{id:"minecraft:generic.follow_range",base:64.0d},{id:"minecraft:generic.movement_speed",base:0.3d}' +
    (m.enfant ? ',{id:"minecraft:generic.scale",base:0.72d}' : '') + (m.garde ? ',{id:"minecraft:generic.attack_damage",base:5.0d}' : '')
  // nom jamais affiché (sinon « Humanoid » flotte au-dessus de chacun)
  return '{EasyNPCVersion:3,PersistenceRequired:1b,CustomNameVisible:0b,Tags:["ahab","ahab.' + v.nom + '","ahab.' + h[0] + '"],' +
    'EntityAttribute:{IsAttackableByPlayers:1b,IsAttackableByMonsters:1b,IsAttackableByFactions:1b,IsInvulnerable:0b,IsKnockbackResistant:0b,IsExplosionResistant:0b,HealthRegeneration:0.0d},' +
    'VariantType:"STEVE",SkinData:{Type:"RESOURCE_LOCATION",Texture:"atheria:textures/entity/habitants/' + h[2] + '.png"},' +
    'HandItems:[' + main + ',{}],HandDropChances:[0.0f,0.0f],ArmorDropChances:[0.0f,0.0f,0.0f,0.0f],' +
    'attributes:[' + attr + '],ObjectiveData:{ObjectiveDataSet:[' + obj + ']}}'
}

// place libre : sol solide, deux blocs traversables au-dessus
function atheriaHabLibre(level, x, y, z) {
  var sol = level.getBlockState(new HabBP(x, y - 1, z)), a = level.getBlockState(new HabBP(x, y, z)), b = level.getBlockState(new HabBP(x, y + 1, z))
  return sol.isSolid() && !a.isSolid() && !b.isSolid() && a.getFluidState().isEmpty()
}

// contrôle des repères (chunks chargés seulement) : déplacement de 6 blocs au plus, sinon écarté et signalé
function atheriaHabVerifier(v, level, forcer) {
  var e = HAB.etat[v.nom], rapport = []
  Object.keys(v.reperes).forEach(k => {
    var r = v.reperes[k], x = r[0], y = r[1], z = r[2]
    if (!level.isLoaded(new HabBP(x, y, z))) return
    if (atheriaHabLibre(level, x, y, z)) { delete e.ecartes[k]; return }
    for (var d = 1; d <= 6; d++) for (var dy = -2; dy <= 2; dy++) for (var dx = -d; dx <= d; dx++) for (var dz = -d; dz <= d; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) != d) continue
      if (atheriaHabLibre(level, x + dx, y + dy, z + dz)) {
        rapport.push(k + ' déplacé de ' + x + ' ' + y + ' ' + z + ' vers ' + (x + dx) + ' ' + (y + dy) + ' ' + (z + dz))
        v.reperes[k] = [x + dx, y + dy, z + dz, r[3]]
        delete e.ecartes[k]
        return
      }
    }
    e.ecartes[k] = true
    rapport.push(k + ' ÉCARTÉ (aucune place libre à 6 blocs de ' + x + ' ' + y + ' ' + z + ')')
  })
  rapport.forEach(l => console.warn('[Atheria habitants] ' + v.nom + ' : ' + l))
  return rapport
}

// territoire (Coupeurs, Mika 25/11 « hostiles sur leur territoire ») : neutres de loin, un joueur qui entre dans un
// rectangle du territoire est pris pour cible par les gardes à moins de 32 blocs (et les tireurs qui le voient plus loin) ; ils lâchent un
// joueur sorti du territoire et à plus de 24 blocs. Les créatifs et spectateurs sont ignorés.
function atheriaHabDansTerritoire(v, x, z) {
  return v.territoire.some(m => x >= m[0] && x <= m[2] && z >= m[1] && z <= m[3])
}

function atheriaHabTerritoire(v, m, level, ent) {
  var t = ent.getTarget()
  if (t != null) {
    if (t.isPlayer() && (!t.isAlive() || t.isCreative() || t.isSpectator() || (!atheriaHabDansTerritoire(v, t.x, t.z) && ent.distanceToSqr(t) > 576))) ent.setTarget(null)
    return
  }
  // à 32 blocs l'alerte est donnée (ils se préviennent, murs compris) ; plus loin, seuls les tireurs qui le voient
  var portee = m.portee || 32, best = null, bd = portee * portee + 1
  level.players.forEach(p => {
    if (p.isCreative() || p.isSpectator() || !p.isAlive() || !atheriaHabDansTerritoire(v, p.x, p.z)) return
    var d = ent.distanceToSqr(p)
    if (d < bd && (d < 1024 || ent.hasLineOfSight(p))) { best = p; bd = d }
  })
  if (best) ent.setTarget(best)
}

function atheriaHabFuir(level, ent, now, e, id) {
  e.fuite = e.fuite || {}
  var p = null, bd = 101
  level.players.forEach(q => {
    if (q.isCreative() || q.isSpectator() || !q.isAlive()) return
    var d = ent.distanceToSqr(q)
    if (d < bd) { p = q; bd = d }
  })
  if (p != null) {
    var dx = ent.x - p.x, dz = ent.z - p.z, n = Math.sqrt(dx * dx + dz * dz) || 1
    ent.getNavigation().moveTo(ent.x + dx / n * 18, ent.y, ent.z + dz / n * 18, 1.3)
    e.fuite[id] = now
    return true
  }
  return e.fuite[id] != null && now - e.fuite[id] < 6000
}

function atheriaHabActif(v, server) {
  var z = v.zone, r = v.rayon, ok = false
  server.players.forEach(p => {
    if (('' + p.level.dimension) !== 'minecraft:overworld' || p.isSpectator()) return
    if (p.x > z[0] - r && p.x < z[2] + r && p.z > z[1] - r && p.z < z[3] + r) ok = true
  })
  return ok
}

function atheriaHabRetirerTous(v, level) {
  var z = v.zone
  level.getEntities(null, new HabAABB(z[0] - 64, level.getMinBuildHeight(), z[1] - 64, z[2] + 64, level.getMaxBuildHeight(), z[3] + 64)).forEach(e => {
    if (e.tags.contains('ahab.' + v.nom)) e.discard()
  })
  HAB.etat[v.nom].ents = {}
}

// recense les habitants présents (tag ahab.<id>), retire les doublons
function atheriaHabRecenser(v, level) {
  var z = v.zone, ents = {}
  level.getEntities(null, new HabAABB(z[0] - 64, level.getMinBuildHeight(), z[1] - 64, z[2] + 64, level.getMaxBuildHeight(), z[3] + 64)).forEach(e => {
    if (!e.tags.contains('ahab.' + v.nom) || !e.isAlive()) return
    var id = null
    e.tags.forEach(t => { t = '' + t; if (t.indexOf('ahab.' + v.nom.charAt(0)) == 0 && t != 'ahab.' + v.nom) id = t.substring(5) })
    if (!id) return
    if (ents[id]) { e.discard(); return }
    ents[id] = e
  })
  HAB.etat[v.nom].ents = ents
  return ents
}

function atheriaHabProche(level, x, y, z, d) {
  var p = level.getNearestPlayer(x, y, z, d, false)
  return p != null
}

function atheriaHabTick(v, server) {
  var level = server.overworld(), e = HAB.etat[v.nom], now = Date.now()
  if (!atheriaHabActif(v, server)) {
    if (e.actif && now - e.vide > 30000) { atheriaHabRetirerTous(v, level); e.actif = false; e.verifie = false }
    return
  }
  e.vide = now
  if (!e.actif) { e.actif = true; console.info('[Atheria habitants] ' + v.nom + ' : ville active') }
  if (!e.verifie && level.isLoaded(new HabBP(Math.floor((v.zone[0] + v.zone[2]) / 2), 64, Math.floor((v.zone[1] + v.zone[3]) / 2)))) {
    atheriaHabVerifier(v, level); e.verifie = true
  }
  var jour = Math.floor(level.getDayTime() / 24000), moment = atheriaHabMoment(level.getDayTime())
  var alerte = { tempete: server.persistentData.getLong('atheria_tempete_fin') > now, horde: atheriaHabScore(server, '#horde') > 0 }
  var ents = atheriaHabRecenser(v, level)
  // rang de chaque habitant parmi ceux qui ont la même consigne (répartit les gens sur les repères du groupe)
  var rangs = {}, compte = {}
  v.habitants.forEach(h => {
    var c = atheriaHabConsigne(v, h, moment, alerte)
    rangs[h[0]] = compte[c] || 0
    compte[c] = (compte[c] || 0) + 1
  })
  v.habitants.forEach((h, i) => {
    try {
      var c = atheriaHabConsigne(v, h, moment, alerte), sorte = c.split(':')[0], groupe = c.split(':')[1]
      var ent = ents[h[0]]
      if (e.morts[h[0]] != null && e.morts[h[0]] >= jour) return
      var liste = atheriaHabGroupe(v, groupe)
      if (!liste.length) { if (ent) ent.discard(); return }
      var rang = rangs[h[0]]
      // ronde : points dans l'ordre, chacun part d'un point différent
      var cle
      if (sorte == 'ronde') {
        var idx = e.ronde[h[0]]
        if (idx == null || idx >= liste.length) idx = e.ronde[h[0]] = (rang * Math.max(1, Math.floor(liste.length / Math.max(1, compte[c])))) % liste.length
        cle = liste[idx]
      } else cle = liste[rang % liste.length]
      var r = v.reperes[cle]
      var tx = r[0] + 0.5, ty = r[1], tz = r[2] + 0.5
      if (sorte == 'jeu') {
        var j = e.jeu[h[0]]
        if (!j || now - j.t > 10000) j = e.jeu[h[0]] = { x: tx + Math.floor(Math.random() * 9) - 4, z: tz + Math.floor(Math.random() * 9) - 4, t: now }
        tx = j.x; tz = j.z
      }
      // FPS des joueurs (Mika 25/11) : un habitant n'existe que près d'un joueur (apparaît à 72 blocs, disparaît au-delà
      // de 96) ; le reste de la ville n'est pas rendu ni animé par les clients
      if (ent && !atheriaHabProche(level, ent.x, ent.y, ent.z, HAB.loin)) { ent.discard(); return }
      if (!ent) {
        // les dormeurs ne reviennent qu'au matin ; on n'apparaît que dans un chunk chargé, près d'un joueur
        if (sorte == 'dormir') return
        if (!atheriaHabProche(level, tx, ty, tz, HAB.pres)) return
        if (!level.isLoaded(new HabBP(r[0], r[1], r[2]))) return
        var dir = v.metiers[h[3]]
        server.runCommandSilent('execute in minecraft:overworld positioned ' + tx + ' ' + ty + ' ' + tz + ' rotated ' + (r[3] || 0) + ' 0 summon easy_npc:humanoid run data merge entity @s ' + atheriaHabSnbt(v, h))
        e.suivi[h[0]] = { x: tx, z: tz, t: now }
        return
      }
      // invulnérable dans les murs, tuable dehors
      // Easy NPC lit son propre attribut de combat (isInvulnerable() ne voit pas le drapeau vanilla) : on règle les deux
      var dedans = atheriaHabDansMurs(v, ent.x, ent.z)
      ent.setInvulnerable(dedans)
      var attrs = ent.getEntityAttributes(), ca = attrs.getCombatAttributes()
      if (ca.isInvulnerable() != dedans) attrs.setCombatAttributes(ca.withIsInvulnerable(dedans))
      // portes : par défaut Easy NPC ne les ouvre pas et retire l'objectif OPEN_DOOR (les habitants restaient devant)
      var ma = attrs.getMovementAttributes()
      if (!ma.canOpenDoor() || !ma.canPassDoor()) {
        attrs.setMovementAttributes(ma.withCanOpenDoor(true).withCanCloseDoor(true).withCanPassDoor(true))
        ent.refreshGroundNavigation(); ent.registerAttributeBasedObjectives()
      }
      // nom jamais affiché (Easy NPC remet « Humanoid » visible tant que son attribut d'affichage n'est pas NEVER)
      if (ent.isCustomNameVisible()) { ent.setDisplayAttribute(HAB_AFFICHAGE.NAME_VISIBILITY, HAB_NOM_VISIBLE.NEVER); ent.setCustomNameVisible(false) }
      if (v.territoire && v.metiers[h[3]].garde) atheriaHabTerritoire(v, v.metiers[h[3]], level, ent)
      // fuyards (pillards) : un joueur à moins de 10 blocs, ils détalent à l'opposé, puis reprennent leur routine
      if (v.metiers[h[3]].fuite && atheriaHabFuir(level, ent, now, e, h[0])) return
      // un ordre de marche toutes les 5 s, jamais tous ensemble
      if ((HAB.horloge + i) % 5) return
      if (ent.getTarget && ent.getTarget() != null) return
      var dx = ent.x - tx, dz = ent.z - tz, dist = Math.sqrt(dx * dx + dz * dz)
      if (dist < 1.8) {
        if (sorte == 'ronde') e.ronde[h[0]] = (e.ronde[h[0]] + 1) % liste.length
        else if (sorte == 'dormir') { ent.discard(); return }
        else if (r[3] != null && sorte != 'jeu') { ent.setYRot(r[3]); ent.setYHeadRot(r[3]) }
        e.suivi[h[0]] = { x: ent.x, z: ent.z, t: now }
        return
      }
      // Easy NPC ne trouve pas de chemin au-delà de ~64 blocs : loin du but, il marche de repère en repère
      var but = dist > 40 ? atheriaHabEtape(v, ent, tx, tz, dist) : null
      if (but) ent.getNavigation().moveTo(but[0] + 0.5, but[1], but[2] + 0.5, sorte == 'abri' ? 1.15 : 0.75)
      else ent.getNavigation().moveTo(tx, ty, tz, sorte == 'abri' ? 1.15 : 0.75)
      // coincé (moins d'un bloc en 30 s) et personne pour le voir : il rejoint son repère directement
      var s = e.suivi[h[0]]
      // poste perché (mirador, guérite à échelle) : arrivé au pied, il y monte, et il en descend de même (la marche des
      // PNJ ne prend pas les échelles)
      if (s) { s.c = cle; s.d = Math.round(dist) }
      if (dist < 10 && Math.abs(ent.y - ty) >= 2 && s && now - s.t > 4000) { ent.teleportTo(tx, ty, tz); e.suivi[h[0]] = { x: tx, z: tz, t: now }; return }
      if (!s || Math.abs(s.x - ent.x) + Math.abs(s.z - ent.z) > 1) e.suivi[h[0]] = { x: ent.x, z: ent.z, t: now }
      // Mika 30/11 : un habitant ne doit jamais rester bloqué. 10 s sans avancer : nouveau chemin (et nouveau point s'il
      // flâne) ; 15 s et personne pour le voir : il rejoint son repère ; 30 s : il le rejoint même devant un joueur
      else if (now - s.t > 10000 && !s.relance) {
        s.relance = true; ent.getNavigation().stop()
        if (sorte == 'jeu') delete e.jeu[h[0]]
      }
      else if (now - s.t > 30000 || (now - s.t > 15000 && !atheriaHabProche(level, ent.x, ent.y, ent.z, 32) && !atheriaHabProche(level, tx, ty, tz, 32))) {
        if (sorte == 'dormir') ent.discard()
        else ent.teleportTo(tx, ty, tz)
        e.suivi[h[0]] = { x: tx, z: tz, t: now }
      }
    } catch (err) {
      console.error('[Atheria habitants] ' + v.nom + ' ' + h[0] + ' : ' + err)
    }
  })
}

ServerEvents.tick(event => {
  var server = event.server
  if (!HAB_EN_LIGNE || server.tickCount % 20 != 11) return
  HAB.horloge++
  Object.keys(HAB.villes).forEach(n => {
    try { atheriaHabTick(HAB.villes[n], server) } catch (err) { console.error('[Atheria habitants] ' + n + ' : ' + err) }
  })
})

// un habitant tué (dehors) revient le matin suivant
EntityEvents.death(event => {
  var e = event.entity
  if (!e.tags.contains('ahab')) return
  Object.keys(HAB.villes).forEach(n => {
    if (!e.tags.contains('ahab.' + n)) return
    e.tags.forEach(t => {
      t = '' + t
      if (t.indexOf('ahab.') == 0 && t != 'ahab' && t != 'ahab.' + n) HAB.etat[n].morts[t.substring(5)] = Math.floor(e.level.getDayTime() / 24000)
    })
  })
})

ServerEvents.commandRegistry(event => {
  var { commands: Commands, arguments: Arg } = event
  event.register(Commands.literal('atheria_habitants').requires(src => src.hasPermission(2))
    .then(Commands.literal('etat').executes(ctx => {
      Object.keys(HAB.villes).forEach(n => {
        var e = HAB.etat[n], v = HAB.villes[n]
        ctx.source.sendSystemMessage(Text.of(n + ' : ' + (e.actif ? 'active' : 'endormie') + ', ' + Object.keys(e.ents).length + '/' + v.habitants.length +
          ' habitants, ' + Object.keys(v.reperes).length + ' repères, ' + Object.keys(e.ecartes).length + ' écartés'))
      })
      return 1
    }))
    .then(Commands.literal('verifier').then(Commands.argument('ville', Arg.STRING.create(event)).executes(ctx => {
      var v = HAB.villes[String(Arg.STRING.getResult(ctx, 'ville'))]
      if (!v) return 0
      var r = atheriaHabVerifier(v, ctx.source.server.overworld())
      ctx.source.sendSystemMessage(Text.of(r.length ? r.length + ' repères à revoir (détail dans la console)' : 'Tous les repères chargés sont libres.'))
      return 1
    })))
    .then(Commands.literal('retirer').then(Commands.argument('ville', Arg.STRING.create(event)).executes(ctx => {
      var v = HAB.villes[String(Arg.STRING.getResult(ctx, 'ville'))]
      if (!v) return 0
      atheriaHabRetirerTous(v, ctx.source.server.overworld())
      return 1
    }))))
})
