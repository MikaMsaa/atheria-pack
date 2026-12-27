// Atheria - rallye de la RN1 : caisses, bonus et pièges (Mika, 11/12 : « comme dans Mario Kart, le chauffeur conduit,
// les passagers attrapent les bonus », des armes qui crèvent les pneus sans détruire, des fumigènes, etc.).
//
// Les caisses :
//  - caisses basses, posées sur la route par rangées : on les prend en roulant dessus. 1 par rangée et par équipage, et
//    elles reviennent en 2 s : la voiture de tête vidait la rangée pour 12 s, les suivantes n'avaient rien (course à 6 du
//    25/12 : 47 bonus pour la 1re, 6 à 21 pour les autres, 26 s d'avance). Rangées tous les 390 points et non 260 : à 260,
//    12 équipages servis à égalité lancent 3 fois plus de pièges et la fin du peloton prend 25 s ;
//  - caisses hautes, sur le bas-côté, à hauteur de vitre : un occupant les attrape en les regardant au passage
//    (12 blocs au plus). C'est le travail des équipiers, et elles donnent plus souvent les bons bonus.
// Le bonus obtenu va dans la réserve de la voiture (2 places, 3 pour la Pantera). Le premier de la réserve apparaît dans
// la main de chaque occupant, dernière case de la barre d'objets : clic droit pour le lancer (ou la touche jeter, ou
// /rallye bonus). Ce qui se trouvait dans cette case est rangé ailleurs dans l'inventaire, jamais perdu.
// Le tirage dépend du rang : en tête on reçoit surtout de quoi gêner derrière soi, en queue de quoi revenir.
//
// Les bonus : herse à clous et flaque d'huile (pièges laissés derrière soi), fumigène (nuage qui aveugle), tir dans les
// pneus (visé par un équipier, automatique vers l'avant pour le pilote), sirène (ralentit la voiture de tête), nitro,
// câble de remorquage (tire vers la voiture de devant), blindage (arrête la prochaine attaque et répare).
// Aucun ne détruit quoi que ce soit : une voiture touchée est ralentie quelques secondes, puis protégée 3 secondes.
var RBONUS = {
  case_: 8,
  caissePas: 390, caisseDebut: 230, caisseRetour: 2,
  types: {
    clous: { nom: 'Herse à clous', objet: 'minecraft:iron_nugget', aide: 'posée derrière toi, elle crève les pneus' },
    huile: { nom: 'Bidon d\'huile', objet: 'minecraft:ink_sac', aide: 'flaque derrière toi, elle fait perdre de la vitesse' },
    fumigene: { nom: 'Fumigène', objet: 'minecraft:firework_star', aide: 'nuage derrière toi, on n\'y voit plus rien' },
    tir: { nom: 'Tir dans les pneus', objet: 'minecraft:flint', aide: 'vise une voiture, ou tire devant toi si tu conduis' },
    sirene: { nom: 'Sirène', objet: 'minecraft:echo_shard', aide: 'la horde se jette sur la voiture de tête' },
    nitro: { nom: 'Nitro', objet: 'minecraft:blaze_powder', aide: '3 secondes de poussée' },
    cable: { nom: 'Câble de remorquage', objet: 'minecraft:lead', aide: 'tire ta voiture vers celle de devant' },
    blindage: { nom: 'Blindage', objet: 'minecraft:armadillo_scute', aide: 'arrête la prochaine attaque et répare la voiture' }
  }
}
var RAL_B = { caisses: null, c: null }   // caisses : recalculées depuis le tracé (rien à sauver)

function rbC() {
  if (RAL_B.c) return RAL_B.c
  RAL_B.c = { Composants: Java.loadClass('net.minecraft.core.component.DataComponents'), Pile: Java.loadClass('net.minecraft.world.item.ItemStack') }
  return RAL_B.c
}

// ---------- objets de bonus dans la main ----------
function rbEstBonus(pile) {
  try {
    if (pile == null || pile.isEmpty()) return false
    var d = pile.get(rbC().Composants.CUSTOM_DATA)
    return d != null && d.contains('atheria_rallye')
  } catch (e) { return false }
}

function rbType(pile) {
  var id = '' + pile.id
  for (var k in RBONUS.types) if (RBONUS.types[k].objet == id) return k
  return null
}

function rbObjet(type, reste) {
  var b = RBONUS.types[type]
  return Item.of(b.objet + '[minecraft:custom_data={atheria_rallye:1b},minecraft:custom_name=\'{"text":"' + b.nom.replace(/'/g, '\\\'') + '","italic":false,"color":"gold"}\',' +
    'minecraft:lore=[\'{"text":"' + b.aide.replace(/'/g, '\\\'') + '","italic":false,"color":"gray"}\',\'{"text":"Clic droit pour lancer' + (reste > 0 ? ' (+' + reste + ' en réserve)' : '') + '","italic":false,"color":"yellow"}\']]')
}

// La dernière case de la barre est libérée pour le bonus : son contenu est mis de côté dans les données du joueur et
// revient dans la même case à la fin de l'épreuve. Si un objet est déjà de côté, le nouveau part dans une case libre ;
// sans case libre il reste en place (ce joueur ne voit alors pas le bonus en main, la commande /rallye bonus marche).
function rbLibererCase(p) {
  var inv = p.getInventory(), c = rbC(), pile = inv.getItem(RBONUS.case_)
  if (pile.isEmpty() || rbEstBonus(pile)) return
  if (!p.persistentData.contains('atheria_rallye_objet')) {
    p.persistentData.put('atheria_rallye_objet', pile.save(p.level.registryAccess()))
    inv.setItem(RBONUS.case_, c.Pile.EMPTY)
    return
  }
  var libre = inv.getFreeSlot()
  if (libre >= 0 && libre != RBONUS.case_) { inv.setItem(libre, pile.copy()); inv.setItem(RBONUS.case_, c.Pile.EMPTY) }
}

function ralBonusPreparer(p) {
  rbLibererCase(p)
}

// Plus aucun objet de bonus sur le joueur, et l'objet mis de côté lui revient.
function ralBonusNettoyer(p) {
  var inv = p.getInventory(), c = rbC()
  for (var i = 0; i < inv.getContainerSize(); i++) if (rbEstBonus(inv.getItem(i))) inv.setItem(i, c.Pile.EMPTY)
  if (p.persistentData.contains('atheria_rallye_objet')) {
    var pile = c.Pile.parseOptional(p.level.registryAccess(), p.persistentData.getCompound('atheria_rallye_objet'))
    p.persistentData.remove('atheria_rallye_objet')
    if (!pile.isEmpty()) { if (inv.getItem(RBONUS.case_).isEmpty()) inv.setItem(RBONUS.case_, pile); else p.give(pile) }
  }
}

// La main de chaque occupant montre le premier bonus de la réserve de sa voiture.
function rbMain(p, q) {
  var inv = p.getInventory(), c = rbC(), voulu = q && !q.fini && q.stock.length ? q.stock[0] : null
  for (var i = 0; i < inv.getContainerSize(); i++) {
    if (i == RBONUS.case_) continue
    if (rbEstBonus(inv.getItem(i))) inv.setItem(i, c.Pile.EMPTY)
  }
  var pile = inv.getItem(RBONUS.case_)
  if (!voulu) { if (rbEstBonus(pile)) inv.setItem(RBONUS.case_, c.Pile.EMPTY); return }
  if (rbEstBonus(pile) && rbType(pile) == voulu && pile.getCount() == q.stock.length) return
  if (!pile.isEmpty() && !rbEstBonus(pile)) rbLibererCase(p)
  if (!inv.getItem(RBONUS.case_).isEmpty() && !rbEstBonus(inv.getItem(RBONUS.case_))) return
  var neuf = rbObjet(voulu, q.stock.length - 1)
  neuf.setCount(q.stock.length)
  inv.setItem(RBONUS.case_, neuf)
}

function rbMainsEquipage(server, q) {
  ralEnLigne(server, q).forEach(p => { try { rbMain(p, q) } catch (e) { console.warn('[Atheria rallye] main de ' + p.username + ' : ' + e) } })
}

// ---------- caisses ----------
function rbCaisses() {
  if (RAL_B.caisses) return RAL_B.caisses
  var t = ralTrace(), l = [], rang = 0
  for (var i = RBONUS.caisseDebut; i < t.arrivee - 150; i += RBONUS.caissePas) {
    var j = i
    while (j < i + 60 && (+t.larg.charAt(j) < 2 || t.virage[j])) j += 5   // jamais dans un virage ni un couloir étroit
    if (+t.larg.charAt(j) < 2) continue
    var large = +t.larg.charAt(j) >= 3
    ;(large ? [-2.2, 0, 2.2] : [-1.2, 1.2]).forEach(lat => l.push({ k: l.length, i: j, lat: lat, haut: false, t: 0 }))
    // caisses hautes : des deux côtés une rangée sur deux, d'un seul côté sinon
    var bord = (large ? 3.5 : 2.5) + 1.6
    ;(rang % 2 ? [-1, 1] : [rang % 4 ? 1 : -1]).forEach(cote => l.push({ k: l.length, i: j + 14, lat: cote * bord, haut: true, t: 0 }))
    rang++
  }
  l.forEach(c => { var pt = ralPoint(c.i, c.lat); c.x = pt.x; c.y = pt.y + (c.haut ? 2.6 : 0.6); c.z = pt.z })
  RAL_B.caisses = l
  return l
}

function rbPoserCaisse(server, c) {
  server.runCommandSilent('execute in minecraft:overworld run summon minecraft:item_display ' + c.x.toFixed(2) + ' ' + c.y.toFixed(2) + ' ' + c.z.toFixed(2) +
    ' {item:{id:"' + (c.haut ? 'minecraft:ender_chest' : 'minecraft:chest') + '",count:1},Glowing:1b,glow_color_override:' + (c.haut ? 65535 : 16766720) + ',brightness:{sky:15,block:15},view_range:2.5f,' +
    'transformation:{scale:[' + (c.haut ? '1.5f,1.5f,1.5f' : '1.2f,1.2f,1.2f') + '],translation:[0f,0f,0f],left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f]},' +
    'Tags:["atheria_live","' + RAL.marque + '","ral_caisse","ral_c_' + c.k + '"]}')
  c.pose = true
}

function rbPrendreCaisse(server, q, c, par) {
  var m = RALLYE.modeles[q.modele]
  if (q.stock.length >= m.stock) return false
  server.runCommandSilent('execute in minecraft:overworld run kill @e[type=minecraft:item_display,tag=ral_c_' + c.k + ']')
  server.runCommandSilent('execute in minecraft:overworld run particle minecraft:totem_of_undying ' + c.x.toFixed(1) + ' ' + c.y.toFixed(1) + ' ' + c.z.toFixed(1) + ' 0.4 0.4 0.4 0.3 25 force')
  c.pose = false
  c.t = RAL.s + RBONUS.caisseRetour
  rbDonner(server, q, rbTirage(q, c.haut), par)
  return true
}

// tirage selon le rang : f = 0 pour la voiture de tête, 1 pour la dernière
function rbTirage(q, fort) {
  var actifs = RAL.voitures.filter(o => !o.retiree && !o.abandon && !o.fini), n = actifs.length
  var f = n > 1 ? Math.max(0, Math.min(1, ((q.rang || 1) - 1) / (n - 1))) : 0.5
  var seul = n < 2, tete = n > 1 && f == 0
  var poids = {
    clous: seul ? 0 : 3 - 2 * f,
    huile: seul ? 0 : 2.5 - 1.5 * f,
    fumigene: seul ? 0 : 2.5 - f,
    blindage: seul ? 0.5 : 2,
    nitro: (1 + 3 * f) * (fort ? 2 : 1),
    tir: seul || tete ? 0 : (1 + 2 * f) * (fort ? 1.5 : 1),
    cable: seul || tete ? 0 : (0.5 + 3 * f) * (fort ? 2 : 1),
    sirene: seul || f <= 0.4 ? 0 : 3 * (f - 0.4) * (fort ? 2 : 1)
  }
  var total = 0
  for (var k in poids) total += poids[k]
  var r = Math.random() * total
  for (var k in poids) { r -= poids[k]; if (r <= 0) return k }
  return 'nitro'
}

function rbDonner(server, q, type, par) {
  var m = RALLYE.modeles[q.modele], b = RBONUS.types[type]
  if (!b || q.stock.length >= m.stock) return false
  q.stock.push(type)
  var carte = typeof rpiBonus === 'function' && rpiBonus(server, q, type)   // lot « pilote » : le tirage défile sur la carte du bonus
  ralEnLigne(server, q).forEach(p => {
    if (!carte || par) atheriaHudAction(p, b.objet, (par ? par + ' attrape : ' : 'Bonus : ') + b.nom + (carte ? '.' : '. Clic droit pour lancer.'), 'vert')
    ralSon(server, p, 'minecraft:entity.item.pickup', 0.9, 1.3)
    if (q.stock.length == 1) { try { p.setSelectedSlot(RBONUS.case_) } catch (e) { } }
  })
  rbMainsEquipage(server, q)
  return true
}

function ralBonusTexte(q) {
  if (!q.stock.length) return ''
  return RBONUS.types[q.stock[0]].nom + (q.stock.length > 1 ? ' +' + (q.stock.length - 1) : '')
}

// ---------- subir ----------
// genre : creve, huile, sirene, fumee. Renvoie vrai si la voiture est touchée, 'blindage' si son blindage a pris le coup.
function rbToucher(server, q, genre, ticks, par) {
  if (q.fini || q.abandon || q.retiree || q.gel > 0) return false
  var e = q.effets, v = ralV(server, q), m = RALLYE.modeles[q.modele]
  if (v == null || e.immun > 0) return false
  if (e.bouclier > 0) {
    e.bouclier = 0; e.immun = 40
    ralEnLigne(server, q).forEach(p => { atheriaHudAction(p, 'minecraft:armadillo_scute', 'Blindage : attaque arrêtée.', 'vert'); ralSon(server, p, 'minecraft:item.shield.block', 1, 1) })
    if (par && par != q) ralEnLigne(server, par).forEach(p => atheriaHudAction(p, 'minecraft:armadillo_scute', 'L\'équipage n° ' + q.n + ' avait un blindage.', 'ambre'))
    return 'blindage'
  }
  var d = Math.max(20, Math.round(ticks * m.duree)), sec = Math.round(d / 20), texte = ''
  if (genre == 'creve') { e.creve = d; rmtsCrever(v, true); texte = 'Pneus crevés' }
  else if (genre == 'huile') { e.huile = d; texte = 'Flaque d\'huile' }
  else if (genre == 'sirene') { e.sirene = d; texte = 'La horde est sur la voiture' }
  else if (genre == 'fumee') texte = 'Fumigène'
  if (genre != 'fumee') e.immun = d + 60
  // effets voulus du rallye : ils passent la limite de atheria_vue_blessures.js
  VUE_LIBRE = true
  try {
  ralEnLigne(server, q).forEach((p, k) => {
    atheriaHudAction(p, 'minecraft:barrier', texte + (genre == 'fumee' ? '' : ' (' + sec + ' s)') + (par && par != q ? ', équipage n° ' + par.n : '') + '.', 'rouge')
    if (genre == 'fumee') p.potionEffects.add('minecraft:blindness', Math.max(30, d), 0, true, false)
    else if (genre == 'huile') { p.potionEffects.add('minecraft:nausea', d + 60, 0, true, false); ralSon(server, p, 'minecraft:block.honey_block.slide', 1, 0.7) }
    else if (genre == 'sirene') { p.potionEffects.add('minecraft:darkness', d + 20, 0, true, false); ralSon(server, p, 'minecraft:entity.zombie.ambient', 1, 0.7); ralSon(server, p, 'minecraft:event.raid.horn', 35, 1.2) }   // corne : Minecraft la joue à 1 % de sa force, 50 = à moitié
    else ralSon(server, p, 'minecraft:entity.firework_rocket.blast', 1, 0.6)
  })
  } finally { VUE_LIBRE = false }
  if (par && par != q && genre != 'fumee') ralEnLigne(server, par).forEach(p => { atheriaHudAction(p, 'minecraft:flint', 'Touché : équipage n° ' + q.n + '.', 'vert'); ralSon(server, p, 'minecraft:entity.arrow.hit_player', 0.8, 1) })
  return true
}

// ---------- lancer ----------
// Un piège barre une bonne partie de la route, en travers : on peut l'éviter par un côté, pas par hasard.
// dx, dz : sens de la route à cet endroit ; large, long : demi-largeur et demi-longueur de la zone qui déclenche.
function rbPiege(server, q, v, genre) {
  var cap = rmtsCap(v), x = v.position.x - cap.x * 5, z = v.position.z - cap.z * 5, t = ralTrace()
  var i = Math.max(0, q.idx - 4), y = t.y[q.idx]
  var pg = { k: RAL.prochainPiege = (RAL.prochainPiege || 0) + 1, genre: genre, x: x, y: y, z: z, i: i, dx: t.dx[i], dz: t.dz[i], n: q.n, arme: RAL.s + 2,
    fin: RAL.s + (genre == 'fumee' ? 12 : 90), coups: genre == 'huile' ? 2 : 1, large: genre == 'huile' ? 4 : 3.5, long_: genre == 'huile' ? 2.6 : 2.2 }
  if (!RAL.pieges) RAL.pieges = []
  RAL.pieges.push(pg)
  var lacet = (Math.atan2(-pg.dx, pg.dz) * 180 / Math.PI).toFixed(1)
  var tags = 'Rotation:[' + lacet + 'f,0f],Tags:["atheria_live","' + RAL.marque + '","ral_piege","ral_p_' + pg.k + '"]'
  var pre = 'execute in minecraft:overworld run summon minecraft:item_display ' + x.toFixed(2) + ' ' + (y + 0.08).toFixed(2) + ' ' + z.toFixed(2) + ' '
  if (genre == 'clous') server.runCommandSilent(pre + '{item:{id:"minecraft:iron_bars",count:1},Glowing:1b,glow_color_override:16729344,transformation:{scale:[7f,2.4f,0.6f],translation:[0f,0f,0f],left_rotation:[0.7071f,0f,0f,0.7071f],right_rotation:[0f,0f,0f,1f]},' + tags + '}')
  else if (genre == 'huile') server.runCommandSilent(pre + '{item:{id:"minecraft:black_carpet",count:1},Glowing:1b,glow_color_override:5592405,transformation:{scale:[8f,1f,5f],translation:[0f,0f,0f],left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f]},' + tags + '}')
  return pg
}

function rbRetirerPiege(server, pg) {
  server.runCommandSilent('execute in minecraft:overworld run kill @e[type=minecraft:item_display,tag=ral_p_' + pg.k + ']')
  pg.fin = 0
}

// la voiture visée par le regard du joueur, ou, pour le pilote, la plus proche devant lui
function rbCible(server, q, p, v) {
  var t = ralTrace(), mieux = null, score = -1
  var regard = p.getLookAngle(), pilote = q.membres[0] == p.username
  RAL.voitures.forEach(o => {
    if (o == q || o.retiree || o.abandon || o.fini) return
    var w = ralV(server, o)
    if (w == null) return
    var dx = w.position.x - v.position.x, dz = w.position.z - v.position.z, d = Math.sqrt(dx * dx + dz * dz)
    if (d > 80 || d < 0.5) return
    var s
    if (pilote) { if (o.idx <= q.idx) return; s = 1 - d / 200 }
    else { var hl = Math.sqrt(regard.x * regard.x + regard.z * regard.z) || 1; s = (regard.x * dx + regard.z * dz) / (hl * d); if (s < 0.93) return }
    if (s > score) { score = s; mieux = o }
  })
  return mieux
}

function rbTrait(server, a, b) {
  for (var k = 1; k <= 10; k++) {
    var f = k / 10
    server.runCommandSilent('execute in minecraft:overworld run particle minecraft:crit ' + (a.x + (b.x - a.x) * f).toFixed(1) + ' ' + (a.y + 1.2 + (b.y - a.y) * f).toFixed(1) + ' ' + (a.z + (b.z - a.z) * f).toFixed(1) + ' 0.05 0.05 0.05 0 3 force')
  }
}

function ralBonusUtiliser(p) {
  var server = p.server, q = ralDe(p.username)
  if (!q || RAL.phase != 'course' || q.fini || !q.stock.length) return false
  if (server.tickCount - (q.tLance || 0) < 8) return false
  var v = ralV(server, q)
  if (v == null || q.gel > 0) return false
  var type = q.stock[0], b = RBONUS.types[type], e = q.effets, dit = b.nom + ' lancé' + (type == 'clous' || type == 'sirene' ? 'e' : '') + '.'
  if (type == 'tir') {
    var cible = rbCible(server, q, p, v)
    if (!cible) { atheriaHudAction(p, b.objet, 'Personne dans le viseur : garde ton tir.', 'ambre'); return false }
    rbTrait(server, v.position, ralV(server, cible).position)
    rbToucher(server, cible, 'creve', 80, q)
    dit = 'Tir sur l\'équipage n° ' + cible.n + '.'
  } else if (type == 'sirene') {
    var tete = null
    RAL.voitures.forEach(o => { if (o != q && !o.retiree && !o.abandon && !o.fini && (tete == null || o.idx > tete.idx)) tete = o })
    if (!tete) { atheriaHudAction(p, b.objet, 'Personne d\'autre en course.', 'ambre'); return false }
    rbToucher(server, tete, 'sirene', 80, q)
    dit = 'Sirène : la horde vise l\'équipage n° ' + tete.n + '.'
  } else if (type == 'nitro') e.nitro = 60
  else if (type == 'cable') {
    var devant = null
    RAL.voitures.forEach(o => { if (o != q && !o.retiree && !o.abandon && !o.fini && o.idx > q.idx && o.idx - q.idx < 170 && (devant == null || o.idx < devant.idx)) devant = o })
    e.cable = devant ? 90 : 40
    e.cableN = devant ? devant.n : 0
    dit = devant ? 'Câble accroché à l\'équipage n° ' + devant.n + '.' : 'Personne à portée : le câble donne une courte poussée.'
  } else if (type == 'blindage') {
    e.bouclier = 240
    if (e.creve > 0) { e.creve = 0; rmtsCrever(v, false) }
    e.huile = 0; e.sirene = 0
    dit = 'Blindage en place pour 12 secondes.'
  } else if (type == 'clous') rbPiege(server, q, v, 'clous')
  else if (type == 'huile') rbPiege(server, q, v, 'huile')
  else if (type == 'fumigene') rbPiege(server, q, v, 'fumee')
  q.stock.shift()
  q.tLance = server.tickCount
  ralLots('bonus', server, q, { type: type, joueur: p })   // lot « décor » : la signature visuelle et sonore du bonus lancé
  ralEnLigne(server, q).forEach(o => { atheriaHudAction(o, b.objet, dit, ''); ralSon(server, o, type == 'nitro' || type == 'cable' ? 'minecraft:entity.blaze.shoot' : 'minecraft:item.crossbow.shoot', 0.8, 1) })
  rbMainsEquipage(server, q)
  return true
}

// ---------- chaque tick, pour chaque voiture en course ----------
// Renvoie la vitesse de pointe du moment. Les ralentissements l'emportent toujours sur les poussées.
function ralBonusVoiture(server, q, v, tick, plafond) {
  var e = q.effets, x = v.position.x, y = v.position.y, z = v.position.z
  if (e.nitro > 0) {
    e.nitro--; plafond += 9
    rmtsPousser(v, 14, plafond)
    if (tick % 2 == 0) { var cap = rmtsCap(v); server.runCommandSilent('execute in minecraft:overworld run particle minecraft:flame ' + (x - cap.x * 2.5).toFixed(1) + ' ' + (y + 0.5).toFixed(1) + ' ' + (z - cap.z * 2.5).toFixed(1) + ' 0.2 0.1 0.2 0.03 5 force') }
  }
  if (e.cable > 0) {
    e.cable--; plafond += 11
    rmtsPousser(v, 16, plafond)
    var o = e.cableN ? RAL.voitures.filter(c => c.n == e.cableN)[0] : null, w = o && !o.retiree ? ralV(server, o) : null
    if (w != null) {
      var dx = w.position.x - x, dz = w.position.z - z
      if (dx * dx + dz * dz < 100 || o.idx <= q.idx) e.cable = 0
      else if (tick % 3 == 0) rbTrait(server, v.position, w.position)
    }
  }
  if (e.creve > 0) {
    e.creve--; plafond = Math.min(plafond, 9)
    if (tick % 4 == 0) server.runCommandSilent('execute in minecraft:overworld run particle minecraft:smoke ' + x.toFixed(1) + ' ' + (y + 0.3).toFixed(1) + ' ' + z.toFixed(1) + ' 0.6 0.1 0.6 0.01 4 force')
    if (e.creve == 0) rmtsCrever(v, false)
  }
  if (e.huile > 0) { e.huile--; plafond = Math.min(plafond, 13) }
  if (e.sirene > 0) {
    e.sirene--; plafond = Math.min(plafond, 10)
    if (tick % 4 == 0) server.runCommandSilent('execute in minecraft:overworld run particle minecraft:sculk_soul ' + x.toFixed(1) + ' ' + (y + 1.5).toFixed(1) + ' ' + z.toFixed(1) + ' 0.8 0.5 0.8 0.02 3 force')
  }
  if (e.bouclier > 0) {
    e.bouclier--
    if (tick % 6 == 0) server.runCommandSilent('execute in minecraft:overworld run particle minecraft:end_rod ' + x.toFixed(1) + ' ' + (y + 1.2).toFixed(1) + ' ' + z.toFixed(1) + ' 1.2 0.6 1.2 0 4 force')
  }
  if (e.immun > 0) e.immun--
  if ((tick + q.n) % 2) return plafond
  // caisses basses sous les roues, caisses hautes dans le regard d'un occupant
  var caisses = rbCaisses(), m = RALLYE.modeles[q.modele], prises = q.prises || (q.prises = {})
  if (q.stock.length < m.stock) for (var k = 0; k < caisses.length; k++) {
    var c = caisses[k], cle = c.haut ? 'h' + c.k : c.i   // par équipage : 1 caisse basse par rangée, chaque caisse haute 1 fois
    if (c.i < q.idx - 12) continue
    if (c.i > q.idx + 16) break
    if (!c.pose || prises[cle]) continue
    var dx = c.x - x, dz = c.z - z, d2 = dx * dx + dz * dz
    if (!c.haut) { if (d2 < 6.8) { prises[cle] = rbPrendreCaisse(server, q, c, null); break } continue }
    if (d2 > 144) continue
    var pris = false
    q.membres.forEach(nom => {
      if (pris) return
      var p = ralJoueur(server, nom)
      if (!ralValide(p)) return
      var r = p.getLookAngle(), ex = c.x - p.x, ey = c.y + 0.4 - p.getEyeY(), ez = c.z - p.z, el = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1
      if ((r.x * ex + r.y * ey + r.z * ez) / el >= 0.92) pris = rbPrendreCaisse(server, q, c, nom)
    })
    if (pris) { prises[cle] = true; break }
  }
  // pièges posés sur la route
  var pieges = RAL.pieges
  if (pieges) for (var k = 0; k < pieges.length; k++) {
    var pg = pieges[k]
    if (pg.fin <= RAL.s || Math.abs(pg.i - q.idx) > 16) continue
    if (pg.vu && pg.vu[q.n]) continue   // un piège ne compte qu'une fois par voiture
    var dx = x - pg.x, dz = z - pg.z
    if (pg.genre == 'fumee') {
      // le nuage : la vue de l'équipage se bouche le temps de le traverser, pas celle de celui qui l'a lancé
      if (pg.n == q.n || dx * dx + dz * dz > 64) continue
      if (rbToucher(server, q, 'fumee', 50, RAL.voitures.filter(c => c.n == pg.n)[0])) { if (!pg.vu) pg.vu = {}; pg.vu[q.n] = 1 }
      continue
    }
    if (pg.n == q.n && RAL.s < pg.arme) continue
    if (Math.abs(dx * pg.dx + dz * pg.dz) > pg.long_ || Math.abs(dz * pg.dx - dx * pg.dz) > pg.large) continue
    // une voiture encore protégée d'un coup récent passe sans le déclencher : le piège reste pour la suivante
    if (rbToucher(server, q, pg.genre == 'huile' ? 'huile' : 'creve', pg.genre == 'huile' ? 60 : 80, RAL.voitures.filter(c => c.n == pg.n)[0])) {
      if (!pg.vu) pg.vu = {}
      pg.vu[q.n] = 1
      pg.coups--
      if (pg.coups <= 0) rbRetirerPiege(server, pg)
    }
  }
  return plafond
}

// ---------- chaque seconde ----------
function ralBonusSeconde(server, s) {
  var caisses = rbCaisses(), level = server.overworld(), t = ralTrace()
  RAL.voitures.forEach(q => {
    if (q.retiree || q.abandon) return
    var m = RALLYE.modeles[q.modele]
    if (!q.fini) {
      // les caisses sont posées devant la voiture qui approche, quand leur chunk est chargé
      for (var k = 0; k < caisses.length; k++) {
        var c = caisses[k]
        if (c.i < q.idx - 10) continue
        if (c.i > q.idx + 170) break
        if (!c.pose && s >= c.t && level.isLoaded(new ATHERIA_BP(Math.floor(c.x), Math.floor(c.y), Math.floor(c.z)))) rbPoserCaisse(server, c)
      }
      // l'atout de la Citadel : un bonus offert à intervalle régulier. Compté en ticks depuis le départ : avec les secondes
      // de la soirée (qui suivent l'horloge), une seconde sautée faisait perdre le bonus
      var dons = m.don ? Math.floor((server.tickCount - RAL.tickDepart) / 20 / m.don) : 0
      if (dons > (q.dons || 0)) { q.dons = dons; if (q.stock.length < m.stock) rbDonner(server, q, rbTirage(q, false), null) }
      // les pneus ne restent jamais à plat hors d'un effet (balle perdue, choc)
      if (!(q.effets.creve > 0)) { var v = ralV(server, q); if (v != null) rmtsCrever(v, false) }
    }
    rbMainsEquipage(server, q)
  })
  // pièges : durée de vie, nuages de fumée
  if (RAL.pieges) {
    RAL.pieges.forEach(pg => {
      if (pg.fin && pg.fin <= s) { rbRetirerPiege(server, pg); return }
      if (pg.genre != 'fumee' || !pg.fin) return
      server.runCommandSilent('execute in minecraft:overworld run particle minecraft:campfire_signal_smoke ' + pg.x.toFixed(1) + ' ' + (pg.y + 1.5) + ' ' + pg.z.toFixed(1) + ' 3.5 1.2 3.5 0.01 60 force')
      server.runCommandSilent('execute in minecraft:overworld run particle minecraft:large_smoke ' + pg.x.toFixed(1) + ' ' + (pg.y + 1) + ' ' + pg.z.toFixed(1) + ' 3.5 1 3.5 0.01 80 force')
    })
    RAL.pieges = RAL.pieges.filter(pg => pg.fin > s)
  }
}

function ralBonusDebut(server) {
  RAL_B.caisses = null
  RAL.pieges = []
}

function ralBonusFin(server) {
  RAL_B.caisses = null
  server.runCommandSilent('execute in minecraft:overworld run kill @e[type=minecraft:item_display,tag=ral_caisse]')
  server.runCommandSilent('execute in minecraft:overworld run kill @e[type=minecraft:item_display,tag=ral_piege]')
  server.runCommandSilent('kill @e[type=minecraft:item,nbt={Item:{components:{"minecraft:custom_data":{atheria_rallye:1b}}}}]')
}

// ---------- la main du joueur ----------
ItemEvents.rightClicked(event => {
  var p = event.player
  if (p == null || !rbEstBonus(event.item)) return
  if (!ralBonusUtiliser(p) && !ralDe(p.username)) ralBonusNettoyer(p)   // objet de bonus resté hors d'une course : retiré
})

// la touche jeter lance aussi le bonus ; l'objet jeté ne reste jamais au sol
ItemEvents.dropped(event => {
  var p = event.player
  if (p == null || !rbEstBonus(event.item)) return
  try { event.itemEntity.discard() } catch (e) { }
  p.server.scheduleInTicks(1, () => p.server.runCommandSilent('kill @e[type=minecraft:item,nbt={Item:{components:{"minecraft:custom_data":{atheria_rallye:1b}}}}]'))
  ralBonusUtiliser(p)
})

// essais : /rallye essai bonus donner <n°> <type> | lancer <joueur> | toucher <n°> <genre> | caisses | regard <joueur>
function ralBonusEssai(server, a) {
  var parN = n => RAL.voitures.filter(q => q.n == +n)[0]
  if (a[1] == 'donner') { var q = parN(a[2]); return q ? 'donné : ' + rbDonner(server, q, a[3], null) + ' réserve ' + q.stock.join('+') : 'voiture inconnue' }
  if (a[1] == 'lancer') { var p = ralJoueur(server, a[2]); return p ? 'lancé : ' + ralBonusUtiliser(p) : 'joueur inconnu' }
  if (a[1] == 'toucher') { var q2 = parN(a[2]); return q2 ? 'touché : ' + rbToucher(server, q2, a[3], 80, null) + ' effets ' + JSON.stringify(q2.effets) : 'voiture inconnue' }
  if (a[1] == 'caisses') { var l = rbCaisses(); return l.length + ' caisses, ' + l.filter(c => c.pose).length + ' posées, ' + l.filter(c => c.haut).length + ' hautes ; pièges ' + (RAL.pieges || []).length }
  if (a[1] == 'main') { var p2 = ralJoueur(server, a[2]); if (!p2) return 'joueur inconnu'; var pile = p2.getInventory().getItem(RBONUS.case_); return 'case 8 : ' + pile + ' bonus ' + rbEstBonus(pile) }
  return 'bonus : donner, lancer, toucher, caisses, main'
}
