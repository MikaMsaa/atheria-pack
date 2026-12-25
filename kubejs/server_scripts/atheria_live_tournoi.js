// Atheria - soirée live « Le tournoi d'Angellow », version 2 (Mika 24/12 : mini-jeux variés inspirés des grands FPS,
// surtout du PvP, solo et en équipe ; format « 7 jeux + finale, 1 h 30 » choisi par Mika le 24/12).
// Doc : « Le tournoi d'Angellow : les mini-jeux » (https://claude.ai/artifact/PepXvaVzAPaCYsnVdM3PwU).
// Lieu : l'arène mini-ville (dimension atheria_arene:arene, datapack kubejs/data/atheria_arene, validée par Mika le 28/11).
// Déroulé (/live tournoi start [min]) : 5 min d'inscription (/tournoi depuis n'importe où), puis 7 jeux à la suite,
// 45 s d'entracte entre deux (classement, nouvelles équipes, règle du jeu suivant), puis la finale des 4 meilleurs.
// Rien à perdre : à l'entrée, l'inventaire, la santé de chaque membre et la faim sont mis de côté (et copiés dans le
// journal de dépannage), puis rendus à la sortie avec la place et le mode de jeu d'avant. Le coup fatal donne un KO.
// Points du tournoi : jeu solo 100, 80, 65, 50, 40, 30, 20 puis 10 ; jeu d'équipe 60 au camp gagnant, 30 à l'autre ;
// + 1 à 20 de bonus d'actions (frags, objectifs, médailles). Les frags du tournoi ne touchent ni la cote, ni la traque,
// ni les primes, ni l'honneur de la semaine (atheria_combat_credit.js), et la protection PvP des débutants ne joue pas ici.
// Ops : /live tournoi manche suivante (termine le jeu en cours) | /live tournoi manche rejouer (relance le jeu en cours).
var TN = {
  dim: 'atheria_arene:arene',
  inscriptionSec: 300, entracteSec: 45,
  points: [100, 80, 65, 50, 40, 30, 20], pointsAutres: 10, gagne: 60, perd: 30, bonusMax: 20,
  // vue des spectateurs : au-dessus de la ville, tournée vers la place
  vue: [160.5, 100, 118.5], centre: [160, 160],
  dureeMin: 100,
  armure: ['fracturepoint:iz_helmet_ops', 'fracturepoint:beta7_chestplate', 'fracturepoint:beta7_leggings', 'fracturepoint:beta7_boots'],
  couteau: 'militaristic_armor:combat_knife',
  // munition, chargeur, mode de tir (données du pack d'armes de TaCZ)
  armes: {
    glock_17: ['9mm', 17, 'SEMI'], deagle: ['50ae', 7, 'SEMI'], uzi: ['9mm', 20, 'AUTO'], hk_mp5a5: ['9mm', 30, 'AUTO'],
    vector45: ['45acp', 20, 'AUTO'], m870: ['12g', 5, 'SEMI'], ak47: ['762x39', 30, 'AUTO'], m4a1: ['556x45', 30, 'AUTO'],
    scar_h: ['308', 20, 'SEMI'], m249: ['556x45', 75, 'AUTO'], ai_awp: ['338', 5, 'SEMI'], kar98: ['792x57', 4, 'SEMI']
  },
  noms: { glock_17: 'Glock 17', deagle: 'Desert Eagle', uzi: 'Uzi', hk_mp5a5: 'MP5', vector45: 'Vector', m870: 'M870',
    ak47: 'AK-47', m4a1: 'M4A1', scar_h: 'SCAR-H', m249: 'M249', ai_awp: 'AWP', kar98: 'Kar98' },
  classes: { assaut: ['Assaut', 'm4a1', null], eclaireur: ['Éclaireur', 'hk_mp5a5', 'speed'], tireur: ['Tireur', 'kar98', null], choc: ['Choc', 'm870', null] },
  // 5 zones du point chaud : x, y des pieds, z, rayon
  zones: [[159.5, 65, 150.5, 5, 'la place du château d\'eau'], [147.5, 65, 101.5, 5, 'l\'entrepôt nord'], [188.5, 65, 207.5, 5, 'le chantier sud'],
    [160.5, 60, 159.5, 4, 'la salle sous la place'], [191.5, 65, 101.5, 4, 'la cour nord']],
  sites: { A: [140, 96, 154, 107, 'l\'entrepôt nord'], B: [165, 212, 179, 223, 'l\'entrepôt sud'] },
  attaque: [[99.5, 158.5], [99.5, 161.5], [102.5, 157.5], [102.5, 162.5], [105.5, 159.5]],
  defense: [[166.5, 156.5], [168.5, 160.5], [166.5, 164.5], [171.5, 158.5], [171.5, 162.5]],
  duel: [[147.5, 160.5], [172.5, 159.5]],
  goulag: [[21.5, 160.5], [33.5, 160.5]],
  // magasin du sabotage : prix en jetons (sans rapport avec les bons CAF)
  magasin: {
    deagle: ['Desert Eagle', 700, 'arme'], mp5: ['MP5', 1500, 'arme'], m870: ['M870', 1800, 'arme'], ak47: ['AK-47', 2700, 'arme'],
    m4a1: ['M4A1', 3100, 'arme'], awp: ['AWP', 4750, 'arme'], gilet: ['Gilet et casque', 1000, 'gilet'],
    flash: ['Flash', 200, 'grenade'], fumee: ['Fumigène', 300, 'grenade'], molotov: ['Molotov', 400, 'grenade'], grenade: ['Grenade', 300, 'grenade']
  }
}
var TN_POINTS = [[98,116],[98,158],[98,218],[101,104],[101,143],[101,200],[104,185],[107,116],[107,134],[107,152],[107,167],[107,176],[110,104],[110,212],[113,221],[116,116],[116,185],[119,104],[122,161],[122,200],[125,98],[125,113],[125,122],[125,134],[125,149],[125,185],[131,161],[134,104],[134,122],[143,110],[143,122],[143,134],[143,146],[146,155],[146,164],[146,176],[146,185],[146,194],[152,110],[152,122],[152,146],[155,101],[155,173],[158,188],[158,206],[161,107],[161,119],[161,134],[161,143],[161,152],[161,167],[161,197],[161,221],[167,176],[167,209],[170,152],[170,161],[170,197],[173,128],[173,137],[176,104],[176,119],[176,146],[176,167],[179,182],[179,197],[182,155],[182,164],[185,98],[185,113],[185,122],[185,206],[188,170],[188,179],[191,113],[191,152],[191,161],[194,122],[194,191],[194,206],[197,107],[197,134],[200,149],[200,158],[200,176],[203,116],[203,203],[206,95],[206,170],[209,104],[209,137],[212,152],[212,170],[215,161],[218,104]]
// course aux armes : 12 marches, la dernière est le couteau en or
var TN_ECHELLE = ['glock_17', 'deagle', 'uzi', 'hk_mp5a5', 'vector45', 'm870', 'ak47', 'm4a1', 'scar_h', 'm249', 'ai_awp', 'or']
var TN_PROGRAMME = ['course', 'point', 'cholera', 'sabotage', 'papiers', 'puff', 'zone', 'finale']

var TN_IS = Java.loadClass('net.minecraft.world.item.ItemStack')
var TN_OPS = Java.loadClass('net.minecraft.nbt.NbtOps')
var TN_SNBT = Java.loadClass('net.minecraft.nbt.TagParser')
var TN_MODES = Java.loadClass('net.minecraft.world.level.GameType')
var TN_FA = null
try { TN_FA = Java.loadClass('ichttt.mods.firstaid.common.util.CommonUtils') } catch (x) { TN_FA = null }

// ---------------------------------------------------------------- outils
function tnDansArene(p) { return ('' + p.level.dimension) === TN.dim }
function tnNiveau(server) { var r = null; server.getAllLevels().forEach(l => { if (('' + l.dimension) === TN.dim) r = l }); return r }
function tnHasard(l) { return l[Math.floor(Math.random() * l.length)] }
function tnMelanger(l) { for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t } return l }
function tnDist(a, x, z) { var dx = a.x - x, dz = a.z - z; return Math.sqrt(dx * dx + dz * dz) }
function tnMode(p, nom) { try { p.setGameMode(TN_MODES.byName(nom, TN_MODES.SURVIVAL)) } catch (x) { console.error('[Atheria tournoi] mode : ' + x) } }
// arène prête : la remise à neuf (datapack atheria_arene, score #etape) est finie ; environ 7 s (1 min la toute première pose)
var TN_SCORE = Java.loadClass('net.minecraft.world.scores.ScoreHolder')
function tnArenePrete(server) {
  try {
    var sb = server.getScoreboard(), o = sb.getObjective('atheria_arene')
    if (!o) return true
    var sc = sb.getPlayerScoreInfo(TN_SCORE.forNameOnly('#etape'), o)
    return !sc || sc.value() < 1
  } catch (x) { return true }
}
var TN_SOIREE = 0   // numéro de soirée : une remise à neuf différée ne part pas si une autre soirée a commencé entre-temps
// arène neuve : la dernière remise à neuf est allée au bout et aucune soirée ne s'y est jouée depuis (score #propre)
function tnArenePropre(server) {
  try {
    var sb = server.getScoreboard(), o = sb.getObjective('atheria_arene')
    var sc = o ? sb.getPlayerScoreInfo(TN_SCORE.forNameOnly('#propre'), o) : null
    return !!sc && sc.value() == 1 && tnArenePrete(server)
  } catch (x) { return false }
}
function tnCmd(server, c) { server.runCommandSilent('execute in ' + TN.dim + ' run ' + c) }
function tnFusil(id) {
  var g = TN.armes[id]
  return 'tacz:modern_kinetic_gun[minecraft:custom_data={GunId:"tacz:' + id + '",GunCurrentAmmoCount:' + g[1] + ',HasBulletInBarrel:1b,GunFireMode:"' + g[2] + '"}] 1'
}
// Icône d'arme des lignes d'action : un fusil TaCZ sans GunId se dessine en carré rose et noir (film du PC, 25/12)
function tnIcone(id) { return 'tacz:modern_kinetic_gun[minecraft:custom_data={GunId:"tacz:' + (id || 'glock_17') + '"}]' }
function tnMun(id, chargeurs) { var g = TN.armes[id]; return 'tacz:ammo[minecraft:custom_data={AmmoId:"tacz:' + g[0] + '"}] ' + Math.max(1, g[1] * chargeurs) }
function tnLancer(id) { return 'lrtactical:throwable[minecraft:custom_data={ThrowableId:"lrtactical:' + id + '"}] 1' }
var TN_OR = 'lrtactical:melee[minecraft:custom_data={MeleeWeaponId:"lrtactical:karambit"},minecraft:custom_name=\'{"text":"Couteau en or","color":"gold","italic":false}\',minecraft:enchantment_glint_override=true] 1'
function tnAuCouteau(a) { var id = '' + a.mainHandItem.id; return id.indexOf('combat_knife') >= 0 || id.indexOf('lrtactical:melee') >= 0 || id.indexOf('machete') >= 0 }

function tnTp(server, p, x, y, z, vers) {
  if (atheriaLiveFaux(p)) { p.setPos(x, y, z); return }
  if (typeof atheriaArriveeLiberer === 'function') atheriaArriveeLiberer(p, 'tournoi')
  if (p.isPassenger() && typeof rmtsFaireDescendre === 'function') rmtsFaireDescendre(p)   // descente propre d'un véhicule (atheria_rallye_mts.js)
  tnCmd(server, 'tp ' + p.username + ' ' + x.toFixed(2) + ' ' + y + ' ' + z.toFixed(2) + (vers ? ' facing ' + vers[0] + ' ' + (y + 1) + ' ' + vers[1] : ''))
}
// regard à l'apparition : la direction la plus dégagée à hauteur des yeux, de préférence vers le centre (pas le nez contre un mur, vu sur le PC)
// un point de TN_POINTS est un bloc : son coin mettrait le joueur à cheval sur les blocs voisins, à moitié dans un mur (banc 25/12)
function tnMilieu(v) { return v % 1 === 0 ? v + 0.5 : v }
function tnRegard(server, x, y, z) {
  var l = tnNiveau(server), cx = TN.centre[0] - x, cz = TN.centre[1] - z, cn = Math.sqrt(cx * cx + cz * cz) || 1, best = null, bs = -1
  if (!l || typeof lcPlein !== 'function') return TN.centre
  for (var k = 0; k < 16; k++) {
    var a = k * Math.PI / 8, dx = Math.cos(a), dz = Math.sin(a), n = 0
    while (n < 24 && !lcPlein(l, x + dx * (n + 1), y + 1.6, z + dz * (n + 1))) n++
    var sc = n + 6 * (dx * cx + dz * cz) / cn
    if (sc > bs) { bs = sc; best = [x + dx * 10, z + dz * 10] }
  }
  return best
}
// filet : plus de place d'origine connue, retour au point d'apparition du monde
function tnVersSpawn(server, p) { var sp = server.overworld().getSharedSpawnPos(); server.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + (sp.x + 0.5) + ' ' + sp.y + ' ' + (sp.z + 0.5)) }
function tnVue(server, p) { tnTp(server, p, TN.vue[0], TN.vue[1], TN.vue[2], TN.centre) }

// ---------------------------------------------------------------- entrée et sortie
// emplacements Curios (sac à dos porté au dos) : mis de côté avec le sac, sinon le joueur ouvre son sac à dos dans l'arène
// (ses soins, son armure) et peut y ranger le kit pour le garder (relu par le fil anti-triche, 25/12)
var TN_CU = null
try { TN_CU = Java.loadClass('top.theillusivec4.curios.api.CuriosApi') } catch (x) { }
function tnCurios(p) { if (!TN_CU) return null; try { var o = TN_CU.getCuriosInventory(p); return o.isPresent() ? o.get().getEquippedCurios() : null } catch (x) { return null } }
function tnModele(p) { if (!TN_FA) return null; try { return TN_FA.getDamageModel(p) } catch (x) { return null } }

function tnMettreDeCote(p) {
  var pd = p.persistentData
  if (pd.contains('atheria_tournoi_sac')) return
  var mode = 'survival'
  try { mode = String(p.gameMode.getGameModeForPlayer().getName()) } catch (x) {}
  pd.putString('atheria_tournoi_origine', JSON.stringify({ dim: '' + p.level.dimension, x: p.x, y: p.y, z: p.z, mode: mode == 'spectator' ? 'survival' : mode }))
  var ops = p.registryAccess().createSerializationContext(TN_OPS.INSTANCE), inv = p.inventory, sac = []
  for (var i = 0; i < inv.getContainerSize(); i++) {
    var st = inv.getItem(i)
    if (!st.isEmpty()) sac.push([i, String(TN_IS.CODEC.encodeStart(ops, st).getOrThrow())])
  }
  pd.putString('atheria_tournoi_sac', JSON.stringify(sac))
  pd.putFloat('atheria_tournoi_vie', p.health)
  pd.putInt('atheria_tournoi_faim', p.foodData.getFoodLevel())
  var mo = tnModele(p), parts = []
  if (mo) { mo.forEach(part => { parts.push(part.currentHealth) }); pd.putString('atheria_tournoi_fa', JSON.stringify(parts)) }
  var cu = tnCurios(p), cs = []
  if (cu) for (var c = 0; c < cu.getSlots(); c++) { var sc = cu.getStackInSlot(c); if (!sc.isEmpty()) { cs.push([c, String(TN_IS.CODEC.encodeStart(ops, sc).getOrThrow())]); cu.setStackInSlot(c, TN_IS.EMPTY) } }
  if (cs.length) pd.putString('atheria_tournoi_curios', JSON.stringify(cs))
  p.inventory.clearContent()
}

function tnRendre(server, p) {
  var pd = p.persistentData
  if (!pd.contains('atheria_tournoi_sac')) return
  var sac = []
  try { sac = JSON.parse(String(pd.getString('atheria_tournoi_sac'))) } catch (x) { console.error('[Atheria tournoi] sac illisible de ' + p.username + ' : ' + pd.getString('atheria_tournoi_sac')); return }
  var ops = p.registryAccess().createSerializationContext(TN_OPS.INSTANCE)
  p.inventory.clearContent()
  sac.forEach(o => {
    try { p.inventory.setItem(o[0], TN_IS.CODEC.parse(ops, TN_SNBT.parseTag(o[1])).getOrThrow()) }
    catch (x) { console.error('[Atheria tournoi] objet non rendu à ' + p.username + ' (case ' + o[0] + ') : ' + o[1] + ' : ' + x) }
  })
  var mo = tnModele(p)
  if (mo && pd.contains('atheria_tournoi_fa')) {
    try {
      var parts = JSON.parse(String(pd.getString('atheria_tournoi_fa'))), k = 0
      mo.forEach(part => { if (k < parts.length) part.currentHealth = parts[k]; k++ })
      mo.scheduleResync()
    } catch (x) { console.error('[Atheria tournoi] First Aid : ' + x) }
  }
  p.setHealth(Math.max(1, pd.getFloat('atheria_tournoi_vie')))
  p.foodData.setFoodLevel(pd.getInt('atheria_tournoi_faim'))
  if (pd.contains('atheria_tournoi_curios')) {
    var cu = tnCurios(p)
    try {
      JSON.parse(String(pd.getString('atheria_tournoi_curios'))).forEach(o => {
        var st = TN_IS.CODEC.parse(ops, TN_SNBT.parseTag(o[1])).getOrThrow()
        // emplacement occupé ou disparu : l'objet va dans l'inventaire, jamais perdu
        if (cu && o[0] < cu.getSlots() && cu.getStackInSlot(o[0]).isEmpty()) cu.setStackInSlot(o[0], st); else p.inventory.placeItemBackInInventory(st)
      })
      pd.remove('atheria_tournoi_curios')
    } catch (x) { console.error('[Atheria tournoi] Curios non rendus à ' + p.username + ' : ' + x) }
  }
  ;['atheria_tournoi_sac', 'atheria_tournoi_fa', 'atheria_tournoi_vie', 'atheria_tournoi_faim'].forEach(k => pd.remove(k))
  if (typeof ADMIN_JOURNAL !== 'undefined' && ADMIN_JOURNAL.gains) delete ADMIN_JOURNAL.gains[p.username]   // pas d'alerte « duplication » au retour du sac
}

// sortie : sac, mode, place et dimension d'avant, 10 s sans dégâts
function tnSortir(server, p) {
  var pd = p.persistentData
  if (!pd.contains('atheria_tournoi_origine') && !pd.contains('atheria_tournoi_sac')) return
  var o = {}
  try { o = JSON.parse(String(pd.getString('atheria_tournoi_origine'))) } catch (x) {}
  try { p.setCamera(p) } catch (x) {}
  server.runCommandSilent('effect clear ' + p.username)
  tnRendre(server, p)
  pd.remove('atheria_tournoi_origine'); pd.remove('atheria_tournoi_spec')
  tnMode(p, o.mode || 'survival')
  var dim = o.dim && o.dim != TN.dim ? o.dim : 'minecraft:overworld'
  if (o.x != null) server.runCommandSilent('execute in ' + dim + ' run tp ' + p.username + ' ' + o.x.toFixed(2) + ' ' + (Math.round(o.y * 100) / 100) + ' ' + o.z.toFixed(2))
  else if (tnDansArene(p)) tnVersSpawn(server, p)
  server.runCommandSilent('effect give ' + p.username + ' minecraft:resistance 10 4 true')
}

// ---------------------------------------------------------------- état du tournoi
function tnEtat(server) { var e = atheriaLiveEtat(server); return e && e.nom == 'tournoi' && e.phase == 'encours' ? e : null }
function tnJoueurs(d) { return Object.keys(d.j) }
function tnPresents(ctx) { return tnJoueurs(ctx.d).filter(n => { var p = ctx.trouver(n); return p && tnDansArene(p) }) }
function tnGain(m, s) { return s >= m.fin - 60 ? 2 : 1 }   // points doublés la dernière minute
function tnBonus(m, nom, n) { m.bonus[nom] = Math.min(TN.bonusMax, (m.bonus[nom] || 0) + n) }

// spectateur dans l'arène (entre deux jeux, KO, éliminé)
function tnSpectateur(ctx, p, rester) {
  var j = ctx.d.j['' + p.username]
  if (j) j.etat = 'spec'
  p.persistentData.putBoolean('atheria_tournoi_spec', true)
  p.inventory.clearContent()
  tnMode(p, 'spectator')
  if (!rester) tnVue(ctx.server, p)
}

// apparition : point loin des ennemis vivants (et dans la moitié du camp en jeu d'équipe), kit du jeu, 3 s de protection
function tnApparaitre(ctx, m, nom, s, point) {
  var p = ctx.trouver(nom), d = ctx.d, jeu = TN_JEUX[m.jeu]
  if (!p) return
  var pt = point || tnPoint(ctx, m, nom)
  p.persistentData.remove('atheria_tournoi_spec')
  try { p.setCamera(p) } catch (x) {}
  var px = tnMilieu(pt[0]), py = pt.length > 2 ? pt[2] : 65, pz = tnMilieu(pt[1])
  tnTp(ctx.server, p, px, py, pz, tnRegard(ctx.server, px, py, pz))
  tnMode(p, 'adventure')
  tnEquiper(ctx, m, p)
  var mo = tnModele(p)
  if (mo) { mo.forEach(part => { part.currentHealth = part.getMaxHealth() }); mo.scheduleResync() }
  p.setHealth(p.maxHealth); p.foodData.setFoodLevel(20); p.clearFire()
  ctx.server.runCommandSilent('effect clear ' + nom)
  ctx.server.runCommandSilent('effect give ' + nom + ' minecraft:saturation infinite 0 true')
  if (jeu.effets) jeu.effets(ctx, m, nom).forEach(ef => ctx.server.runCommandSilent('effect give ' + nom + ' ' + ef + ' true'))
  if (typeof tnsEffetsRoue === 'function') tnsEffetsRoue(ctx, nom)
  d.j[nom].etat = 'vivant'
  if (typeof tnsApparition === 'function') tnsApparition(ctx, nom)
  m.prot[nom] = s + 3
  if (m.joue.indexOf(nom) < 0) m.joue.push(nom)
}

// ÉCHAUFFEMENT pendant les inscriptions (comme dans les jeux de tir en ligne) : pistolet, réapparition tout de suite, aucun point.
// On y entre en s'inscrivant (sauf dans les 25 dernières secondes) ; tout le monde redevient spectateur à la fin des inscriptions.
function tnEchEntrer(ctx, n) {
  var d = ctx.d
  if (d.phase != 'inscription' || TN.inscriptionSec - ctx.secondes < 25 || !ctx.trouver(n)) return
  d.ech = d.ech || {}; d.ech[n] = { f: 0, prot: 0 }
  tnEchApparaitre(ctx, n)
  ctx.action(ctx.trouver(n), tnIcone(), 'Échauffement au pistolet, sans points, jusqu\'à la fin des inscriptions.', 'or')
}
function tnEchApparaitre(ctx, n) {
  var d = ctx.d, p = ctx.trouver(n)
  if (!p || !d.ech || !d.ech[n]) return
  // le point le plus loin des autres, parmi 12 tirés au hasard
  var autres = Object.keys(d.ech).filter(x => x != n).map(x => ctx.trouver(x)).filter(q => q && tnDansArene(q)), pt = null, bd = -1
  tnMelanger(TN_POINTS.slice()).slice(0, 12).forEach(q => { var dm = 999; autres.forEach(o => { dm = Math.min(dm, tnDist(o, q[0], q[1])) }); if (dm > bd) { bd = dm; pt = q } })
  p.persistentData.remove('atheria_tournoi_spec')
  try { p.setCamera(p) } catch (x) {}
  tnTp(ctx.server, p, tnMilieu(pt[0]), 65, tnMilieu(pt[1]), tnRegard(ctx.server, tnMilieu(pt[0]), 65, tnMilieu(pt[1])))
  tnMode(p, 'adventure')
  p.inventory.clearContent()
  ctx.server.runCommandSilent('give ' + n + ' ' + tnFusil('glock_17')); ctx.server.runCommandSilent('give ' + n + ' ' + tnMun('glock_17', 3))
  var mo = tnModele(p)
  if (mo) { mo.forEach(part => { part.currentHealth = part.getMaxHealth() }); mo.scheduleResync() }
  p.setHealth(p.maxHealth); p.foodData.setFoodLevel(20); p.clearFire()
  ctx.server.runCommandSilent('effect clear ' + n)
  ctx.server.runCommandSilent('effect give ' + n + ' minecraft:saturation infinite 0 true')
  d.ech[n].prot = ctx.secondes + 2
  if (typeof tnsApparition === 'function') tnsApparition(ctx, n)
}
function tnEchFinir(ctx) {
  var d = ctx.d
  if (!d.ech) return
  Object.keys(d.ech).forEach(n => { var p = ctx.trouver(n); if (p && d.j[n] && tnDansArene(p)) tnSpectateur(ctx, p) })
  d.ech = null
}

function tnEquiper(ctx, m, p) {
  var s = ctx.server, n = p.username, jeu = TN_JEUX[m.jeu]
  p.inventory.clearContent()
  var kit = jeu.kit(ctx, m, n)
  if (kit.armure !== false) ['head', 'chest', 'legs', 'feet'].forEach((k, i) => s.runCommandSilent('item replace entity ' + n + ' armor.' + k + ' with ' + TN.armure[i]))
  kit.objets.forEach(o => s.runCommandSilent('give ' + n + ' ' + o))
}

function tnCamp(m, nom) { return !m.eq ? '' : m.eq.a.indexOf(nom) >= 0 ? 'a' : m.eq.b.indexOf(nom) >= 0 ? 'b' : '' }
function tnVivants(ctx, m, camp) {
  return m.joue.filter(n => ctx.d.j[n] && ctx.d.j[n].etat == 'vivant' && (!camp || tnCamp(m, n) == camp))
}

function tnPoint(ctx, m, nom) {
  var jeu = TN_JEUX[m.jeu], camp = tnCamp(m, nom)
  var cand = jeu.points ? jeu.points(ctx, m, nom) : TN_POINTS
  if (camp && !jeu.points) cand = cand.filter(q => camp == 'a' ? q[1] - q[0] > 12 : q[0] - q[1] > 12)
  var ennemis = m.joue.filter(n => n != nom && ctx.d.j[n] && ctx.d.j[n].etat == 'vivant' && (!camp || tnCamp(m, n) != camp))
    .map(n => ctx.trouver(n)).filter(q => q)
  var notes = cand.map(q => [q, ennemis.reduce((mn, e) => Math.min(mn, tnDist(e, q[0] + 0.5, q[1] + 0.5)), 999)])
  notes.sort((x, y) => y[1] - x[1])
  var q = tnHasard(notes.slice(0, Math.min(5, notes.length)))[0]
  return q.length > 2 ? q : [q[0] + 0.5, q[1] + 0.5]
}

// équipes équilibrées sur les points du tournoi (serpent), tirage au hasard à égalité
function tnEquipes(d, noms) {
  var l = tnMelanger(noms.slice()).sort((x, y) => (d.j[y].pts || 0) - (d.j[x].pts || 0)), eq = { a: [], b: [] }
  l.forEach((n, i) => eq[(i % 4 == 0 || i % 4 == 3) ? 'a' : 'b'].push(n))
  return eq
}

// ---------------------------------------------------------------- manches
function tnProgramme(n) {
  return TN_PROGRAMME.filter(id => (TN_JEUX[id].min || 2) <= n)
}

function tnLancerJeu(ctx, s) {
  var d = ctx.d, id = d.prog[d.i], jeu = TN_JEUX[id]
  var noms = tnPresents(ctx)
  if (noms.length < (jeu.min || 2)) { d.i++; tnEntracte(ctx, s, 'Pas assez de joueurs pour ' + jeu.nom + '.'); return }
  var m = { jeu: id, t0: s, fin: s + jeu.duree, joue: [], prot: {}, r: {}, bonus: {}, frags: {}, serie: {}, dernier: {}, sc: { a: 0, b: 0 }, ind: {} }
  if (jeu.equipes) {
    // équipes tirées pour le film ; un joueur arrivé ou parti entre-temps est ajouté ou retiré
    m.eq = d.eqPrevu || tnEquipes(d, noms)
    ;['a', 'b'].forEach(k => { m.eq[k] = m.eq[k].filter(n => noms.indexOf(n) >= 0) })
    noms.forEach(n => { if (!tnCamp(m, n)) m.eq[m.eq.a.length <= m.eq.b.length ? 'a' : 'b'].push(n) })
  }
  d.eqPrevu = null
  if (d.pj) d.pj.ouvert = false
  m.pts0 = {}; tnJoueurs(d).forEach(n => { m.pts0[n] = d.j[n].pts | 0 })   // pour le « + ce jeu » du classement
  m.idx = d.i
  d.m = m; d.phase = 'jeu'
  if (jeu.debut) jeu.debut(ctx, m, s, noms)
  if (!jeu.sansApparition) noms.forEach(n => tnApparaitre(ctx, m, n, s))
  var eqTxt = m.eq ? ' Rouges : ' + m.eq.a.join(', ') + '. Bleus : ' + m.eq.b.join(', ') + '.' : ''
  ctx.radio(jeu.nom + ' : ' + jeu.regle + eqTxt, 'Angellow arbitre :')
  ctx.banniere('evenement', 'Le tournoi d\'Angellow', jeu.nom, jeu.regle, noms.map(n => ctx.trouver(n)).filter(p => p))
  tnCmd(ctx.server, 'playsound minecraft:block.bell.use master @a[distance=0..] 160 70 160 4 1 0.5')
  if (typeof tnsBouquet === 'function') { tnsBouquet(ctx, 3, [TNS_ROUGE, TNS_BLEU, 16777215]); tnsAcclamer(ctx, 'joie', 1) }
  if (id != 'finale') tnMusique(ctx, 'tournoi_duel')   // la finale commence par ses paris : sa musique part au premier duel
}

// fin d'un jeu : classement (ordre de noms) ou camp gagnant, points du tournoi, entracte
function tnFinJeu(ctx, s, raison) {
  var d = ctx.d, m = d.m, jeu = TN_JEUX[m.jeu]
  if (!m) return
  var res = jeu.resultat(ctx, m), lignes = []
  if (res.camp != null) {
    ;['a', 'b'].forEach(k => m.eq[k].forEach(n => { if (d.j[n]) d.j[n].pts += res.camp == k ? TN.gagne : TN.perd }))
    lignes.push(res.camp ? (res.camp == 'a' ? 'Les rouges' : 'Les bleus') + ' gagnent ' + (m.sc.a | 0) + ' à ' + (m.sc.b | 0) + ' (' + m.eq[res.camp].join(', ') + ').' : 'Égalité.')
  } else {
    res.ordre.forEach((n, i) => { if (d.j[n]) d.j[n].pts += i < TN.points.length ? TN.points[i] : TN.pointsAutres })
    lignes.push('Podium du jeu : ' + res.ordre.slice(0, 3).map((n, i) => (i + 1) + '. ' + n).join(', ') + '.')
  }
  Object.keys(m.bonus).forEach(n => { if (d.j[n]) d.j[n].pts += m.bonus[n] })
  if (typeof tnsDoubler === 'function') tnsDoubler(ctx, m, m.idx)
  if (typeof tnsPayerParisJeu === 'function') tnsPayerParisJeu(ctx, m, res)
  tnJoueurs(d).forEach(n => ctx.fixerScore(n, d.j[n].pts))
  if (jeu.finir) jeu.finir(ctx, m)
  tnNettoyer(ctx.server, ctx.marque)
  d.m = null; d.i++
  tnMusique(ctx, m.jeu == 'finale' ? 'tournoi_champion' : 'tournoi')
  tnEntracte(ctx, s, (raison ? raison + ' ' : '') + lignes.join(' '))
  try {
    var vus = tnPresents(ctx)
    var lf = 0
    if (m.jeu == 'finale' && typeof tnsPodium === 'function') lf = tnsPodium(ctx, vus, (d.podium || []).filter(n => vus.indexOf(n) >= 0))
    else if (typeof tnsFinJeu === 'function') lf = tnsFinJeu(ctx, m, vus, tnMvp(m, vus))
    if (typeof tnsResultats === 'function') tnsResultats(ctx, ((lf || 0) + 0.8) * 20, m.jeu == 'finale' ? 'Le tournoi d\'Angellow' : 'Classement du tournoi',
      m.jeu == 'finale' ? 'Classement final' : 'Après ' + TN_JEUX[m.jeu].nom + ' · jeu ' + d.i + ' sur ' + d.prog.length, m.pts0,
      m.jeu == 'finale' ? 'Les 3 premiers reçoivent bons CAF, points d\'honneur et leur titre à la sortie.' : '')
    if (m.jeu != 'finale' && typeof tnsJokerCarte === 'function') tnsJokerCarte(ctx, ((lf || 0) + 0.8 + 19) * 20)
    // après la finale, la soirée attend la fin du podium et du classement final avant de rendre chacun chez soi
    if (m.jeu == 'finale') d.reprise = s + Math.ceil(lf || 0) + 16   // pas les 45 s d'entracte : chacun rentre 16 s après le podium (le classement final reste 15 s)
    if (typeof tnsBouquet === 'function') { tnsBouquet(ctx, 4, [res.camp == 'a' ? TNS_ROUGE : res.camp == 'b' ? TNS_BLEU : TNS_OR, 16777215]); tnsAcclamer(ctx, 'joie', 1) }
  } catch (x) { console.error('[Atheria tournoi] film de fin : ' + x) }
}

// joueur du match : frags + points d'action
function tnMvp(m, vus) {
  var l = m.joue.filter(n => vus.indexOf(n) >= 0).map(n => [n, (m.frags[n] || 0) * 2 + (m.bonus[n] || 0)]).sort((x, y) => y[1] - x[1])
  if (!l.length || l[0][1] <= 0) return null
  var n = l[0][0], fr = m.frags[n] || 0
  return { nom: n, texte: fr + (fr > 1 ? ' frags' : ' frag') + ' · ' + (m.bonus[n] || 0) + ' points d\'action' }
}

function tnClassement(d) { return tnJoueurs(d).sort((x, y) => d.j[y].pts - d.j[x].pts) }

function tnEntracte(ctx, s, texte) {
  var d = ctx.d
  d.phase = 'entracte'; d.reprise = s + TN.entracteSec
  tnPresents(ctx).forEach(n => tnSpectateur(ctx, ctx.trouver(n)))
  var top = tnClassement(d).slice(0, 5).map((n, i) => (i + 1) + '. ' + n + ' ' + d.j[n].pts).join(', ')
  var suite = d.i < d.prog.length ? TN_JEUX[d.prog[d.i]] : null
  ctx.radio((texte ? texte + ' ' : '') + 'Classement : ' + top + '.' + (suite ? ' Prochain jeu dans ' + TN.entracteSec + ' s : ' + suite.nom + '. ' + suite.regle : ''), 'Zaida :')
}

// objets lâchés et repères posés par un jeu : retirés
function tnNettoyer(server, marque) {
  var l = tnNiveau(server)
  if (!l) return
  l.getEntities().forEach(e => { if (String(e.type) == 'minecraft:item' || e.tags.contains(marque + '_jeu')) e.discard() })
}

// un joueur en jeu tombe : KO, puis réapparition ou élimination selon le jeu
function tnTombe(server, victime, auteur) {
  var e = tnEtat(server)
  if (!e) return false
  var ctx = atheriaLiveCtx(server, e), r = tnTombeCtx(ctx, victime, auteur)
  if (r) atheriaLiveEcrire(server, e)
  return r
}

function tnTombeCtx(ctx, v, a) {
  var d = ctx.d, m = d.m, s = ctx.secondes
  v = String(v); a = a ? String(a) : null
  if (d.phase == 'inscription' && d.ech && d.ech[v]) {
    var pe = a && a != v && d.ech[a] ? ctx.trouver(a) : null
    if (pe) { d.ech[a].f++; ctx.action(pe, tnIcone(), 'Échauffement : ' + d.ech[a].f + ' frag' + (d.ech[a].f > 1 ? 's' : '') + ', sans points.', 'or') }
    tnEchApparaitre(ctx, v)
    return true
  }
  if (!m || d.phase != 'jeu' || !d.j[v] || d.j[v].etat != 'vivant') return false
  if (a == v || (a && (!d.j[a] || (m.eq && tnCamp(m, a) == tnCamp(m, v)) || (m.duo && m.duo[a] == v)))) a = null
  var pv = ctx.trouver(v), pa = a ? ctx.trouver(a) : null
  var couteau = pa ? tnAuCouteau(pa) : false
  if (a) tnMedailles(ctx, m, a, v, s)
  if (pa && pv) m.fk = [pa.x, pa.y, pa.z, pv.x, pv.y, pv.z, a, v]   // pour le film du coup final
  if (typeof tnsFrag === 'function') tnsFrag(ctx, m, a, v, pa)
  m.serie[v] = 0
  m.dernier[v] = a
  var jeu = TN_JEUX[m.jeu], delai = jeu.ko(ctx, m, v, a, s, couteau)
  if (!d.m || d.phase != 'jeu') return true   // le jeu s'est fini sur ce KO
  if (pv) {
    tnCmd(ctx.server, 'playsound minecraft:entity.player.hurt_sweet_berry_bush player @a ' + pv.x + ' ' + pv.y + ' ' + pv.z + ' 1 0.6')
    tnSpectateur(ctx, pv, true)
    d.j[v].etat = 'mort'
    if (pa) { try { pv.setCamera(pa) } catch (x) {} }
    ctx.action(pv, 'minecraft:skeleton_skull', (a ? a + ' t\'a eu. ' : 'KO. ') + (delai == null ? 'Tu regardes la suite.' : 'Retour dans ' + delai + ' s.'), 'rouge')
    if (jeu.classes && delai >= 3 && typeof tnsChoixClasse === 'function') tnsChoixClasse(ctx, pv, delai)
  }
  m.r[v] = delai == null ? -1 : s + delai
  return true
}

// médailles : premier sang, doublé, triplé, série de 5, vengeance (bonus de points, son, icône)
function tnMedailles(ctx, m, a, v, s) {
  var pa = ctx.trouver(a), l = []
  m.frags[a] = (m.frags[a] || 0) + 1
  m.serie[a] = (m.serie[a] || 0) + 1
  tnBonus(m, a, 1)
  if (!m.premierSang) { m.premierSang = a; l.push(['Premier sang', 2]) }
  var t = m.tFrag && m.tFrag[a]
  if (!m.tFrag) m.tFrag = {}
  if (!m.multi) m.multi = {}
  m.multi[a] = t != null && s - t <= 4 ? (m.multi[a] || 1) + 1 : 1
  m.tFrag[a] = s
  if (m.multi[a] == 2) l.push(['Doublé', 2])
  if (m.multi[a] == 3) l.push(['Triplé', 3])
  if (m.serie[a] == 5) l.push(['Série de 5', 5])
  if (m.dernier[a] == v) { l.push(['Vengeance', 1]); m.dernier[a] = null }
  if (typeof tnsNemesis === 'function') tnsNemesis(ctx, a, v, l)
  m.dernierFrag = a
  l.forEach(x => tnBonus(m, a, x[1]))
  if (typeof tnsAcclamer === 'function') tnsAcclamer(ctx, 'joie', l.length ? 0.9 : 0.35)
  if (l.some(x => x[1] >= 3) && typeof tnsGeste === 'function') tnsGeste(ctx, 'rire', 2)
  if (pa && l.length) {
    if (typeof tnsMedailles === 'function') tnsMedailles(pa, l)
    else ctx.action(pa, 'minecraft:nether_star', l.map(x => x[0] + ' +' + x[1]).join(' · '), 'or')
    ctx.server.runCommandSilent('execute as ' + a + ' at @s run playsound minecraft:entity.player.levelup master @s ~ ~ ~ 0.6 1.6')
  }
}

// ---------------------------------------------------------------- les jeux
var TN_JEUX = {
  // 1. inspiré du Gun Game (CoD) et de la Course aux armements (CS2)
  course: {
    nom: 'La course aux armes', duree: 480, respawn: true,
    regle: '12 armes à la suite, chaque frag fait passer à la suivante. Le premier qui fait un frag au couteau en or gagne. Un frag au couteau fait reculer la victime d\'une arme.',
    debut: (ctx, m) => { m.niv = {} },
    kit: (ctx, m, n) => {
      if (m.niv[n] == null) { var l = Object.keys(m.niv).map(k => m.niv[k]); m.niv[n] = l.length ? Math.min.apply(null, l) : 0 }
      var id = TN_ECHELLE[m.niv[n]]
      return { objets: id == 'or' ? [TN_OR] : [tnFusil(id), tnMun(id, 3), TN.couteau + ' 1'] }
    },
    ko: (ctx, m, v, a, s, couteau) => {
      if (couteau && m.niv[v] > 0) m.niv[v]--
      if (a) {
        if (m.niv[a] == TN_ECHELLE.length - 1) { m.gagnant = a; tnFinJeu(ctx, s, a + ' gagne au couteau en or.'); return null }
        m.niv[a]++
        var pa = ctx.trouver(a)
        if (pa) {
          tnEquiper(ctx, m, pa)
          var id = TN_ECHELLE[m.niv[a]]
          ctx.action(pa, id == 'or' ? 'minecraft:golden_sword' : tnIcone(id), 'Arme ' + (m.niv[a] + 1) + ' sur 12 : ' + (id == 'or' ? 'le couteau en or' : TN.noms[id]) + '.', 'ambre')
        }
      }
      return 2
    },
    seconde: (ctx, m, s) => {
      if (s % 3) return
      var t = m.joue.slice().sort((x, y) => m.niv[y] - m.niv[x])[0]
      m.joue.forEach(n => { var p = ctx.trouver(n); if (p && ctx.d.j[n].etat == 'vivant') ctx.action(p, TN_ECHELLE[m.niv[n]] == 'or' ? 'minecraft:golden_sword' : tnIcone(TN_ECHELLE[m.niv[n]]), 'Arme ' + (m.niv[n] + 1) + '/12 · en tête : ' + t + ' (' + (m.niv[t] + 1) + '/12)', 'ambre', (m.fin - s) / 480) })
    },
    resultat: (ctx, m) => ({ ordre: m.joue.slice().sort((x, y) => (y == m.gagnant) - (x == m.gagnant) || m.niv[y] - m.niv[x] || (m.frags[y] || 0) - (m.frags[x] || 0)) })
  },

  // 2. inspiré du Hardpoint (CoD) et du roi de la colline (Battlefield)
  point: {
    nom: 'Le point chaud', duree: 420, respawn: true, equipes: true, min: 4,
    regle: 'Une zone active, qui change de place toutes les 60 s. Seul un camp dedans marque 1 point par seconde. Premier à 250. À chaque retour, choisis ton arme sur l\'écran.',
    debut: (ctx, m) => { m.z = 0; m.zt = 0 },
    classes: true,
    kit: (ctx, m, n) => tnKitClasse(ctx, n),
    effets: (ctx, m, n) => tnEffetsClasse(ctx, n),
    ko: () => 4,
    seconde: (ctx, m, s) => {
      var ecoule = s - m.t0, k = Math.floor(ecoule / 60) % TN.zones.length, z = TN.zones[k], zs = TN.zones[(k + 1) % TN.zones.length]
      if (k != m.z) { m.z = k; ctx.radio('La zone passe à ' + z[4] + '.', 'Angellow arbitre :') }
      if (ecoule % 60 == 50) ctx.radio('Dans 10 s, la zone passe à ' + zs[4] + '.', 'Angellow arbitre :')
      tnCmd(ctx.server, 'particle minecraft:end_rod ' + z[0] + ' ' + (z[1] + 6) + ' ' + z[2] + ' 0.2 6 0.2 0.01 30 force')
      if (ecoule % 60 >= 50) tnCmd(ctx.server, 'particle minecraft:end_rod ' + zs[0] + ' ' + (zs[1] + 6) + ' ' + zs[2] + ' 0.2 6 0.2 0.01 10 force')
      var dedans = { a: [], b: [] }
      tnVivants(ctx, m).forEach(n => { var p = ctx.trouver(n); if (p && tnDist(p, z[0], z[2]) <= z[3] && Math.abs(p.y - z[1]) < 4) dedans[tnCamp(m, n)].push(n) })
      var seul = dedans.a.length && !dedans.b.length ? 'a' : dedans.b.length && !dedans.a.length ? 'b' : ''
      // le cercle prend la couleur du camp qui tient la zone (blanc si libre, orange si disputée)
      tnCercle(ctx.server, z[0], z[1] + 0.2, z[2], z[3], 'minecraft:dust{color:' + (seul == 'a' ? '[0.9,0.15,0.15]' : seul == 'b' ? '[0.2,0.45,1.0]' : dedans.a.length ? '[1.0,0.6,0.1]' : '[1.0,1.0,1.0]') + ',scale:1.6}')
      if (seul) { m.sc[seul] += tnGain(m, s); if (s % 10 == 0) dedans[seul].forEach(n => tnBonus(m, n, 1)) }
      tnTableau(ctx, m, s, 'Zone : ' + z[4] + (dedans.a.length && dedans.b.length ? ' (disputée)' : ''))
      if (m.sc.a >= 250 || m.sc.b >= 250) tnFinJeu(ctx, s, '')
    },
    resultat: (ctx, m) => ({ camp: m.sc.a == m.sc.b ? '' : m.sc.a > m.sc.b ? 'a' : 'b' })
  },

  // 3. inspiré du mode Infecté (CoD) et des Zombies
  cholera: {
    nom: 'Le Choléra', duree: 360, respawn: true, min: 3,
    regle: '1 patient zéro à la machette contre tous. Chaque survivant tombé rejoint les infectés. 2 manches de 3 min, avec un autre patient zéro.',
    sansApparition: true,
    debut: (ctx, m, s, noms) => { m.tour = 0; m.pt = {}; m.deja = []; tnCholeraManche(ctx, m, s) },
    kit: (ctx, m, n) => m.inf.indexOf(n) >= 0 ? { armure: false, objets: ['trydeas_meleez:machete 1'] } :
      { objets: [tnFusil('m870'), tnMun('m870', m.dernier1 == n ? 6 : 2), tnFusil('glock_17'), tnMun('glock_17', 1)] },
    effets: (ctx, m, n) => m.inf.indexOf(n) >= 0 ? ['minecraft:speed infinite 1', 'minecraft:jump_boost infinite 1', 'minecraft:resistance infinite 1'] : [],
    ko: (ctx, m, v, a, s) => {
      if (m.inf.indexOf(v) < 0) {
        m.inf.push(v)
        if (a && m.inf.indexOf(a) >= 0) m.pt[a] = (m.pt[a] || 0) + 15
        ctx.radio(v + ' est infecté.', 'Angellow arbitre :')
        var surv = m.joue.filter(n => m.inf.indexOf(n) < 0)
        if (!surv.length) { tnCholeraFinManche(ctx, m, s); return null }
        if (surv.length == 1 && !m.dernier1) {
          m.dernier1 = surv[0]
          ctx.radio(surv[0] + ' est le dernier survivant. Les infectés brillent.', 'Angellow arbitre :')
          m.inf.forEach(n => ctx.server.runCommandSilent('effect give ' + n + ' minecraft:glowing infinite 0 true'))
          var p1 = ctx.trouver(surv[0]); if (p1) ctx.server.runCommandSilent('give ' + p1.username + ' ' + tnMun('m870', 6))
        }
      }
      return 3
    },
    seconde: (ctx, m, s) => {
      m.joue.forEach(n => { if (m.inf.indexOf(n) < 0 && ctx.d.j[n].etat == 'vivant') m.pt[n] = (m.pt[n] || 0) + 1 })
      if (s >= m.tfin) { tnCholeraFinManche(ctx, m, s); return }
      if (s % 3 == 0) m.joue.forEach(n => { var p = ctx.trouver(n); if (p) ctx.action(p, m.inf.indexOf(n) >= 0 ? 'minecraft:rotten_flesh' : tnIcone(), (m.inf.indexOf(n) >= 0 ? 'Infecté' : 'Survivant') + ' · manche ' + m.tour + '/2 · ' + (m.tfin - s) + ' s · survivants : ' + m.joue.filter(x => m.inf.indexOf(x) < 0).length, m.inf.indexOf(n) >= 0 ? 'rouge' : 'vert', (m.tfin - s) / 180) })
    },
    resultat: (ctx, m) => ({ ordre: m.joue.slice().sort((x, y) => (m.pt[y] || 0) - (m.pt[x] || 0)) })
  },

  // 4. inspiré de Recherche et destruction (CoD), de la Démolition (CS2) et du Spike (Valorant)
  sabotage: {
    nom: 'Le sabotage', duree: 1080, equipes: true, min: 4, sansApparition: true,
    regle: 'L\'attaque pose la charge sur l\'entrepôt nord (A) ou l\'entrepôt sud (B), la défense l\'en empêche. Une vie par manche. 15 s d\'achat au départ : clic droit sur l\'arme voulue, devant ton camp. Premier à 4 manches, changement de côté après 3.',
    debut: (ctx, m, s) => { try { tnMagasinPoser(ctx, m) } catch (x) { console.error('[Atheria tournoi] magasin : ' + x) } m.att = 'a'; m.manche = 0; m.argent = {}; m.achats = {}; m.joue.length = 0; tnSabManche(ctx, m, s) },
    points: (ctx, m, n) => tnCamp(m, n) == m.att ? TN.attaque : TN.defense,
    kit: (ctx, m, n) => {
      var l = [tnFusil('glock_17'), tnMun('glock_17', 2), TN.couteau + ' 1'], a = m.achats[n] || {}, armure = !!a.gilet
      if (a.arme) { var w = { deagle: 'deagle', mp5: 'hk_mp5a5', m870: 'm870', ak47: 'ak47', m4a1: 'm4a1', awp: 'ai_awp' }[a.arme]; l.push(tnFusil(w), tnMun(w, 3)) }
      ;(a.grenades || []).forEach(g => l.push(tnLancer({ flash: 'flash_grenade', fumee: 'smoke_grenade', molotov: 'molotov', grenade: 'm67' }[g])))
      if (m.porteur == n) l.push('minecraft:tnt[minecraft:custom_name=\'{"text":"La charge","color":"red","italic":false}\'] 1')
      return { armure: armure, objets: l }
    },
    ko: (ctx, m, v, a, s) => {
      if (a) m.argent[a] = (m.argent[a] || 0) + 300
      m.achats[v] = {}   // l'équipement est perdu en tombant
      if (m.porteur == v) { var p = ctx.trouver(v); if (p) { m.charge = [p.x, p.y, p.z]; tnPoser(ctx, m, 'charge', p.x, p.y, p.z, 'minecraft:tnt') }; m.porteur = null; ctx.radio('La charge est tombée.', 'Angellow arbitre :') }
      return null
    },
    seconde: (ctx, m, s) => tnSabSeconde(ctx, m, s),
    resultat: (ctx, m) => ({ camp: m.sc.a == m.sc.b ? '' : m.sc.a > m.sc.b ? 'a' : 'b' })
  },

  // 5. inspiré de Kill Confirmed (CoD)
  papiers: {
    nom: 'Les papiers', duree: 360, respawn: true, equipes: true, min: 4,
    regle: 'Un frag ne compte que si tu ramasses les papiers CAF de la victime. Ceux d\'un coéquipier annulent le frag. Les papiers disparaissent au bout de 30 s. Premier à 40.',
    debut: (ctx, m) => { m.pap = [] },
    classes: true,
    kit: (ctx, m, n) => tnKitClasse(ctx, n),
    effets: (ctx, m, n) => tnEffetsClasse(ctx, n),
    ko: (ctx, m, v, a, s) => {
      var p = ctx.trouver(v)
      if (p) { var id = 'p' + s + '_' + m.pap.length; m.pap.push({ id: id, x: p.x, y: p.y, z: p.z, camp: tnCamp(m, v), fin: s + 30 }); tnPoser(ctx, m, id, p.x, p.y, p.z, 'minecraft:paper') }
      return 4
    },
    seconde: (ctx, m, s) => {
      m.pap = m.pap.filter(pp => {
        if (s >= pp.fin) { tnRetirer(ctx, pp.id); return false }
        var qui = tnVivants(ctx, m).filter(n => { var q = ctx.trouver(n); return q && tnDist(q, pp.x, pp.z) < 1.6 && Math.abs(q.y - pp.y) < 2 })[0]
        if (!qui) return true
        tnRetirer(ctx, pp.id)
        var c = tnCamp(m, qui), q = ctx.trouver(qui)
        if (c != pp.camp) { m.sc[c] += tnGain(m, s); tnBonus(m, qui, 1); ctx.action(q, 'minecraft:paper', 'Frag confirmé.', 'vert') }
        else ctx.action(q, 'minecraft:paper', 'Frag annulé.', 'ambre')
        return false
      })
      tnTableau(ctx, m, s, 'Papiers')
      if (m.sc.a >= 40 || m.sc.b >= 40) tnFinJeu(ctx, s, '')
    },
    resultat: (ctx, m) => ({ camp: m.sc.a == m.sc.b ? '' : m.sc.a > m.sc.b ? 'a' : 'b' })
  },

  // 6. inspiré de l'Oddball (Halo) et de la cible de grande valeur (CoD)
  puff: {
    nom: 'Le Puff d\'Eniy', duree: 300, respawn: true,
    regle: 'Le Puff doré est sur la place. Qui le porte brille, n\'a qu\'un couteau et marque 1 point par seconde. Premier à 90.',
    debut: (ctx, m) => { m.pt = {}; m.porteur = null; m.puff = [159.5, 65, 160.5]; tnPoser(ctx, m, 'puff', 159.5, 65, 160.5, 'minecraft:golden_apple') },
    kit: (ctx, m, n) => m.porteur == n ? { objets: [TN.couteau + ' 1'] } : { objets: [tnFusil('hk_mp5a5'), tnMun('hk_mp5a5', 3), tnFusil('glock_17'), tnMun('glock_17', 2), TN.couteau + ' 1'] },
    ko: (ctx, m, v, a, s) => {
      if (m.porteur == v) {
        var p = ctx.trouver(v)
        m.porteur = null
        if (p) { m.puff = [p.x, p.y, p.z]; tnPoser(ctx, m, 'puff', p.x, p.y, p.z, 'minecraft:golden_apple') }
        if (a) tnBonus(m, a, 2)
        ctx.radio((a ? a + ' fait tomber le Puff de ' + v : v + ' perd le Puff') + '. Eniy : « Pas abîmé, j\'espère. »', 'Eniy :')
      }
      return 3
    },
    seconde: (ctx, m, s) => {
      if (m.porteur && (!ctx.trouver(m.porteur) || ctx.d.j[m.porteur].etat != 'vivant')) m.porteur = null
      if (!m.porteur && m.puff) {
        var qui = tnVivants(ctx, m).filter(n => { var q = ctx.trouver(n); return q && tnDist(q, m.puff[0], m.puff[2]) < 1.6 && Math.abs(q.y - m.puff[1]) < 2 })[0]
        if (qui) {
          m.porteur = qui; m.puff = null; tnRetirer(ctx, 'puff')
          var q = ctx.trouver(qui)
          tnEquiper(ctx, m, q)
          ctx.server.runCommandSilent('effect give ' + qui + ' minecraft:glowing infinite 0 true')
          ctx.radio(qui + ' a le Puff.', 'Eniy :')
        }
      }
      if (m.porteur) m.pt[m.porteur] = (m.pt[m.porteur] || 0) + tnGain(m, s)
      var tete = m.joue.slice().sort((x, y) => (m.pt[y] || 0) - (m.pt[x] || 0))[0]
      if (s % 2 == 0) m.joue.forEach(n => { var p = ctx.trouver(n); if (p) ctx.action(p, 'minecraft:golden_apple', (m.porteur ? 'Porteur : ' + m.porteur : 'Le Puff est par terre') + ' · toi ' + (m.pt[n] || 0) + ' · en tête ' + tete + ' ' + (m.pt[tete] || 0) + '/90', 'or', (m.fin - s) / 300) })
      if (m.porteur && m.pt[m.porteur] >= 90) tnFinJeu(ctx, s, m.porteur + ' garde le Puff 90 s.')
    },
    finir: (ctx, m) => m.joue.forEach(n => ctx.server.runCommandSilent('effect clear ' + n + ' minecraft:glowing')),
    resultat: (ctx, m) => ({ ordre: m.joue.slice().sort((x, y) => (m.pt[y] || 0) - (m.pt[x] || 0) || (m.frags[y] || 0) - (m.frags[x] || 0)) })
  },

  // 7. inspiré du battle royale de Warzone (cercle, goulag) et d'Apex
  zone: {
    nom: 'La zone', duree: 540,
    regle: 'Couteau et pistolet au départ, armes dans les caisses. Le nuage de spores se resserre en 4 temps. Ta première chute t\'envoie au goulag : gagne le duel au pistolet pour revenir. Dernier debout gagne. Dès 10 joueurs, en duos.',
    debut: (ctx, m, s, noms) => {
      m.out = []; m.goulag = []; m.revenu = {}; m.duel = null
      // dès 10 joueurs : duos, le plus fort du tournoi avec le plus faible (un joueur seul si le compte est impair)
      if (noms.length >= 10) {
        var l = tnClassement(ctx.d).filter(n => noms.indexOf(n) >= 0)
        m.duo = {}
        for (var k = 0; k < Math.floor(l.length / 2); k++) { m.duo[l[k]] = l[l.length - 1 - k]; m.duo[l[l.length - 1 - k]] = l[k] }
        ctx.radio('La zone se joue en duos : ' + l.slice(0, Math.floor(l.length / 2)).map(n => n + ' et ' + m.duo[n]).join(', ') + '.', 'Angellow arbitre :')
      }
      var c = tnHasard(TN_POINTS.filter(q => tnDist({ x: q[0], z: q[1] }, 160, 160) < 35))
      m.c = [c[0] + 0.5, c[1] + 0.5]; m.r0 = 120; m.rayon = 120
      // 4 temps : [début du resserrement, fin, rayon visé]
      m.etapes = [[60, 120, 75], [180, 240, 45], [300, 350, 20], [420, 460, 4]]
      tnMelanger(TN_POINTS.slice()).slice(0, 16).forEach((q, i) => tnPoser(ctx, m, 'caisse' + i, q[0] + 0.5, 65, q[1] + 0.5, 'minecraft:chest'))
      m.cs = []
      tnGoulagPoser(ctx.server)
    },
    points: (ctx, m, n) => {
      var l = TN_POINTS.filter(q => tnDist({ x: q[0], z: q[1] }, m.c[0], m.c[1]) < m.rayon - 6)
      // en duo : à côté de son équipier s'il est debout dans la ville
      var eq = m.duo && m.duo[n], pe = eq && m.joue.indexOf(eq) >= 0 && ctx.d.j[eq].etat == 'vivant' && !(m.duel && m.duel.indexOf(eq) >= 0) ? ctx.trouver(eq) : null
      // pas sur sa place même : au PC, deux équipiers apparus au même point se voyaient la tête l'un dans l'autre
      if (pe) { var l2 = l.filter(q => tnDist(pe, q[0], q[1]) > 3); l = (l2.length ? l2 : l).slice().sort((x, y) => tnDist(pe, x[0], x[1]) - tnDist(pe, y[0], y[1])).slice(0, 2) }
      return l.length ? l : TN_POINTS
    },
    kit: (ctx, m, n) => m.duel && m.duel.indexOf(n) >= 0 ? { objets: [tnFusil('glock_17'), tnMun('glock_17', 2)] } : { objets: [tnFusil('glock_17'), tnMun('glock_17', 2), TN.couteau + ' 1'] },
    ko: (ctx, m, v, a, s) => {
      if (m.duel && m.duel.indexOf(v) >= 0) {
        var g = m.duel.filter(n => n != v)[0]
        m.duel = null; m.out.push(v)
        ctx.radio(g + ' gagne le duel du goulag et revient dans la zone. ' + v + ' est éliminé.', 'Angellow arbitre :')
        m.revenu[g] = true
        var pt = tnPoint(ctx, m, g)
        ctx.server.scheduleInTicks(20, () => { var e2 = tnEtat(ctx.server); if (!e2) return; var c2 = atheriaLiveCtx(ctx.server, e2); if (c2.d.m && c2.d.m.jeu == 'zone') { tnApparaitre(c2, c2.d.m, g, c2.secondes, pt); atheriaLiveEcrire(ctx.server, e2) } })
        return null
      }
      if (!m.revenu[v] && s < m.t0 + 360) { m.goulag.push(v); ctx.action(ctx.trouver(v), 'minecraft:iron_bars', 'Direction le goulag : attends ton adversaire.', 'ambre') }
      else m.out.push(v)
      tnZoneFin(ctx, m, s)
      return null
    },
    seconde: (ctx, m, s) => {
      var t = s - m.t0, r = m.rayon
      m.etapes.forEach((e, i) => {
        var r0 = i ? m.etapes[i - 1][2] : m.r0
        if (t >= e[0] && t <= e[1]) r = r0 + (e[2] - r0) * (t - e[0]) / (e[1] - e[0])
        if (t == e[0] - 15) ctx.radio('Le nuage de spores se resserre dans 15 s.', 'Angellow arbitre :')
      })
      m.rayon = r
      tnCercle(ctx.server, m.c[0], 67, m.c[1], r, 'minecraft:crimson_spore', 48)
      tnVivants(ctx, m).forEach(n => {
        var p = ctx.trouver(n)
        if (!p) return
        if (m.duel && m.duel.indexOf(n) >= 0) return
        if (tnDist(p, m.c[0], m.c[1]) > r) { ctx.server.runCommandSilent('damage ' + n + ' ' + (1 + Math.floor(t / 120)) + ' minecraft:magic'); if (s % 3 == 0) ctx.action(p, 'minecraft:crimson_fungus', 'Tu es dans le nuage de spores : rentre dans la zone.', 'rouge') }
        for (var i = 0; i < 16; i++) {
          if (m.cs.indexOf(i) >= 0) continue
          var q = tnTrouverRepere(ctx, 'caisse' + i)
          if (q && tnDist(p, q.x, q.z) < 1.6) { m.cs.push(i); q.discard(); tnCaisse(ctx, p) }
        }
      })
      // deux équipiers ne se battent jamais au goulag : le premier affronte le premier qui n'est pas son équipier
      var g2 = -1
      for (var k = 1; k < m.goulag.length && g2 < 0; k++) if (!(m.duo && m.duo[m.goulag[0]] == m.goulag[k])) g2 = k
      if (!m.duel && g2 > 0) {
        m.duel = [m.goulag[0], m.goulag[g2]]
        m.goulag = m.goulag.filter((n, k) => k != 0 && k != g2)
        m.duelFin = s + 40
        m.duel.forEach((n, i) => tnApparaitre(ctx, m, n, s, [TN.goulag[i][0], TN.goulag[i][1], 64]))
        ctx.radio('Goulag : ' + m.duel.join(' contre ') + '. Le gagnant revient.', 'Angellow arbitre :')
      }
      if (m.duel && s >= m.duelFin) {
        var pl = m.duel.map(n => ctx.trouver(n)), perd = !pl[0] ? 0 : !pl[1] ? 1 : pl[0].health <= pl[1].health ? 0 : 1
        tnTombeCtx(ctx, m.duel[perd], null)
      }
      if (t >= 360 && m.goulag.length) { m.goulag.forEach(n => m.out.push(n)); m.goulag = [] }
      tnZoneFin(ctx, m, s)
      if (!ctx.d.m) return
      if (s % 2 == 0) tnVivants(ctx, m).forEach(n => { var p = ctx.trouver(n); if (p && !(m.duel && m.duel.indexOf(n) >= 0)) ctx.action(p, 'minecraft:compass', 'Encore en vie : ' + (tnVivants(ctx, m).length) + ' · zone ' + Math.round(r) + ' blocs · toi à ' + Math.round(tnDist(p, m.c[0], m.c[1])) + (m.duo && m.duo[n] ? ' · équipier ' + m.duo[n] : ''), 'ambre') })
    },
    resultat: (ctx, m) => {
      var ordre = tnVivants(ctx, m).concat(m.goulag).concat(m.out.slice().reverse()).filter((n, i, l) => l.indexOf(n) == i)
      if (!m.duo) return { ordre: ordre }
      // en duo : les deux équipiers côte à côte, et le second reçoit les points de la meilleure place
      var o2 = []
      ordre.forEach(n => { if (o2.indexOf(n) < 0) { o2.push(n); var e = m.duo[n]; if (e && ordre.indexOf(e) >= 0 && o2.indexOf(e) < 0) o2.push(e) } })
      var pts = i => i < TN.points.length ? TN.points[i] : TN.pointsAutres
      for (var i = 0; i + 1 < o2.length; i++) if (m.duo[o2[i]] == o2[i + 1]) { m.bonus[o2[i + 1]] = (m.bonus[o2[i + 1]] || 0) + pts(i) - pts(i + 1); i++ }
      return { ordre: o2 }
    }
  },

  // finale : duels des 4 meilleurs, façon Gunfight (CoD) : manches de 40 s, même kit pour les deux, changé toutes les 2 manches
  finale: {
    nom: 'Le duel d\'Angellow', duree: 1200, min: 2, sansApparition: true,
    regle: 'Les 4 meilleurs du tournoi. Demi-finales en 2 manches gagnantes, finale en 3. Manches de 40 s, même arme pour les deux. Au temps, le plus en forme gagne. Les autres parient sur l\'écran qui s\'ouvre.',
    debut: (ctx, m, s, noms) => {
      var top = tnClassement(ctx.d).filter(n => noms.indexOf(n) >= 0).slice(0, 4)
      m.matchs = top.length >= 4 ? [[top[0], top[3], 2], [top[1], top[2], 2]] : [[top[0], top[1], 3]]
      m.vainq = []; m.perdants = []; m.k = 0; m.x = null
      tnFinaleMatch(ctx, m, s)
    },
    kit: (ctx, m, n) => ({ objets: [tnFusil(m.x.arme), tnMun(m.x.arme, 2), TN.couteau + ' 1'] }),
    ko: (ctx, m, v, a, s) => { var x = m.x; if (x && x.phase == 'manche') tnFinaleManche(ctx, m, s, x.j.filter(n => n != v)[0]); return null },
    seconde: (ctx, m, s) => {
      var x = m.x
      if (!x) return
      if (x.phase == 'paris' && s >= x.debut) { tnMusique(ctx, 'tournoi_duel'); x.phase = 'manche'; x.mfin = s + 40; x.j.forEach((n, i) => tnApparaitre(ctx, m, n, s, TN.duel[i])); ctx.radio('SIX… SEVEN… COMBAT !', 'Angellow :') }
      else if (x.phase == 'pause' && s >= x.debut) { x.phase = 'manche'; x.mfin = s + 40; x.j.forEach((n, i) => tnApparaitre(ctx, m, n, s, TN.duel[(i + x.n) % 2])) }
      else if (x.phase == 'manche') {
        var pl = x.j.map(n => ctx.trouver(n))
        if (!pl[0] || !pl[1]) { tnFinaleManche(ctx, m, s, pl[0] ? x.j[0] : x.j[1]); return }
        if (s >= x.mfin) {
          if (typeof tnsDrapeau === 'function') { tnsDrapeau(ctx, m, s, pl); return }
          tnFinaleManche(ctx, m, s, pl[0].health == pl[1].health ? tnHasard(x.j) : pl[0].health > pl[1].health ? x.j[0] : x.j[1]); return
        }
        if (s % 2 == 0) x.j.forEach(n => ctx.action(ctx.trouver(n), tnIcone(), x.j[0] + ' ' + x.sc[0] + ' - ' + x.sc[1] + ' ' + x.j[1] + ' · ' + (x.mfin - s) + ' s', 'ambre', (x.mfin - s) / 40))
      }
    },
    resultat: (ctx, m) => {
      var champion = m.champion || m.vainq[0] || '', l = [champion].concat(m.finaliste ? [m.finaliste] : []).concat(m.perdants)
      tnJoueurs(ctx.d).forEach(n => { if (l.indexOf(n) < 0) l.push(n) })
      ctx.d.podium = l.filter(n => n).slice(0, 3)
      return { ordre: l.filter(n => n) }
    }
  }
}

// ---------------------------------------------------------------- détails des jeux
function tnKitClasse(ctx, n) {
  var c = TN.classes[ctx.d.j[n].classe || 'assaut'], id = c[1]
  return { objets: [tnFusil(id), tnMun(id, 3), tnFusil('glock_17'), tnMun('glock_17', 2), TN.couteau + ' 1'] }
}
function tnEffetsClasse(ctx, n) { return (ctx.d.j[n].classe == 'eclaireur') ? ['minecraft:speed infinite 0'] : [] }

function tnTableau(ctx, m, s, titre) {
  m.obj = titre   // affiché dans la barre de match (HUD 1.1.32)
  if (s % 2 || typeof tnsBarre === 'function') return
  m.joue.forEach(n => { var p = ctx.trouver(n); if (p) ctx.action(p, 'minecraft:red_banner', titre + ' · Rouges ' + (m.sc.a | 0) + ' - ' + (m.sc.b | 0) + ' Bleus · tu es ' + (tnCamp(m, n) == 'a' ? 'rouge' : 'bleu'), tnCamp(m, n) == 'a' ? 'rouge' : 'bleu', (m.fin - s) / TN_JEUX[m.jeu].duree) })
}

function tnCercle(server, x, y, z, r, particule, n) {
  n = n || 24
  for (var i = 0; i < n; i++) { var a = i * 2 * Math.PI / n; tnCmd(server, 'particle ' + particule + ' ' + (x + r * Math.cos(a)).toFixed(1) + ' ' + y + ' ' + (z + r * Math.sin(a)).toFixed(1) + ' 0 0.3 0 0 2 force') }
}

// repère posé au sol (objet qui tourne et brille), retiré à la fin du jeu
function tnPoser(ctx, m, id, x, y, z, objet) {
  tnRetirer(ctx, id)
  tnCmd(ctx.server, 'summon minecraft:item_display ' + x.toFixed(2) + ' ' + (y + 0.6).toFixed(2) + ' ' + z.toFixed(2) + ' {Tags:["atheria_live","' + ctx.marque + '","' + ctx.marque + '_jeu","tn_' + id + '"],Glowing:1b,billboard:"vertical",item:{id:"' + objet + '",count:1}}')
}
function tnTrouverRepere(ctx, id) { var l = tnNiveau(ctx.server), r = null; if (l) l.getEntities().forEach(e => { if (!r && e.tags.contains('tn_' + id)) r = e }); return r }
function tnRetirer(ctx, id) { var e = tnTrouverRepere(ctx, id); if (e) e.discard() }

function tnCaisse(ctx, p) {
  var id = tnHasard(['hk_mp5a5', 'vector45', 'm870', 'ak47', 'm4a1', 'scar_h', 'kar98', 'uzi', 'deagle'])
  ctx.server.runCommandSilent('give ' + p.username + ' ' + tnFusil(id))
  ctx.server.runCommandSilent('give ' + p.username + ' ' + tnMun(id, 2))
  if (Math.random() < 0.4) ctx.server.runCommandSilent('give ' + p.username + ' ' + tnLancer(tnHasard(['m67', 'flash_grenade', 'smoke_grenade'])))
  ctx.action(p, 'minecraft:chest', 'Caisse : ' + TN.noms[id] + '.', 'vert')
}

// goulag : une fosse fermée à l'ouest de la ville, posée une fois (elle disparaît à la remise à neuf de l'arène)
function tnGoulagPoser(server) {
  tnCmd(server, 'forceload add 16 144 40 176')
  tnCmd(server, 'fill 17 63 155 37 63 165 minecraft:polished_andesite')
  tnCmd(server, 'fill 17 64 155 37 70 165 minecraft:barrier hollow')
  tnCmd(server, 'fill 18 64 156 36 69 164 minecraft:air')
  tnCmd(server, 'fill 26 64 158 28 65 158 minecraft:stone_bricks')
  tnCmd(server, 'fill 26 64 162 28 65 162 minecraft:stone_bricks')
  tnCmd(server, 'fill 17 63 155 37 63 155 minecraft:red_concrete')
  tnCmd(server, 'fill 17 63 165 37 63 165 minecraft:red_concrete')
  tnCmd(server, 'forceload remove 16 144 40 176')
}

function tnZoneFin(ctx, m, s) {
  // un seul debout dans la ville et personne en duel : le goulag ferme, la partie est finie
  var vv = tnVivants(ctx, m), unDuo = vv.length == 2 && m.duo && m.duo[vv[0]] == vv[1]
  if ((vv.length > 1 && !unDuo) || m.duel) return
  m.goulag.forEach(n => m.out.push(n)); m.goulag = []
  var g = vv[0]
  tnFinJeu(ctx, s, unDuo ? vv.join(' et ') + ' sont les derniers debout.' : g ? g + ' est le dernier debout.' : '')
}

function tnCholeraManche(ctx, m, s) {
  m.tour++
  var noms = tnPresents(ctx), pas = noms.filter(n => m.deja.indexOf(n) < 0)
  var nb = noms.length >= 10 ? 2 : 1
  m.inf = tnMelanger(pas.length >= nb ? pas : noms.slice()).slice(0, nb)
  m.inf.forEach(n => m.deja.push(n))
  m.dernier1 = null
  m.tfin = s + 180
  noms.forEach(n => tnApparaitre(ctx, m, n, s))
  ctx.radio('Manche ' + m.tour + ' sur 2. Patient zéro : ' + m.inf.join(' et ') + '.', 'Angellow arbitre :')
}
function tnCholeraFinManche(ctx, m, s) {
  var surv = m.joue.filter(n => m.inf.indexOf(n) < 0)
  surv.forEach(n => { m.pt[n] = (m.pt[n] || 0) + 30; tnBonus(m, n, 3) })
  ctx.radio('Fin de la manche ' + m.tour + '. ' + (surv.length ? 'Survivants : ' + surv.join(', ') + '.' : 'Tout le monde est infecté.'), 'Angellow arbitre :')
  m.joue.forEach(n => ctx.server.runCommandSilent('effect clear ' + n))
  if (m.tour >= 2) { tnFinJeu(ctx, s, ''); return }
  tnCholeraManche(ctx, m, s)
}

// sabotage : manche = achat 15 s, jeu 1 min 45, charge posée 40 s
function tnSabManche(ctx, m, s) {
  m.manche++
  if (m.manche == 4) { m.att = m.att == 'a' ? 'b' : 'a'; ctx.radio('Changement de côté.', 'Angellow arbitre :'); Object.keys(m.argent).forEach(n => { m.argent[n] = 800; m.achats[n] = {} }) }
  var noms = tnPresents(ctx)
  noms.forEach(n => { if (!tnCamp(m, n)) m.eq[m.eq.a.length <= m.eq.b.length ? 'a' : 'b'].push(n); if (m.argent[n] == null) m.argent[n] = 800 })
  m.ph = 'achat'; m.pfin = s + 15; m.pose = null; m.charge = null; m.prog = {}
  tnRetirer(ctx, 'charge')
  var att = noms.filter(n => tnCamp(m, n) == m.att)
  m.porteur = att.length ? tnHasard(att) : null
  m.joue.length = 0
  noms.forEach(n => tnApparaitre(ctx, m, n, s))
  noms.forEach(n => { if (typeof tnsChoixAchat === 'function') tnsChoixAchat(ctx, m, n); else tnMenuAchat(ctx, n, m) })
  ctx.radio('Manche ' + m.manche + '. ' + (m.att == 'a' ? 'Les rouges' : 'Les bleus') + ' attaquent. ' + (m.porteur ? m.porteur + ' porte la charge.' : '') + ' 15 s d\'achat.', 'Angellow arbitre :')
}

function tnMenuAchat(ctx, n, m) {
  var p = ctx.trouver(n)
  if (!p || atheriaLiveFaux(p)) return
  var l = [{ text: 'Achats (' + (m.argent[n] | 0) + ' jetons) : ', color: 'gold' }]
  Object.keys(TN.magasin).forEach(k => { var o = TN.magasin[k]; l.push({ text: '[' + o[0] + ' ' + o[1] + '] ', color: (m.argent[n] | 0) >= o[1] ? 'green' : 'gray', clickEvent: { action: 'run_command', value: '/tournoi acheter ' + k } }) })
  ctx.server.runCommandSilent('tellraw ' + n + ' ' + JSON.stringify(l))
}

function tnSabSeconde(ctx, m, s) {
  var att = tnVivants(ctx, m, m.att), def = tnVivants(ctx, m, m.att == 'a' ? 'b' : 'a')
  if (m.ph == 'achat') {
    // pendant l'achat, chacun reste devant son camp (le magasin est là)
    m.joue.forEach(n => { var p = ctx.trouver(n), b = tnCamp(m, n) == m.att ? TN.attaque[0] : TN.defense[0]; if (p && ctx.d.j[n].etat == 'vivant' && tnDist(p, b[0], b[1]) > 12) tnTp(ctx.server, p, tnMilieu(b[0]), 65, tnMilieu(b[1]), TN.centre) })
    if (s >= m.pfin) { m.ph = 'jeu'; m.pfin = s + 105; ctx.radio('Allez.', 'Angellow arbitre :') }
  }
  else if (m.ph == 'jeu' || m.ph == 'posee') {
    // ramasser la charge tombée
    if (!m.porteur && m.charge && m.ph == 'jeu') att.forEach(n => { var p = ctx.trouver(n); if (!m.porteur && p && tnDist(p, m.charge[0], m.charge[2]) < 1.6) { m.porteur = n; m.charge = null; tnRetirer(ctx, 'charge'); ctx.server.runCommandSilent('give ' + n + ' minecraft:tnt[minecraft:custom_name=\'{"text":"La charge","color":"red","italic":false}\'] 1'); ctx.action(p, 'minecraft:tnt', 'Tu as la charge.', 'rouge') } })
    if (m.ph == 'jeu' && m.porteur) {
      var p = ctx.trouver(m.porteur), site = p ? Object.keys(TN.sites).filter(k => { var b = TN.sites[k]; return p.x >= b[0] && p.x <= b[2] + 1 && p.z >= b[1] && p.z <= b[3] + 1 })[0] : null
      if (p && site && p.isCrouching()) {
        m.prog[m.porteur] = (m.prog[m.porteur] || 0) + 1
        ctx.action(p, 'minecraft:tnt', 'Pose de la charge : ' + m.prog[m.porteur] + '/4', 'rouge', m.prog[m.porteur] / 4)
        if (m.prog[m.porteur] >= 4) {
          m.ph = 'posee'; m.pfin = s + 40; m.pose = [p.x, p.y, p.z, site]
          tnPoser(ctx, m, 'charge', p.x, p.y, p.z, 'minecraft:tnt')
          ctx.server.runCommandSilent('clear ' + m.porteur + ' minecraft:tnt')
          m.argent[m.porteur] = (m.argent[m.porteur] || 0) + 300; tnBonus(m, m.porteur, 2)
          m.porteur = null
          ctx.radio('Charge posée sur ' + TN.sites[site][4] + '. 40 s.', 'Angellow arbitre :')
        }
      } else if (p) m.prog[m.porteur] = 0
    }
    if (m.ph == 'posee') {
      var bip = m.pfin - s
      if (bip <= 10 || bip % 2 == 0) tnCmd(ctx.server, 'playsound minecraft:block.note_block.pling master @a ' + m.pose[0] + ' ' + m.pose[1] + ' ' + m.pose[2] + ' 2 ' + (bip <= 10 ? 2 : 1.4))
      def.forEach(n => {
        var q = ctx.trouver(n)
        if (q && tnDist(q, m.pose[0], m.pose[2]) < 2.5 && q.isCrouching()) {
          m.prog[n] = (m.prog[n] || 0) + 1
          ctx.action(q, 'minecraft:shears', 'Désamorçage : ' + m.prog[n] + '/7', 'bleu', m.prog[n] / 7)
          if (m.prog[n] >= 7) { tnBonus(m, n, 3); tnSabFinManche(ctx, m, s, m.att == 'a' ? 'b' : 'a', n + ' désamorce la charge.') }
        } else m.prog[n] = 0
      })
      if (m.ph == 'posee' && s >= m.pfin) {
        tnCmd(ctx.server, 'particle minecraft:explosion_emitter ' + m.pose[0] + ' ' + (m.pose[1] + 1) + ' ' + m.pose[2] + ' 1 1 1 0 3 force')
        tnCmd(ctx.server, 'playsound minecraft:entity.generic.explode master @a ' + m.pose[0] + ' ' + m.pose[1] + ' ' + m.pose[2] + ' 6 0.8')
        if (typeof tnsExplosion === 'function') tnsExplosion(ctx, m.pose[0], m.pose[1], m.pose[2])
        tnSabFinManche(ctx, m, s, m.att, 'La charge a sauté.')
        return
      }
    }
    if (m.ph == 'fin') return
    if (!def.length) { tnSabFinManche(ctx, m, s, m.att, 'La défense est à terre.'); return }
    if (!att.length && m.ph == 'jeu') { tnSabFinManche(ctx, m, s, m.att == 'a' ? 'b' : 'a', 'L\'attaque est à terre.'); return }
    if (m.ph == 'jeu' && s >= m.pfin) { tnSabFinManche(ctx, m, s, m.att == 'a' ? 'b' : 'a', 'Temps écoulé.'); return }
  } else if (m.ph == 'fin' && s >= m.pfin) {
    if (m.sc.a >= 4 || m.sc.b >= 4 || m.manche >= 7) { tnFinJeu(ctx, s, ''); return }
    tnSabManche(ctx, m, s)
    return
  }
  if (s % 2 == 0) m.joue.forEach(n => { var p = ctx.trouver(n); if (p) ctx.action(p, 'minecraft:tnt', 'Manche ' + m.manche + ' · Rouges ' + m.sc.a + ' - ' + m.sc.b + ' Bleus · ' + (tnCamp(m, n) == m.att ? 'attaque' : 'défense') + ' · ' + Math.max(0, m.pfin - s) + ' s · ' + (m.argent[n] | 0) + ' jetons', tnCamp(m, n) == 'a' ? 'rouge' : 'bleu') })
}

function tnSabFinManche(ctx, m, s, camp, raison) {
  if (m.ph == 'fin') return
  m.sc[camp]++
  m.ph = 'fin'; m.pfin = s + 5
  tnRetirer(ctx, 'charge')
  m.joue.forEach(n => { m.argent[n] = Math.min(9000, (m.argent[n] || 0) + (tnCamp(m, n) == camp ? 3000 : 1900)); if (ctx.d.j[n] && ctx.d.j[n].etat == 'vivant') { var p = ctx.trouver(n); if (p) { var a = m.achats[n] = m.achats[n] || {}; } } })
  // qui finit la manche debout garde ce qu'il a acheté ; les tombés ont tout perdu (ko)
  ctx.radio(raison + ' Manche pour ' + (camp == 'a' ? 'les rouges' : 'les bleus') + '. Rouges ' + m.sc.a + ' - ' + m.sc.b + ' Bleus.', 'Angellow arbitre :')
}

// finale
function tnFinaleMatch(ctx, m, s) {
  var mt = m.matchs[m.k]
  if (!mt) {
    // les vainqueurs des demi-finales jouent la finale
    if (m.vainq.length == 2 && !m.enFinale) { m.enFinale = true; m.matchs.push([m.vainq[0], m.vainq[1], 3]); m.vainq = []; return tnFinaleMatch(ctx, m, s) }
    m.champion = m.vainq[0]
    ctx.radio('Champion du tournoi : ' + m.champion + '. Angellow lui serre la main : « six-seven ».', 'Zaida :')
    tnCmd(ctx.server, 'summon minecraft:firework_rocket 160 72 160 {LifeTime:30,FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:2,explosions:[{shape:"large_ball",colors:[I;15435844,16777215]}]}}}}')
    tnFinJeu(ctx, s, '')
    return
  }
  var poolArmes = ['glock_17', 'deagle', 'm870', 'hk_mp5a5', 'ak47', 'kar98', 'vector45']
  m.x = { j: [mt[0], mt[1]], sc: [0, 0], but: mt[2], n: 0, phase: 'paris', debut: s + 20, arme: tnHasard(poolArmes) }
  ctx.d.paris = {}
  var titre = (m.enFinale ? 'Finale : ' : 'Demi-finale : ') + mt[0] + ' contre ' + mt[1]
  ctx.radio(titre + ', en ' + mt[2] + ' manches gagnantes. Les paris s\'ouvrent à l\'écran, jusqu\'à 20 bons. Début dans 20 s.', 'Zaida :')
  ctx.banniere('evenement', 'Le tournoi d\'Angellow', titre, 'Les paris sont ouverts : clique sur l\'écran qui s\'ouvre.', tnPresents(ctx).map(n => ctx.trouver(n)).filter(p => p))
  if (typeof tnsChoixPari === 'function') tnsChoixPari(ctx, m, s)
}

// moments de musique (le fil des sons dose les pistes côté client, kubejs/client_scripts/atheria_sons.js) :
// tournoi (attente, paris, entracte), tournoi_duel (combat), tournoi_mort_subite (dernière minute, balle de match des deux),
// tournoi_ko (coup court par-dessus la musique), tournoi_champion (podium) ; « fin » est envoyé par atheria_live.js
function tnMusique(ctx, h) { if (typeof atheriaLiveMusique === 'function') atheriaLiveMusique(ctx.server, ctx.etat, h) }

function tnFinaleManche(ctx, m, s, gagnant, raison) {
  var x = m.x
  if (!x || x.phase != 'manche') return
  var i = x.j.indexOf(gagnant)
  // le coup court ne passe pas par atheriaLiveMusique : un joueur qui se reconnecte doit retrouver la musique du duel
  if (i >= 0) { x.sc[i]++; if (typeof atheriaSonsMusiqueTous === 'function') atheriaSonsMusiqueTous(ctx.server, 'tournoi_ko') }
  x.n++
  x.j.forEach(n => { var p = ctx.trouver(n); if (p) tnSpectateur(ctx, p) })
  if (x.sc[0] >= x.but || x.sc[1] >= x.but) {
    var g = x.sc[0] > x.sc[1] ? 0 : 1, gn = x.j[g], pn = x.j[1 - g]
    m.vainq.push(gn)
    if (m.enFinale) m.finaliste = pn; else m.perdants.push(pn)
    tnBonus(m, gn, 5)
    ctx.radio(gn + ' bat ' + pn + ' ' + x.sc[g] + ' à ' + x.sc[1 - g] + '.', 'Zaida :')
    tnPayerParis(ctx, gn)
    m.x = null; m.k++
    tnFinaleMatch(ctx, m, s + 5)
    return
  }
  if (x.n % 2 == 0) x.arme = tnHasard(['glock_17', 'deagle', 'm870', 'hk_mp5a5', 'ak47', 'kar98', 'vector45'])
  x.phase = 'pause'; x.debut = s + 5
  if (x.sc[0] == x.but - 1 && x.sc[1] == x.but - 1) tnMusique(ctx, 'tournoi_mort_subite')
  ctx.radio(x.j[0] + ' ' + x.sc[0] + ' - ' + x.sc[1] + ' ' + x.j[1] + '. Manche suivante : ' + TN.noms[x.arme] + '.', 'Zaida :')
}

// paris : la cagnotte va à ceux qui ont misé sur le vainqueur, au prorata ; sinon chacun est remboursé
// gagnant : un nom, ou une liste (un duo) ; mises : les paris d'un jeu (d.pj.mises), sinon ceux de la finale (d.paris)
function tnPayerParis(ctx, gagnant, mises) {
  var d = ctx.d, tab = mises || d.paris || {}, noms = Object.keys(tab), g = [].concat(gagnant || []).filter(x => x)
  if (!noms.length) return
  var cagnotte = 0, surG = 0
  noms.forEach(n => { cagnotte += tab[n].bons; if (g.indexOf(tab[n].sur) >= 0) surG += tab[n].bons })
  var mem = atheriaLiveMemoire(ctx.server), rembourse = !g.length || surG == 0
  noms.forEach(n => {
    var pa = tab[n], rendu = rembourse ? pa.bons : (g.indexOf(pa.sur) >= 0 ? Math.floor(cagnotte * pa.bons / surG) : 0)
    var p = ctx.trouver(n)
    if (rendu <= 0) { if (p) ctx.action(p, 'atheria:bon_caf', 'Pari perdu (' + pa.bons + ' bons).', 'rouge'); return }
    // le sac est mis de côté pendant le tournoi : les bons gagnés attendent la sortie (récompense en attente)
    atheriaLiveDonner(ctx.server, mem, n, rendu, [], [], 'Le tournoi d\'Angellow : ton pari')
    if (p) ctx.action(p, 'atheria:bon_caf', rembourse ? 'Pari remboursé : ' + rendu + ' bons à la sortie.' : 'Pari gagné : ' + rendu + ' bons à la sortie.', 'vert')
  })
  atheriaLiveMemoireEcrire(ctx.server, mem)
  if (mises) Object.keys(mises).forEach(k => { delete mises[k] })
  else d.paris = {}
}

// ---------------------------------------------------------------- KO au lieu de la mort
function tnEnJeu(p) {
  if (!p || !p.isPlayer() || !tnDansArene(p)) return null
  var e = tnEtat(p.server)
  return e && e.data.j && e.data.j[p.username] ? e : null
}

NativeEvents.onEvent('ichttt.mods.firstaid.api.event.FirstAidLivingDamageEvent', event => {
  try {
    var p = event.getEntity()
    if (p.level.isClientSide() || !tnEnJeu(p)) return
    if (!event.getAfterDamage().isDead(p)) return
    event.setCanceled(true)
    var a = event.getSource().actual
    tnTombe(p.server, p.username, a && a.isPlayer() ? a.username : null)
  } catch (x) { console.error('[Atheria tournoi] First Aid : ' + x) }
})

NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingDeathEvent', event => {
  try {
    var p = event.getEntity()
    if (!p.isPlayer() || p.level.isClientSide() || !tnEnJeu(p)) return
    event.setCanceled(true)
    p.setHealth(1)
    var a = event.getSource().actual
    tnTombe(p.server, p.username, a && a.isPlayer() ? a.username : null)
  } catch (x) { console.error('[Atheria tournoi] mort : ' + x) }
})

// pas de tir allié, 3 s de protection à l'apparition, pas de dégâts hors jeu
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  try {
    var v = event.getEntity()
    if (!v.isPlayer() || v.level.isClientSide() || !tnDansArene(v)) return
    var e = tnEtat(v.server)
    if (!e) return
    var d = e.data, m = d.m, j = d.j[v.username]
    var a = event.getSource().actual
    if (d.phase == 'inscription' && d.ech) {
      var ev = d.ech['' + v.username]
      if (!(ev && a && a.isPlayer() && a != v && d.ech['' + a.username] && Math.floor((Date.now() - e.t0) / 1000) >= ev.prot)) event.setCanceled(true)
      return
    }
    var non = !m || d.phase != 'jeu' || !j || j.etat != 'vivant' || (m.prot[v.username] && Math.floor((Date.now() - e.t0) / 1000) < m.prot[v.username])
    if (!non && a && a.isPlayer() && a != v) {
      var ja = d.j[a.username]
      non = !ja || ja.etat != 'vivant' || (m.eq && tnCamp(m, a.username) == tnCamp(m, v.username)) ||
        (m.jeu == 'zone' && m.duel && (m.duel.indexOf(a.username) >= 0) != (m.duel.indexOf(v.username) >= 0)) ||
        (m.duo && m.duo['' + a.username] == '' + v.username) ||
        (m.jeu == 'cholera' && (m.inf.indexOf(a.username) >= 0) == (m.inf.indexOf(v.username) >= 0)) ||
        (m.jeu == 'finale' && (!m.x || m.x.j.indexOf(a.username) < 0))
    }
    if (non) event.setCanceled(true)
  } catch (x) { console.error('[Atheria tournoi] dégâts : ' + x) }
})

// ---------------------------------------------------------------- la soirée
function tnRejoindre(ctx, p) {
  var d = ctx.d, n = '' + p.username
  if (d.j[n] && tnDansArene(p)) return 'Tu es déjà dans le tournoi.'
  p.persistentData.remove('tn_suivi_libre')
  if (p.isSleeping() || !p.isAlive()) return 'Pas maintenant.'
  if (typeof INTRO_VIDEO !== 'undefined' && (INTRO_VIDEO.attente[n] || INTRO_VIDEO.lancee[n])) return 'Attends la fin de l\'introduction.'
  if (typeof atheriaATerre === 'function' && atheriaATerre(p)) return 'Pas quand tu es à terre.'
  if (typeof atheriaCombatDernierCoup === 'function') { try { var dc = atheriaCombatDernierCoup(n); if (dc[0] && Date.now() - dc[0] < 20000) return 'Tu viens d\'être touché par un joueur : attends 20 s.' } catch (x) {} }
  if (p.persistentData.contains('atheria_cine_jusqua') && Number(p.persistentData.getLong('atheria_cine_jusqua')) > Date.now()) return 'Attends la fin de la scène.'
  ctx.inscrire(p)   // copie de l'inventaire dans le journal de dépannage, avant la mise de côté
  tnMettreDeCote(p)
  if (!d.j[n]) d.j[n] = { pts: 0, etat: 'spec', classe: 'assaut' }
  ctx.fixerScore(n, d.j[n].pts)
  ctx.server.runCommandSilent('team leave ' + n)
  tnSpectateur(ctx, p)
  tnEchEntrer(ctx, n)
  // arrivée pendant un jeu à réapparition : on entre tout de suite
  var m = d.m
  if (m && d.phase == 'jeu' && TN_JEUX[m.jeu].respawn) {
    if (m.eq && !tnCamp(m, n)) m.eq[m.eq.a.length <= m.eq.b.length ? 'a' : 'b'].push(n)
    if (m.jeu != 'cholera') tnApparaitre(ctx, m, n, ctx.secondes)
    else { m.inf.push(n); tnApparaitre(ctx, m, n, ctx.secondes) }
  }
  ctx.action(p, tnIcone(), 'Bienvenue au tournoi. Ton sac t\'attend, rien n\'est perdu. /tournoi quitter pour partir.', 'or')
  return null
}

atheriaLiveDeclarer('tournoi', {
  titre: 'Le tournoi d\'Angellow',
  radio: 'semaine',
  annonce: 'Le tournoi d\'Angellow : 7 jeux de combat dans l\'arène, en solo et en équipe, puis la finale des 4 meilleurs. Même équipement pour tous, rien à perdre. Une carte s\'ouvrira à l\'écran pour entrer.',
  rappel: 'Le tournoi d\'Angellow approche. Une carte s\'ouvrira à l\'écran : « Combattre » pour entrer dans l\'arène, d\'où que vous soyez.',
  consigne: 'Inscription 5 minutes : clique « Combattre » sur la carte du tournoi. Votre sac est mis de côté et rendu à la sortie.',
  dureeMin: TN.dureeMin,
  objets: [['atheria:ration', 2]],
  titreGagnant: ['champion_angellow', 'Champion d\'Angellow'],
  surPlace: (ctx, p) => !!ctx.d.j && !!ctx.d.j[p.username] && tnDansArene(p),
  podium: ctx => ctx.d.podium ? ctx.d.podium.map(n => [n]) : null,
  // pose de l'arène dès l'annonce (environ 1 min, dimension vide la première fois)
  pret: server => tnArenePrete(server),
  // déjà neuve (remise à neuf faite après la soirée précédente) : rien à refaire, donc aucun à-coup pendant l'inscription
  preparer: ctx => {
    var posee = ctx.server.persistentData.getBoolean('atheria_arene_posee')
    if (posee && tnArenePropre(ctx.server)) return
    ctx.server.runCommandSilent('execute in ' + TN.dim + ' run function atheria_arene:' + (posee ? 'remettre_a_neuf' : 'installer')); ctx.server.persistentData.putBoolean('atheria_arene_posee', true)
  },
  debut: ctx => {
    var d = ctx.d
    d.phase = 'inscription'; d.j = {}; d.m = null; d.i = 0; d.prog = []; d.paris = {}
    ctx.server.runCommandSilent('scoreboard players set #propre atheria_arene 0')   // l'arène va servir : à refaire après
    TN_SOIREE++
    // Angellow arbitre au pied du château d'eau, face à l'avenue
    tnCmd(ctx.server, 'forceload add 128 128 191 191'); tnCmd(ctx.server, 'forceload add 96 144 111 159')   // place et magasins chargés toute la soirée (rendus à la fin)
    tnCmd(ctx.server, 'summon easy_npc:humanoid 157.5 65 152.5 {EasyNPCVersion:3,PersistenceRequired:1b,NoGravity:1b,CustomName:\'{"text":"Angellow","color":"#E8C66A"}\',CustomNameVisible:1b,' +
      'Tags:["atheria_live","' + ctx.marque + '","atheria_arbitre"],' +
      'EntityAttribute:{IsAttackableByPlayers:0b,IsAttackableByMonsters:0b,IsAttackableByFactions:0b,IsInvulnerable:1b,IsKnockbackResistant:1b,IsExplosionResistant:1b,HealthRegeneration:0.0d},' +
      'VariantType:"STEVE",SkinData:{Type:"RESOURCE_LOCATION",Texture:"atheria:textures/entity/pnj/angellow.png"},' +
      'ObjectiveData:{ObjectiveDataSet:[{Type:"LOOK_AT_PLAYER",Prio:7}]}}')
    if (typeof tnsDecor === 'function') tnsDecor(ctx)
    ctx.radio('L\'arène est ouverte. Clique « Combattre » sur la carte du tournoi dans les 5 minutes. Angellow arbitre.', 'Zaida :')
  },
  seconde: (ctx, s) => {
    var d = ctx.d
    // la remise à neuf de l'arène (45 s après une soirée) finit par « forceload remove all » : on recharge la place
    if (s >= (d.chargeA || 0)) { d.chargeA = s + 30; tnCmd(ctx.server, 'forceload add 128 128 191 191'); tnCmd(ctx.server, 'forceload add 96 144 111 159') }
    // présents dans l'arène : hors arène (déconnexion, /tp) = sortis du jeu en cours
    tnJoueurs(d).forEach(n => {
      var p = ctx.trouver(n)
      if (!p) { if (d.m && d.j[n].etat == 'vivant') tnTombeCtx(ctx, n, null); return }
      // sorti de l'arène par autre chose que /tournoi quitter (scène, téléportation d'un admin) : il retrouve son sac,
      // garde ses points et peut revenir avec /tournoi
      if (!tnDansArene(p)) { if (d.j[n].etat == 'vivant' && d.m) tnTombeCtx(ctx, n, null); if (p.persistentData.contains('atheria_tournoi_sac')) { tnSortir(ctx.server, p); ctx.action(p, 'minecraft:ender_eye', 'Tu as quitté l\'arène : ton sac t\'est rendu. /tournoi pour revenir.', 'ambre') } d.j[n].etat = 'parti'; return }
      if (p.y < 40) { if (d.j[n].etat == 'vivant') tnTombeCtx(ctx, n, null); else tnVue(ctx.server, p) }
      if (d.j[n].etat != 'vivant' && (Math.abs(p.x - 160) > 150 || Math.abs(p.z - 160) > 150 || p.y > 135)) tnVue(ctx.server, p)
    })
    if (d.phase == 'inscription') {
      // carte d'inscription à l'ouverture puis chaque minute (horloge murale : une seconde peut sauter, d'où la date suivante)
      if (s >= (d.inviteA || 2) && s < TN.inscriptionSec - 20 && typeof tnsInvitation === 'function') { d.inviteA = s + 60; tnsInvitation(ctx) }
      if (s % 60 == 0 && s < TN.inscriptionSec) ctx.radio('Inscriptions au tournoi, sur la carte « Combattre » : encore ' + Math.round((TN.inscriptionSec - s) / 60) + ' min. ' + tnJoueurs(d).length + ' inscrits.', 'Zaida :')
      // inscrits dans l'arène : le temps d'attente et le nombre d'inscrits à l'écran (le PC montrait 5 min de ciel sans rien)
      if (s < TN.inscriptionSec && typeof tnsHud === 'function') {
        var ni = tnPresents(ctx).length, bi = { q: 'barre', jeu: 'Inscriptions', reste: TN.inscriptionSec - s, total: TN.inscriptionSec, obj: ni + (ni > 1 ? ' inscrits' : ' inscrit') + (TN.inscriptionSec - s >= 25 ? ' · échauffement au pistolet, sans points' : ' · le tournoi commence') }
        tnPresents(ctx).forEach(nm => tnsHud(ctx.trouver(nm), tnsCopie(bi)))
      }
      if (s < TN.inscriptionSec) return
      tnEchFinir(ctx)
      var n = tnPresents(ctx).length
      if (n < 2) { ctx.radio('Pas assez de combattants (' + n + '). Angellow range son couteau : « six-seven ». À la prochaine.', 'Zaida :'); ctx.terminer(); return }
      d.prog = tnProgramme(n)
      ctx.radio(n + ' combattants. Programme : ' + d.prog.map(id => TN_JEUX[id].nom).join(', ') + '.', 'Zaida :')
      tnEntracte(ctx, s, '')
      var lo = typeof tnsOuverture === 'function' ? tnsOuverture(ctx, tnPresents(ctx)) : 0
      d.reprise = s + Math.ceil(lo) + 8
      return
    }
    if (d.phase == 'entracte') {
      if (s < d.reprise) { if (typeof tnsEntracte === 'function') tnsEntracte(ctx, s); return }
      if (d.i >= d.prog.length) { ctx.radio('Le tournoi est fini. Merci à tous. Angellow salue le public : « six-seven ».', 'Zaida :'); ctx.terminer(); return }
      // le film du jeu d'abord (lieu, règle, équipes alignées, compte à rebours d'Angellow), puis le jeu
      var id = d.prog[d.i], jeu = TN_JEUX[id], noms = tnPresents(ctx)
      d.eqPrevu = jeu.equipes && noms.length >= (jeu.min || 2) ? (d.eqPrevu || tnEquipes(d, noms)) : null
      if (typeof tnsRoueTirer === 'function') tnsRoueTirer(ctx, id)
      var lp = typeof tnsPresenter === 'function' && noms.length >= (jeu.min || 2) ? tnsPresenter(ctx, id, d.i + 1, d.prog.filter(x => x != 'finale').length, noms, d.eqPrevu) : 0
      if (lp > 0) { d.phase = 'presentation'; d.lanceA = s + Math.ceil(lp); return }
      tnLancerJeu(ctx, s)
      return
    }
    if (d.phase == 'presentation') { if (s >= d.lanceA) tnLancerJeu(ctx, s); return }
    var m = d.m
    if (!m) return
    m.joue.forEach(n => { var j = d.j[n]; if (j && j.etat == 'mort' && m.r[n] >= 0 && s >= m.r[n]) { var p = ctx.trouver(n); if (p && tnDansArene(p)) tnApparaitre(ctx, m, n, s) } })
    TN_JEUX[m.jeu].seconde(ctx, m, s)
    if (d.m && typeof tnsBarre === 'function') tnsBarre(ctx, d.m, s)
    if (d.m && typeof tnsSeconde === 'function') tnsSeconde(ctx, d.m, s)
    if (d.m && d.phase == 'jeu' && !d.m.x && !d.m.mus60 && d.m.jeu != 'finale' && s >= d.m.fin - 60) { d.m.mus60 = true; tnMusique(ctx, 'tournoi_mort_subite') }   // points doublés
    if (d.m && d.phase == 'jeu' && s >= d.m.fin) tnFinJeu(ctx, s, 'Temps écoulé.')
    // jeu d'équipe sans adversaire : fini
    if (d.m && d.m.eq && d.m.jeu != 'sabotage' && (!d.m.eq.a.some(n => tnPresents(ctx).indexOf(n) >= 0) || !d.m.eq.b.some(n => tnPresents(ctx).indexOf(n) >= 0))) tnFinJeu(ctx, s, 'Un camp n\'a plus personne.')
  },
  fin: ctx => {
    var d = ctx.d
    if (d.paris && Object.keys(d.paris).length) tnPayerParis(ctx, '')
    if (d.pj) tnPayerParis(ctx, '', d.pj.mises)
    ctx.server.players.forEach(p => tnSortir(ctx.server, p))
    tnNettoyer(ctx.server, ctx.marque)
    tnCmd(ctx.server, 'kill @e[tag=' + ctx.marque + ',type=!minecraft:player]')   // Angellow, public, Zaida, Eniy
    tnCmd(ctx.server, 'forceload remove 128 128 191 191'); tnCmd(ctx.server, 'forceload remove 96 144 111 159')
    // l'arène repart neuve pour la prochaine fois, 2 min plus tard : chacun a d'abord rechargé les alentours de chez lui
    var n = TN_SOIREE
    ctx.server.scheduleInTicks(2400, () => { if (n == TN_SOIREE && tnArenePrete(ctx.server) && !tnArenePropre(ctx.server)) ctx.server.runCommandSilent('execute in ' + TN.dim + ' run function atheria_arene:remettre_a_neuf') })
  }
})

// ---------------------------------------------------------------- commandes
ServerEvents.commandRegistry(event => {
  var { commands: Commands, arguments: Arg } = event
  var avecCtx = (src, f) => { var e = tnEtat(src.server); if (!e) return null; var ctx = atheriaLiveCtx(src.server, e), r = f(ctx, e); atheriaLiveEcrire(src.server, e); return r }
  var dire = (p, t, c) => { atheriaHudAction(p, tnIcone(), t, c || 'rouge'); return 0 }
  var parier = (cx, qui, bons) => {
    var p = cx.source.player
    if (!p) return 0
    var r = avecCtx(cx.source, ctx => {
      var d = ctx.d, x = d.m && d.m.jeu == 'finale' ? d.m.x : null
      if ((!x || x.phase != 'paris') && d.pj && d.pj.ouvert) {
        // paris du jeu suivant : sur un joueur du haut du classement, ou sur un camp
        var surJ = d.pj.sur.filter(n => n.toLowerCase() == String(qui).toLowerCase())[0]
        if (!surJ) return 'Paris ouverts sur : ' + d.pj.sur.join(', ') + '.'
        var dj = d.pj.mises[p.username]
        if (dj && dj.sur != surJ) return 'Tu as déjà parié sur ' + dj.sur + '.'
        var tj = (dj ? dj.bons : 0) + bons
        if (bons < 1 || tj > 10) return 'De 1 à 10 bons par jeu (déjà misés : ' + (dj ? dj.bons : 0) + ').'
        if (tnBonsSac(p) < bons) return 'Tu n\'as pas ' + bons + ' bons dans ton sac.'
        d.pj.mises[p.username] = { sur: surJ, bons: tj }
        tnRetirerBonsSac(p, bons)
        atheriaHudAction(p, 'atheria:bon_caf', 'Pari : ' + tj + ' bons sur ' + surJ + '.', 'vert')
        return null
      }
      if (!x || x.phase != 'paris') return 'Pas de paris ouverts en ce moment.'
      var sur = x.j.filter(n => n.toLowerCase() == String(qui).toLowerCase())[0]
      if (!sur) return 'Sur ce duel : ' + x.j.join(' ou ') + '.'
      if (x.j.indexOf(p.username) >= 0) return 'Tu combats dans ce duel : pas de pari.'
      var deja = d.paris[p.username]
      if (deja && deja.sur != sur) return 'Tu as déjà parié sur l\'autre.'
      var total = (deja ? deja.bons : 0) + bons
      if (bons < 1 || total > 20) return 'De 1 à 20 bons par duel (déjà misés : ' + (deja ? deja.bons : 0) + ').'
      // les bons du sac mis de côté ne sont pas sur le joueur : la mise est retirée du sac rendu à la sortie
      var dispo = tnBonsSac(p)
      if (dispo < bons) return 'Tu n\'as pas ' + bons + ' bons dans ton sac.'   // les mises déjà faites sont déjà sorties du sac
      d.paris[p.username] = { sur: sur, bons: total }
      tnRetirerBonsSac(p, bons)
      atheriaHudAction(p, 'atheria:bon_caf', 'Pari : ' + total + ' bons sur ' + sur + '.', 'vert')
      return null
    })
    if (r === undefined || r === null) return r === null ? 1 : dire(p, 'Pas de tournoi en cours.')
    return dire(p, r)
  }
  var suivre = (cx, qui) => {
    var p = cx.source.player
    if (!p) return 0
    if (!tnEtat(p.server) || !p.persistentData.contains('atheria_tournoi_spec')) return dire(p, 'Seulement pour les spectateurs du tournoi.')
    p.persistentData.putBoolean('tn_suivi_libre', true)   // il choisit sa vue : la régie automatique le laisse faire
    if (qui == null) { try { p.setCamera(p) } catch (x) {} tnVue(p.server, p); return 1 }
    var c = null
    p.server.players.forEach(q => { if (q.username.toLowerCase() == String(qui).toLowerCase()) c = q })
    if (!c || c.persistentData.contains('atheria_tournoi_spec') || !tnDansArene(c)) return dire(p, 'Ce joueur ne combat pas en ce moment.')
    p.server.runCommandSilent('spectate ' + c.username + ' ' + p.username)
    atheriaHudAction(p, 'minecraft:ender_eye', 'Tu vois avec les yeux de ' + c.username + '. /suivre pour revenir.', 'vert')
    return 1
  }
  var rejoindre = cx => {
    var p = cx.source.player
    if (!p) return 0
    var r = avecCtx(cx.source, ctx => ctx.d.phase ? tnRejoindre(ctx, p) : 'Le tournoi n\'a pas commencé.')
    if (r === undefined) return dire(p, 'Pas de tournoi en cours.')
    return r ? dire(p, r) : 1
  }
  var quitter = cx => {
    var p = cx.source.player
    if (!p) return 0
    avecCtx(cx.source, ctx => { if (ctx.d.j && ctx.d.j[p.username] && ctx.d.j[p.username].etat == 'vivant') tnTombeCtx(ctx, p.username, null) })
    tnSortir(p.server, p)
    atheriaHudAction(p, 'minecraft:ender_eye', 'Tu as quitté le tournoi. Tes points restent si tu reviens.', 'ambre')
    return 1
  }
  var classe = (cx, c) => {
    var p = cx.source.player
    if (!p) return 0
    if (!TN.classes[c]) return dire(p, 'Classes : assaut (M4A1), eclaireur (MP5, plus rapide), tireur (Kar98), choc (M870).')
    var r = avecCtx(cx.source, ctx => { var j = ctx.d.j[p.username]; if (!j) return 'Tu n\'es pas dans le tournoi.'; j.classe = c; return null })
    if (r) return dire(p, r)
    atheriaHudAction(p, tnIcone(), 'Classe ' + TN.classes[c][0] + ' : à ta prochaine apparition.', 'vert')
    return 1
  }
  var acheter = (cx, k) => {
    var p = cx.source.player
    if (!p) return 0
    var r = avecCtx(cx.source, ctx => tnAcheter(ctx, p, k))
    return r ? dire(p, r) : 1
  }
  event.register(Commands.literal('parier')
    .then(Commands.argument('joueur', Arg.WORD.create(event))
      .then(Commands.argument('bons', Arg.INTEGER.create(event)).executes(cx => parier(cx, Arg.WORD.getResult(cx, 'joueur'), Arg.INTEGER.getResult(cx, 'bons'))))))
  event.register(Commands.literal('suivre').executes(cx => suivre(cx, null))
    .then(Commands.argument('joueur', Arg.WORD.create(event)).executes(cx => suivre(cx, Arg.WORD.getResult(cx, 'joueur')))))
  event.register(Commands.literal('tournoi').executes(rejoindre)
    .then(Commands.literal('quitter').executes(quitter))
    .then(Commands.literal('classe').then(Commands.argument('classe', Arg.WORD.create(event)).executes(cx => classe(cx, String(Arg.WORD.getResult(cx, 'classe'))))))
    .then(Commands.literal('acheter').then(Commands.argument('objet', Arg.WORD.create(event)).executes(cx => acheter(cx, String(Arg.WORD.getResult(cx, 'objet'))))))
    .then(Commands.literal('joker').executes(cx => { var p = cx.source.player; if (!p) return 0; var r = avecCtx(cx.source, ctx => tnsJokerPrendre(ctx, '' + p.username)); return r ? dire(p, r) : 1 }))
    .then(Commands.literal('vote').then(Commands.argument('choix', Arg.WORD.create(event)).executes(cx => { var p = cx.source.player; if (!p) return 0; var r = avecCtx(cx.source, ctx => tnsVoter(ctx, '' + p.username, String(Arg.WORD.getResult(cx, 'choix')))); if (r) return dire(p, r); atheriaHudAction(p, 'minecraft:paper', 'Vote enregistré.', 'vert'); return 1 }))))
  // « /live tournoi … » : le nœud littéral passe avant l'argument <nom> de /live
  var lancer = (cx, mn) => { cx.source.sendSystemMessage(Text.of(atheriaLiveLancer(cx.source.server, 'tournoi', mn))); return 1 }
  var manche = (cx, quoi) => {
    var r = avecCtx(cx.source, ctx => {
      if (!ctx.d.m) return 'Aucun jeu en cours.'
      if (quoi == 'rejouer') { var id = ctx.d.m.jeu; tnNettoyer(ctx.server, ctx.marque); ctx.d.m = null; ctx.d.phase = 'entracte'; ctx.d.reprise = ctx.secondes + 5; ctx.d.prog[ctx.d.i] = id; return 'Le jeu repart dans 5 s.' }
      tnFinJeu(ctx, ctx.secondes, 'Arrêté par l\'arbitre.'); return 'Jeu terminé.'
    })
    cx.source.sendSystemMessage(Text.of(r || 'Pas de tournoi en cours.'))
    return 1
  }
  event.register(Commands.literal('live').requires(src => src.hasPermission(2))
    .then(Commands.literal('tournoi')
      .then(Commands.literal('start').executes(cx => lancer(cx, null))
        .then(Commands.argument('minutes', Arg.INTEGER.create(event)).executes(cx => lancer(cx, Arg.INTEGER.getResult(cx, 'minutes')))))
      .then(Commands.literal('manche')
        .then(Commands.literal('suivante').executes(cx => manche(cx, 'suivante')))
        .then(Commands.literal('rejouer').executes(cx => manche(cx, 'rejouer'))))))
})

// magasin du sabotage : un objet par article, à cliquer (clic droit), devant chaque camp
function tnAcheter(ctx, p, k) {
  var m = ctx.d.m, o = TN.magasin[k], n = '' + p.username
  if (!m || m.jeu != 'sabotage' || m.ph != 'achat') return 'Les achats se font pendant les 15 s du départ de manche.'
  if (!o) return 'Inconnu.'
  if ((m.argent[n] | 0) < o[1]) return 'Pas assez de jetons (' + (m.argent[n] | 0) + ').'
  var a = m.achats[n] = m.achats[n] || {}
  if (o[2] == 'arme') a.arme = k
  else if (o[2] == 'gilet') { if (a.gilet) return 'Tu as déjà un gilet.'; a.gilet = true }
  else { a.grenades = a.grenades || []; if (a.grenades.length >= 3) return '3 grenades au plus.'; a.grenades.push(k) }
  m.argent[n] -= o[1]
  tnEquiper(ctx, m, p)
  atheriaHudAction(p, 'minecraft:emerald', o[0] + ' acheté. Reste ' + m.argent[n] + ' jetons.', 'vert')
  if (typeof tnsChoixAchat === 'function') tnsChoixAchat(ctx, m, n)
  return null
}

// l'objet d'un article du magasin (présentoir et écran d'achat)
function tnMagasinObjet(k) {
  return { deagle: tnFusil('deagle'), mp5: tnFusil('hk_mp5a5'), m870: tnFusil('m870'), ak47: tnFusil('ak47'), m4a1: tnFusil('m4a1'), awp: tnFusil('ai_awp'),
    gilet: 'fracturepoint:beta7_chestplate 1', flash: tnLancer('flash_grenade'), fumee: tnLancer('smoke_grenade'), molotov: tnLancer('molotov'), grenade: tnLancer('m67') }[k]
}

function tnMagasinPoser(ctx, m) {
  var cles = Object.keys(TN.magasin)
  ;[[99.5, 154.2, 0], [163.5, 153.2, 0]].forEach(base => cles.forEach((k, i) => {
    var x = base[0] + i, z = base[1], it = tnMagasinObjet(k)
    var m1 = /^([a-z0-9_:]+)(\[.*\])? \d+$/.exec(it), comp = m1[2] ? m1[2].replace(/^\[minecraft:custom_data=/, '').replace(/\]$/, '') : null
    tnCmd(ctx.server, 'summon minecraft:item_display ' + x + ' 66.4 ' + z + ' {Tags:["atheria_live","' + ctx.marque + '","' + ctx.marque + '_jeu"],item_display:"fixed",transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[0f,0f,0f],scale:[0.7f,0.7f,0.7f]},item:{id:"' + m1[1] + '",count:1' + (comp ? ',components:{"minecraft:custom_data":' + comp + '}' : '') + '}}')
    tnCmd(ctx.server, 'summon minecraft:interaction ' + x + ' 66 ' + z + ' {Tags:["atheria_live","' + ctx.marque + '","' + ctx.marque + '_jeu","tn_achat","tn_achat_' + k + '"],width:0.8f,height:0.8f}')
  }))
}

NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$EntityInteract', event => {
  try {
    var t = event.getTarget(), p = event.getEntity()
    if (p.level.isClientSide() || !t.tags.contains('tn_achat') || String(event.getHand()) != 'MAIN_HAND') return
    var k = null
    t.tags.forEach(g => { g = '' + g; if (g.indexOf('tn_achat_') == 0) k = g.substring(9) })
    var e = tnEtat(p.server)
    if (!e || !k) return
    var ctx = atheriaLiveCtx(p.server, e), r = tnAcheter(ctx, p, k)
    atheriaLiveEcrire(p.server, e)
    if (r) atheriaHudAction(p, 'minecraft:emerald', r, 'rouge')
  } catch (x) { console.error('[Atheria tournoi] magasin : ' + x) }
})

// bons CAF dans le sac mis de côté (pour les paris de la finale)
// Seules les piles de bons comptent, pas un objet qui en contient. Le texte d'un objet finit par son propre nombre et son
// propre nom : le motif est ancré là. Avant (relecture anti-triche, 25/12), « bon_caf » était cherché n'importe où dans le
// texte et le premier « count » lu : un colis de Create ou une boîte avec 64 pierres et 1 bon valait 64 bons, la mise
// retirait des pierres, et le pari gagné ou remboursé payait de vrais bons.
var TN_BON = /count:(\d+),id:"atheria:bon_caf"\}$/
function tnBonsSac(p) {
  var sac = []
  try { sac = JSON.parse(String(p.persistentData.getString('atheria_tournoi_sac'))) } catch (x) { return 0 }
  var t = 0
  sac.forEach(o => { var c = TN_BON.exec(o[1]); if (c) t += parseInt(c[1]) })
  return t
}
function tnRetirerBonsSac(p, n) {
  var sac = JSON.parse(String(p.persistentData.getString('atheria_tournoi_sac')))
  sac = sac.map(o => {
    var c = n > 0 ? TN_BON.exec(o[1]) : null
    if (!c) return o
    var k = parseInt(c[1]), pris = Math.min(k, n)
    n -= pris
    if (pris == k) return null
    return [o[0], o[1].replace(TN_BON, 'count:' + (k - pris) + ',id:"atheria:bon_caf"}')]
  }).filter(o => o)
  p.persistentData.putString('atheria_tournoi_sac', JSON.stringify(sac))
}

// reconnexion : hors tournoi, chacun retrouve son sac, son mode et sa place ; pendant, il revient en spectateur
PlayerEvents.loggedIn(event => {
  var p = event.player, pd = p.persistentData
  if (!pd.contains('atheria_tournoi_sac') && !pd.contains('atheria_tournoi_origine') && !tnDansArene(p)) return
  var e = tnEtat(p.server)
  if (!e || !e.data.j || !e.data.j[p.username]) { tnSortir(p.server, p); if (tnDansArene(p)) tnVersSpawn(p.server, p); return }
  var ctx = atheriaLiveCtx(p.server, e)
  tnSpectateur(ctx, p)
  tnEchEntrer(ctx, '' + p.username)
  atheriaLiveEcrire(p.server, e)
})
