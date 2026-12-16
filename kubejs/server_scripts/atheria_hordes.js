// Atheria - nuits de horde qui ont un sens (Mika 6/12 : « des hordes attirées par le bruit, plus fortes la nuit, avec une
// récompense claire, sinon on finit par les fuir et elles deviennent pénibles »).
// The Hordes lance une horde tous les 7 jours (config/hordes-common.toml) ; atheria_lunes.js met #horde à 1 pendant
// ces nuits ; atheria_bruit.js fait porter le bruit plus loin (x1,75). Ici :
//  - au début de la nuit, une bannière dit ce qui se passe et ce que ça rapporte ;
//  - chaque infecté abattu pendant la nuit compte ; à l'aube, chacun touche ses bons : 1 bon pour 2 infectés
//    (au plus 20), plus 8 bons « Tenu jusqu'à l'aube » s'il en a abattu au moins 5 sans mourir de la nuit ;
//    le meilleur de la nuit est cité dans le journal de l'île ;
//  - un joueur qui se déconnecte avant l'aube touche ce qu'il a gagné à sa reconnexion (dans les 2 jours) ;
//  - pas pénible à la 40e heure : à l'aube, les infectés nés pendant la horde qui n'ont personne en vue sont retirés
//    (ils ne brûlent pas au soleil et restaient plantés autour des bases pendant des jours).
var HORDE = {
  bonsParKills: 2,      // 1 bon pour 2 infectés
  plafond: 20,
  tenuMin: 5,
  tenuBons: 8,
  rayonGarde: 24,       // à l'aube, un infecté de la horde qui a une cible ou un joueur à moins de 24 blocs reste
  // 16/12 : munitions récupérées à l'aube pour l'arme du joueur (celle en main, sinon la première du sac).
  // Le compte se fait en « équivalent 9 mm » : 1,5 balle par infecté abattu, de 8 à 90, puis converti au calibre de l'arme
  // par la valeur des munitions (atheria_eco_valeurs.js) : 90 balles de 9 mm valent 54 de 5,56, 23 cartouches de 12,
  // 4 balles de .50 ou 2 roquettes. Sans cela, une arme lourde en main rapportait 90 roquettes.
  ballesParKill: 1.5,
  ballesMin: 8,
  ballesMax: 90,
  etat: { active: false, jour: -1 }
}

function atheriaHordeActive(server) {
  try {
    var sb = server.getScoreboard(), obj = sb.getObjective('atheria')
    if (!obj) return false
    return sb.getOrCreatePlayerScore(Java.loadClass('net.minecraft.world.scores.ScoreHolder').forNameOnly('#horde'), obj).get() > 0
  } catch (e) {
    return false
  }
}

function atheriaHordeJour(server) {
  return Math.floor(server.overworld().getDayTime() / 24000)
}

// fiche de la nuit du joueur : { jour, kills, mort, paye }
function atheriaHordeFiche(p, jour) {
  var d = p.persistentData
  if (d.getInt('atheria_horde_jour') != jour) {
    d.putInt('atheria_horde_jour', jour)
    d.putInt('atheria_horde_kills', 0)
    d.putBoolean('atheria_horde_mort', false)
    d.putBoolean('atheria_horde_paye', false)
    d.putInt('atheria_horde_verse', 0)
    d.putInt('atheria_horde_kills_balles', 0)
    d.putBoolean('atheria_horde_tenu', false)
  }
  return d
}

// Paye ce qui est dû pour la nuit de la fiche. 11/12 : une nuit peut être coupée puis reprendre le même jour (le dernier
// joueur se déconnecte en pleine horde, l'heure s'arrête, il revient : même nuit). On retient donc ce qui a déjà été versé
// (atheria_horde_verse) et on ne paye que la différence : rien n'est payé deux fois, et les infectés abattus après la
// reprise ne sont plus perdus (avant, la fiche restait marquée « payée » jusqu'au lendemain).
function atheriaHordePayer(p) {
  var d = p.persistentData
  if (d.getInt('atheria_horde_jour') < 0 || d.getBoolean('atheria_horde_paye') || !d.contains('atheria_horde_jour')) return 0
  d.putBoolean('atheria_horde_paye', true)
  var kills = d.getInt('atheria_horde_kills'), mort = d.getBoolean('atheria_horde_mort')
  var bons = Math.min(HORDE.plafond, Math.floor(kills / HORDE.bonsParKills))
  var tenu = kills >= HORDE.tenuMin && !mort
  if (tenu) bons += HORDE.tenuBons
  if (tenu && !d.getBoolean('atheria_horde_tenu')) {
    d.putBoolean('atheria_horde_tenu', true)
    if (typeof atheriaAoAvancer === 'function') atheriaAoAvancer(p, 'horde', 1)
  }
  var verse = d.getInt('atheria_horde_verse'), du = bons - verse
  if (du <= 0) return 0
  d.putInt('atheria_horde_verse', bons)
  atheriaEcoDonner(p, du, 'horde')
  // munitions : seulement pour les infectés pas encore comptés (nuit coupée puis reprise le même jour)
  var dejaBalles = d.getInt('atheria_horde_kills_balles')
  var balles = atheriaHordeMunitions(p, kills - dejaBalles)
  if (balles > 0) d.putInt('atheria_horde_kills_balles', kills)
  atheriaHudBanniere(p, 'fin', 'Aube', tenu ? 'Tu as tenu' : 'La horde est passée',
    // deux lignes au plus sur le bandeau : la phrase est raccourcie quand il y a des munitions à annoncer
    kills + ' infecté' + (kills > 1 ? 's' : '') + ' abattu' + (kills > 1 ? 's' : '') + (balles > 0 ? ' : ' : ' cette nuit : ') + du + ' bons CAF' + (verse > 0 ? ' de plus' : '') +
    (tenu && verse < HORDE.tenuBons ? ', dont ' + HORDE.tenuBons + (balles > 0 ? ' pour avoir tenu' : ' pour avoir tenu jusqu\'au jour') : '') +
    (balles > 0 ? (tenu && verse < HORDE.tenuBons ? ', et ' : ' et ') + balles + ' munition' + (balles > 1 ? 's' : '') : '') + '.')
  return du
}

// valeur d'une munition en bons (grille de l'économie) ; à défaut, d'après les dégâts de l'arme (6 = une balle de 9 mm)
function atheriaHordeValeurBalle(cal, donnees) {
  try {
    if (typeof ATHERIA_VALEURS !== 'undefined') {
      var v = ATHERIA_VALEURS['tacz:ammo{' + cal + '}']
      if (v && v[0] > 0) return Number(v[0])
    }
  } catch (e) {}
  var ref = 0.264
  try {
    var b = donnees.getBulletData(), deg = Number(b.getDamageAmount()) * Math.max(1, Number(b.getBulletAmount()))
    var ex = b.getExplosionData()
    if (ex != null) deg += Number(ex.getDamage())
    return ref * Math.max(1, deg / 6)
  } catch (e) {}
  return ref * 2
}

// munitions récupérées sur la nuit, au calibre de l'arme du joueur ; rien s'il n'a pas d'arme à feu ou n'a rien abattu.
// Un joueur mort ou à terre à l'aube les reçoit à sa réapparition (données au sol d'un mort, elles étaient perdues).
function atheriaHordeMunitions(p, kills) {
  if (kills < 1) return 0
  var gid = ''
  try {
    var DC = Java.loadClass('net.minecraft.core.component.DataComponents').CUSTOM_DATA
    var lire = st => { if (!gid && st && !st.isEmpty() && String(st.id) == 'tacz:modern_kinetic_gun') { var cd = st.get(DC); if (cd) gid = String(cd.copyTag().getString('GunId')) } }
    lire(p.getMainHandItem())
    var inv = p.getInventory()
    for (var i = 0; i < inv.getContainerSize() && !gid; i++) lire(inv.getItem(i))
    if (!gid) return 0
    var idx = Java.loadClass('com.tacz.guns.api.TimelessAPI').getCommonGunIndex(Java.loadClass('net.minecraft.resources.ResourceLocation').parse(gid))
    if (!idx.isPresent()) return 0
    var donnees = idx.get().getGunData()
    var cal = String(donnees.getAmmoId())
    if (!/^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(cal)) return 0
    var equiv = Math.max(HORDE.ballesMin, Math.min(HORDE.ballesMax, Math.round(kills * HORDE.ballesParKill)))
    var n = Math.max(1, Math.round(equiv * 0.264 / atheriaHordeValeurBalle(cal, donnees))) | 0
    if (!p.isAlive() || p.getHealth() <= 0) {
      p.persistentData.putString('atheria_horde_balles_cal', cal)
      p.persistentData.putInt('atheria_horde_balles_n', n)
      return n
    }
    atheriaHordeDonnerBalles(p, cal, n)
    return n
  } catch (e) {
    console.error('[Atheria horde] munitions ' + e)
    return 0
  }
}

function atheriaHordeDonnerBalles(p, cal, n) {
  p.server.runCommandSilent('give ' + p.username + ' tacz:ammo[minecraft:custom_data={AmmoId:"' + cal + '"}] ' + (n | 0))
}

// munitions dues à un joueur qui était mort à l'aube
function atheriaHordeBallesDues(p) {
  var d = p.persistentData
  if (!d.contains('atheria_horde_balles_n')) return
  var n = d.getInt('atheria_horde_balles_n'), cal = String(d.getString('atheria_horde_balles_cal'))
  d.remove('atheria_horde_balles_n')
  d.remove('atheria_horde_balles_cal')
  if (n > 0 && /^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(cal)) atheriaHordeDonnerBalles(p, cal, n)
}

PlayerEvents.respawned(event => {
  var p = event.player
  p.server.scheduleInTicks(20, () => { if (p.isAlive()) atheriaHordeBallesDues(p) })
})

// retire les infectés de la horde qui traînent sans cible loin des joueurs
function atheriaHordeNettoyer(server) {
  var level = server.overworld(), retires = 0, r2 = HORDE.rayonGarde * HORDE.rayonGarde
  var liste = []
  level.getEntities().forEach(e => { if (e.tags.contains('atheria_horde_nuit')) liste.push(e) })
  liste.forEach(e => {
    if (!e.isAlive()) return
    if (e.getTarget && e.getTarget() != null) return
    var proche = false
    level.getPlayers().forEach(p => { if (!proche && p.distanceToSqr(e) < r2) proche = true })
    if (proche) { e.removeTag('atheria_horde_nuit'); return }
    e.discard()
    retires++
  })
  if (retires > 0) console.info('[Atheria horde] aube : ' + retires + ' infectés de la horde retirés')
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 100 != 75) return
  var active = atheriaHordeActive(server), jour = atheriaHordeJour(server)
  if (active && !HORDE.etat.active) {
    HORDE.etat.active = true
    HORDE.etat.jour = jour
    server.persistentData.putInt('atheria_horde_nuit', jour)
    if (typeof atheriaDiscord === 'function') atheriaDiscord(D => D.danger('Nuit de horde sur l\'île',
      'Le bruit porte loin cette nuit. Chaque infecté abattu se paye à l\'aube, et tenir jusqu\'au jour rapporte plus.'))
    server.players.forEach(p => {
      atheriaHordeFiche(p, jour).putBoolean('atheria_horde_paye', false)
      atheriaHudBanniere(p, 'danger', 'Nuit de horde', 'Ils arrivent',
        'Le bruit porte loin cette nuit. Chaque infecté abattu se paye à l\'aube, et tenir jusqu\'au jour rapporte plus.')
    })
  } else if (!active && HORDE.etat.active) {
    HORDE.etat.active = false
    var meilleur = null, max = 0
    server.players.forEach(p => {
      if (p.persistentData.getInt('atheria_horde_jour') != HORDE.etat.jour) return
      var k = p.persistentData.getInt('atheria_horde_kills')
      if (k > max) { max = k; meilleur = p }
      atheriaHordePayer(p)
    })
    if (meilleur && max >= 10 && typeof atheriaJournal === 'function') atheriaJournal(server, 'minecraft:zombie_head', meilleur.username + ' a abattu ' + max + ' infectés pendant la nuit de horde.', 'rouge', meilleur.username)
    atheriaHordeNettoyer(server)
  }
})

// reprise après un redémarrage pendant une nuit de horde
ServerEvents.loaded(event => {
  HORDE.etat.active = false
  HORDE.etat.jour = event.server.persistentData.getInt('atheria_horde_nuit')
})

EntityEvents.spawned(event => {
  var e = event.entity
  if (!HORDE.etat.active || e.level.isClientSide() || !e.isLiving()) return
  if (typeof bruitEstInfecte === 'function' && bruitEstInfecte(e)) e.addTag('atheria_horde_nuit')
})

EntityEvents.death(event => {
  if (!HORDE.etat.active) return
  var e = event.entity
  if (e.isPlayer()) {
    atheriaHordeFiche(e, HORDE.etat.jour).putBoolean('atheria_horde_mort', true)
    return
  }
  var src = event.source, tueur = src ? src.actual : null
  if (!tueur || !tueur.isPlayer() || typeof bruitEstInfecte !== 'function' || !bruitEstInfecte(e)) return
  var d = atheriaHordeFiche(tueur, HORDE.etat.jour)
  d.putInt('atheria_horde_kills', d.getInt('atheria_horde_kills') + 1)
  var k = d.getInt('atheria_horde_kills')
  if (k % 5 == 0) atheriaHudAction(tueur, 'minecraft:zombie_head', k + ' infectés cette nuit : ' + Math.min(HORDE.plafond, Math.floor(k / HORDE.bonsParKills)) + ' bons à l\'aube', 'ambre')
})

PlayerEvents.loggedIn(event => {
  var p = event.player, server = p.server
  var d = p.persistentData
  if (p.isAlive()) atheriaHordeBallesDues(p)
  if (!d.contains('atheria_horde_jour')) return
  var jour = d.getInt('atheria_horde_jour')
  // nuit finie pendant son absence (pas plus de 2 jours de jeu) : on paye ; nuit en cours : on reprend sa fiche
  if (HORDE.etat.active && jour == HORDE.etat.jour) { d.putBoolean('atheria_horde_paye', false); return }
  // 10 s plus tard : si la même nuit a repris entre-temps (il était le dernier joueur, l'heure s'était arrêtée), on attend l'aube
  if (atheriaHordeJour(server) - jour <= 2) server.scheduleInTicks(200, () => {
    if (HORDE.etat.active && jour == HORDE.etat.jour) { d.putBoolean('atheria_horde_paye', false); return }
    if (p.isAlive()) atheriaHordePayer(p)
  })
  else d.putBoolean('atheria_horde_paye', true)
})
