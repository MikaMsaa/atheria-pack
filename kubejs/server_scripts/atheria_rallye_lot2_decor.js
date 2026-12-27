// Atheria - rallye, lot 2 « décor et bonus » : la signature visuelle et sonore de chaque bonus (qui lance, quoi, sur qui),
// les chocs et les pièges rendus visibles, et les virages les plus serrés annoncés par des panneaux à chevron et des torches.
// Rien n'est écrit sur la carte : des particules, des sons, et des entités d'affichage sans collision, marquées
// « atheria_live » + la marque de la soirée + « ral_decor ». Elles partent à « fin », et celles qu'une coupure aurait laissées
// dans un chunk déchargé ne reviennent pas (atheria_live.js les refuse à leur chargement, une fois la soirée finie).
// État : RAL.decor (données simples, repris après un /reload). Les références Java restent dans RLD, jamais dans RAL.
// Coût : une voiture sans effet ne coûte que quelques lectures ; une position de voiture est lue une fois par tick au plus.

var RL_DECOR = {
  virMax: 10,           // virages annoncés au plus : les 10 plus serrés des 9,3 km (de 80 à 143 degrés)
  virAngle: 70,         // changement de cap, en degrés, sur 30 points du tracé (35 blocs) pour qu'un virage compte
  parVirage: 4,         // panneaux par virage, 6 entités chacun : 240 entités d'affichage au plus sur tout le parcours
  pas: [-9, -3, 3, 9],  // place de chaque panneau le long du virage, en points du tracé autour du sommet
  chocPerte: 2,         // perte de vitesse en 1 tick (blocs par seconde) qui fait des étincelles : 4 g, jamais un freinage
  sireneTicks: 80,      // durée du gyrophare sur la voiture qui a lancé la sirène
  avance: 2             // ticks d'avance donnés aux entités suivies (bulle, gyrophare, câble) : le client les affiche avec ce retard
}
// RLD : cache du script (refait à chaque chargement). ent : entités suivies, par clé ; c : dernier état vu de chaque voiture.
var RLD = { c: {}, ent: {}, nEnt: 0, panne: 0, coul: {}, epoque: 'ral_de' + (Date.now() % 100000000), balaye: 0, tick: 0 }

function rldEtat() { return RAL.decor || (RAL.decor = { vp: {}, vc: -1, vn: 0, sir: {}, vir: null }) }
function rldCmd(server, c) { server.runCommandSilent('execute in minecraft:overworld run ' + c) }
function rldPart(server, part, x, y, z, dx, dy, dz, vit, n) {
  server.runCommandSilent('execute in minecraft:overworld run particle ' + part + ' ' + x.toFixed(2) + ' ' + y.toFixed(2) + ' ' + z.toFixed(2) + ' ' + dx + ' ' + dy + ' ' + dz + ' ' + vit + ' ' + n + ' force')
}
// un son entendu par tous ceux qui sont autour (pilotes, équipiers, public), pas seulement par l'équipage
function rldSon(server, son, p, volume, hauteur) {
  server.runCommandSilent('execute in minecraft:overworld positioned ' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ' ' + p.z.toFixed(1) + ' run playsound ' + son +
    ' master @a[distance=..' + Math.round(16 * Math.max(1, volume)) + '] ~ ~ ~ ' + volume + ' ' + hauteur)
}
function rldPoussiere(r, v, b, taille) { return 'minecraft:dust{color:[' + r.toFixed(2) + ',' + v.toFixed(2) + ',' + b.toFixed(2) + '],scale:' + taille + '}' }
// la couleur de l'équipage (celle de son halo et de son étiquette) : [particule, entier RVB]
function rldCouleur(q) {
  var k = RLD.coul[q.n]
  if (k) return k
  var c = 0xF2F2F2
  try { if (typeof rspCouleurEquipage === 'function') c = rspCouleurEquipage(q)[1] } catch (e) { }
  k = RLD.coul[q.n] = [rldPoussiere(((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, 2.5), c]
  return k
}
function rldVu(q) {
  var c = RLD.c[q.n], e = q.effets
  if (!c) c = RLD.c[q.n] = { vit: q.vitAv || 0, cr: e.creve > 0, hu: e.huile > 0, si: e.sirene > 0, bo: e.bouclier || 0, choc: 0, boost: 0, pt: -1, p: null, lac: null,
    vx: 0, vy: 0, vz: 0, kb: 'b' + q.n, kk: 'k' + q.n, kg: 'g' + q.n, kh: 'h' + q.n }
  return c
}
// position de la voiture, lue une fois par tick au plus
function rldPos(server, q) {
  var c = rldVu(q)
  if (c.pt == RLD.tick) return c.p
  var v = ralV(server, q), dt = RLD.tick - c.pt, a = c.p
  c.pt = RLD.tick
  if (v == null) { c.p = null; return null }
  var pos = v.position, p = { x: pos.x, y: pos.y, z: pos.z }
  // déplacement par tick d'après la lecture d'avant, si elle est récente (jamais après une remise en piste : 3 blocs par tick au plus)
  c.vx = 0; c.vy = 0; c.vz = 0
  if (a && dt > 0 && dt <= 4) {
    var vx = (p.x - a.x) / dt, vy = (p.y - a.y) / dt, vz = (p.z - a.z) / dt
    if (vx * vx + vz * vz < 9 && vy * vy < 4) { c.vx = vx; c.vy = vy; c.vz = vz }
  }
  c.p = p
  return p
}
function rldEquipage(n) { for (var k = 0; k < RAL.voitures.length; k++) if (RAL.voitures[k].n == n) return RAL.voitures[k]; return null }

// ---------- entités suivies (bulle, gyrophare, câble) ----------
// Créées par l'API : on garde la référence, et les déplacer coûte un seul appel. Elles portent l'époque de ce chargement
// du script : après un /reload ou une relance, celles d'avant sont retirées (balayage) et refaites d'après l'état.
function rldFxCreer(server, cle, x, y, z, nbt) {
  rldFxOter(cle)
  if (RLD.panne >= 3) return null   // 3 échecs : plus d'entité suivie jusqu'au prochain chargement (particules et sons restent)
  var m = null
  try {
    m = server.overworld().createEntity('minecraft:block_display')
    if (!m) { RLD.panne++; return null }
    m.setPos(x, y, z)
    m.addTag('atheria_live'); m.addTag(RAL.marque); m.addTag('ral_decor'); m.addTag('ral_dfx'); m.addTag(RLD.epoque)
    m.spawn()
    var f = { m: m, id: '' + m.getStringUuid() }
    server.runCommandSilent('data merge entity ' + f.id + ' {' + nbt + ',brightness:{sky:15,block:15},view_range:3f,teleport_duration:2}')
    RLD.ent[cle] = f; RLD.nEnt++
    return f
  } catch (e) {
    RLD.panne++
    try { if (m) m.discard() } catch (e2) { }
    console.error('[Atheria rallye] décor, entité suivie : ' + e)
    return null
  }
}
function rldFxOter(cle) {
  var f = RLD.ent[cle]
  if (!f) return
  try { f.m.discard() } catch (e) { }
  delete RLD.ent[cle]; RLD.nEnt--
}
function rldOterVoiture(n) {
  rldFxOter('b' + n); rldFxOter('k' + n); rldFxOter('g' + n); rldFxOter('h' + n)
  if (RAL.decor && RAL.decor.sir[n]) delete RAL.decor.sir[n]
}
function rldToutOter() { Object.keys(RLD.ent).forEach(rldFxOter) }
function rldBloc(bloc, ech, dec, plus) {
  return 'block_state:{Name:"' + bloc + '"},' + (plus || '') + 'transformation:{scale:[' + ech[0] + 'f,' + ech[1] + 'f,' + ech[2] + 'f],translation:[' + dec[0] + 'f,' + dec[1] + 'f,' + dec[2] + 'f],left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f]}'
}

// ---------- le lancer : qui, quoi, sur qui ----------
// Appelé par atheria_rallye_bonus.js quand un bonus vient de partir. info : { type, joueur }. L'équipage visé est retrouvé
// ici par les mêmes règles que le bonus (ses variables ne sortent pas de leur bloc : ce moteur de script les y enferme).
function rldLance(server, q, info) {
  if (!RAL.on || !info) return
  var D = rldEtat(), type = info.type, o = null, a = rldPos(server, q)
  if (!a) return
  if (type == 'cable') o = q.effets.cableN ? rldEquipage(q.effets.cableN) : null
  else if (type == 'sirene') RAL.voitures.forEach(k => { if (k != q && !k.retiree && !k.abandon && !k.fini && (o == null || k.idx > o.idx)) o = k })
  else if (type == 'tir' && info.joueur && typeof rbCible === 'function') { var vq = ralV(server, q); if (vq != null) o = rbCible(server, q, info.joueur, vq) }
  var t = ralTrace(), i = Math.min(t.n - 1, q.idx), col = rldCouleur(q), b = o ? rldPos(server, o) : null
  // qui lance : un nuage à la couleur de l'équipage au-dessus de sa voiture ; sur qui : le même nuage sur la voiture visée
  rldPart(server, col[0], a.x, a.y + 2.4, a.z, 0.5, 0.25, 0.5, 0, 14)
  if (b) rldPart(server, col[0], b.x, b.y + 2.4, b.z, 0.5, 0.25, 0.5, 0, 14)
  if (type == 'nitro') {
    var rx = a.x - t.dx[i] * 3, rz = a.z - t.dz[i] * 3
    rldPart(server, 'minecraft:sonic_boom', rx, a.y + 1, rz, 0, 0, 0, 0, 1)
    rldPart(server, 'minecraft:soul_fire_flame', rx, a.y + 0.6, rz, 0.3, 0.2, 0.3, 0.12, 40)
    rldSon(server, 'minecraft:entity.generic.explode', a, 1, 1.7)
    rldSon(server, 'minecraft:item.firecharge.use', a, 2, 0.7)
  } else if (type == 'blindage') {
    rldPart(server, 'minecraft:end_rod', a.x, a.y + 1.2, a.z, 1.4, 0.9, 1.4, 0.04, 30)
    rldSon(server, 'minecraft:block.beacon.activate', a, 2, 1.7)
    rldSon(server, 'minecraft:item.armor.equip_netherite', a, 2, 0.8)
  } else if (type == 'sirene') {
    D.sir[q.n] = { r: RL_DECOR.sireneTicks, c: o ? o.n : 0 }
    rldPart(server, rldPoussiere(1, 0.1, 0.1, 3), a.x, a.y + 2, a.z, 1, 0.4, 1, 0, 10)
    rldPart(server, rldPoussiere(0.1, 0.3, 1, 3), a.x, a.y + 2, a.z, 1, 0.4, 1, 0, 10)
    if (b) {
      rldPart(server, rldPoussiere(0.9, 0.05, 0.05, 3.5), b.x, b.y + 1.5, b.z, 1.6, 0.8, 1.6, 0, 24)
      rldPart(server, 'minecraft:angry_villager', b.x, b.y + 2.2, b.z, 0.8, 0.3, 0.8, 0, 6)
      rldSon(server, 'minecraft:event.raid.horn', b, 300, 1.2)   // corne : Minecraft la joue à 1 % de sa force, 50 = à moitié
    }
  } else if (type == 'tir') {
    rldPart(server, 'minecraft:flash', a.x, a.y + 1.4, a.z, 0, 0, 0, 0, 1)
    rldSon(server, 'minecraft:entity.generic.explode', a, 1.5, 2)
    if (b) {
      // la trace du tir, à la couleur de celui qui tire
      for (var k = 1; k <= 6; k++) rldPart(server, col[0], a.x + (b.x - a.x) * k / 7, a.y + 1.4 + (b.y - a.y) * k / 7, a.z + (b.z - a.z) * k / 7, 0.05, 0.05, 0.05, 0, 2)
      rldPart(server, 'minecraft:explosion', b.x, b.y + 1, b.z, 0.3, 0.2, 0.3, 0, 2)
      rldPart(server, 'minecraft:lava', b.x, b.y + 0.8, b.z, 0.4, 0.2, 0.4, 0, 8)
      rldSon(server, 'minecraft:entity.firework_rocket.blast', b, 2, 0.6)
    }
  } else if (type == 'cable') {
    rldSon(server, 'minecraft:entity.fishing_bobber.throw', a, 2, 0.6)
    if (b) {
      rldPart(server, 'minecraft:crit', b.x, b.y + 0.9, b.z, 0.5, 0.3, 0.5, 0.2, 16)
      rldSon(server, 'minecraft:block.chain.place', b, 2, 1.2)
    } else rldPart(server, 'minecraft:cloud', a.x - t.dx[i] * 3, a.y + 0.6, a.z - t.dz[i] * 3, 0.3, 0.2, 0.3, 0.08, 14)
  } else {
    // les 3 pièges : posés derrière la voiture (le dernier de RAL.pieges est celui qui vient d'être posé)
    var pg = RAL.pieges && RAL.pieges.length ? RAL.pieges[RAL.pieges.length - 1] : null
    if (!pg || pg.n != q.n) return
    var lx = Math.abs(pg.dz) * 3 + 0.4, lz = Math.abs(pg.dx) * 3 + 0.4, c = { x: pg.x, y: pg.y, z: pg.z }
    if (type == 'clous') {
      rldPart(server, 'minecraft:crit', pg.x, pg.y + 0.5, pg.z, lx, 0.2, lz, 0.25, 30)
      rldPart(server, 'minecraft:electric_spark', pg.x, pg.y + 0.4, pg.z, lx, 0.1, lz, 0.6, 14)
      rldSon(server, 'minecraft:block.chain.place', c, 2, 0.7)
      rldSon(server, 'minecraft:block.anvil.place', c, 1, 1.8)
    } else if (type == 'huile') {
      rldPart(server, 'minecraft:squid_ink', pg.x, pg.y + 0.3, pg.z, lx, 0.1, lz, 0.03, 26)
      rldSon(server, 'minecraft:item.bucket.empty', c, 2, 0.7)
      rldSon(server, 'minecraft:block.honey_block.place', c, 2, 0.6)
    } else if (type == 'fumigene') {
      rldPart(server, 'minecraft:poof', pg.x, pg.y + 1, pg.z, 1.5, 0.6, 1.5, 0.12, 40)
      rldPart(server, rldPoussiere(0.62, 0.62, 0.62, 4), pg.x, pg.y + 1.4, pg.z, 3, 1.2, 3, 0, 40)
      rldSon(server, 'minecraft:block.fire.extinguish', c, 2, 0.6)
    }
  }
}

// ---------- chaque seconde et par piège : l'huile brille, les clous luisent, la fumée est épaisse ----------
function rldPiege(server, pg, s) {
  var lx = Math.abs(pg.dz) * 3 + 0.5, lz = Math.abs(pg.dx) * 3 + 0.5
  if (pg.genre == 'huile') {
    if (s % 2) rldPart(server, 'minecraft:dust_color_transition{from_color:[0.60,0.30,0.90],to_color:[0.10,0.90,0.70],scale:1.4}', pg.x, pg.y + 0.3, pg.z, lx, 0.05, lz, 0, 8)
    else rldPart(server, 'minecraft:end_rod', pg.x, pg.y + 0.35, pg.z, lx, 0.05, lz, 0, 3)
  } else if (pg.genre == 'clous') {
    rldPart(server, s % 2 ? 'minecraft:electric_spark' : 'minecraft:crit', pg.x, pg.y + 0.5, pg.z, lx, 0.15, lz, 0, 4)
  } else if (pg.genre == 'fumee') {
    rldPart(server, rldPoussiere(0.60, 0.60, 0.60, 4), pg.x, pg.y + 1.3, pg.z, 3.2, 1.2, 3.2, 0, 36)
    rldPart(server, 'minecraft:campfire_cosy_smoke', pg.x, pg.y + 0.6, pg.z, 3, 0.5, 3, 0.01, 14)
  }
}

// ---------- ce que subit une voiture ----------
function rldSubi(server, q, genre) {
  var p = rldPos(server, q)
  if (!p) return
  if (genre == 'creve') {
    rldPart(server, 'minecraft:electric_spark', p.x, p.y + 0.3, p.z, 0.9, 0.15, 0.9, 0.8, 26)
    rldSon(server, 'minecraft:entity.item.break', p, 2, 0.6)
  } else if (genre == 'huile') {
    rldPart(server, 'minecraft:squid_ink', p.x, p.y + 0.4, p.z, 1, 0.2, 1, 0.06, 18)
    rldSon(server, 'minecraft:entity.slime.squish', p, 2, 0.6)
  } else if (genre == 'sirene') {
    rldPart(server, rldPoussiere(0.9, 0.05, 0.05, 3.5), p.x, p.y + 1.5, p.z, 1.6, 0.8, 1.6, 0, 18)
  }
}
function rldChoc(server, q, perte) {
  var p = rldPos(server, q)
  if (!p) return
  var fort = perte >= 8
  rldPart(server, 'minecraft:electric_spark', p.x, p.y + 0.6, p.z, 0.9, 0.4, 0.9, 1, fort ? 40 : 18)
  rldPart(server, 'minecraft:crit', p.x, p.y + 0.6, p.z, 0.7, 0.3, 0.7, 0.5, fort ? 16 : 8)
  rldSon(server, fort ? 'minecraft:entity.zombie.attack_iron_door' : 'minecraft:block.anvil.land', p, fort ? 2 : 1.5, fort ? 0.7 : 1.7)
}
function rldBlindageFin(server, q, casse) {
  var p = rldPos(server, q)
  rldFxOter('b' + q.n)
  if (!p) return
  if (casse) {
    rldPart(server, 'minecraft:block{block_state:"minecraft:light_blue_stained_glass"}', p.x, p.y + 1.2, p.z, 1.4, 0.9, 1.4, 0.3, 60)
    rldPart(server, 'minecraft:flash', p.x, p.y + 1.4, p.z, 0, 0, 0, 0, 1)
    rldSon(server, 'minecraft:block.glass.break', p, 2, 0.8)
  } else {
    rldPart(server, 'minecraft:poof', p.x, p.y + 1.2, p.z, 1.2, 0.7, 1.2, 0.02, 10)
    rldSon(server, 'minecraft:block.beacon.deactivate', p, 1.5, 1.7)
  }
}

// ---------- entretenus à chaque tick ----------
function rldLacet(t, q) { var i = Math.min(t.n - 1, q.idx); return Math.round(Math.atan2(-t.dx[i], t.dz[i]) * 180 / Math.PI) }
// le blindage : une bulle de verre bleu qui suit la voiture, tournée dans le sens où elle va
function rldBulle(server, q, c, t, tick) {
  var f = RLD.ent[c.kb], p = rldPos(server, q)
  if (!p) return
  if (!f) {
    rldFxCreer(server, c.kb, p.x, p.y + 0.1, p.z, 'Rotation:[' + rldLacet(t, q) + 'f,0f],' + rldBloc('minecraft:light_blue_stained_glass', [3.6, 2.5, 6], [-1.8, 0, -3]))
    return
  }
  var A = RL_DECOR.avance, lac = c.vx * c.vx + c.vz * c.vz > 0.04 ? Math.atan2(-c.vx, c.vz) * 180 / Math.PI : rldLacet(t, q)
  f.m.setPositionAndRotation(p.x + c.vx * A, p.y + 0.1 + c.vy * A, p.z + c.vz * A, lac, 0)
}
// le câble : une barre tendue de la voiture qui tire à celle qui est tirée, cernée à la couleur de l'équipage qui l'a lancé
function rldCable(server, q, c, tick) {
  var o = rldEquipage(q.effets.cableN)
  if (!o || o.retiree || o.abandon) { rldFxOter(c.kk); return }
  var f = RLD.ent[c.kk]
  if (f && (tick + q.n) % 3) return
  var a = rldPos(server, q), b = rldPos(server, o)
  if (!a || !b) { rldFxOter(c.kk); return }
  var A = RL_DECOR.avance, co = rldVu(o), ax = a.x + c.vx * A, az = a.z + c.vz * A
  var dx = b.x + co.vx * A - ax, dy = b.y - a.y, dz = b.z + co.vz * A - az, h = Math.sqrt(dx * dx + dz * dz), l = Math.sqrt(h * h + dy * dy)
  if (l < 3 || l > 220) { rldFxOter(c.kk); return }
  var lacet = Math.atan2(-dx, dz) * 180 / Math.PI, tang = -Math.atan2(dy, h) * 180 / Math.PI
  var forme = 'transformation:{scale:[0.16f,0.16f,' + l.toFixed(2) + 'f],translation:[-0.08f,0f,0f],left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f]}'
  if (!f) {
    rldFxCreer(server, c.kk, ax, a.y + 0.9, az, 'Rotation:[' + lacet.toFixed(1) + 'f,' + tang.toFixed(1) + 'f],block_state:{Name:"minecraft:iron_block"},Glowing:1b,glow_color_override:' + rldCouleur(q)[1] + ',' + forme)
    return
  }
  f.m.setPositionAndRotation(ax, a.y + 0.9, az, lacet, tang)
  server.runCommandSilent('data merge entity ' + f.id + ' {' + forme + ',start_interpolation:0,interpolation_duration:3}')
}
// la sirène : un gyrophare rouge et bleu sur le toit de celui qui l'a lancée, et ses 2 tons pour tous ceux qui sont autour
function rldGyro(server, q, c, g, t, tick) {
  g.r--
  if (g.r <= 0) { delete RAL.decor.sir[q.n]; rldFxOter(c.kg); rldFxOter(c.kh); return }
  var p = rldPos(server, q)
  if (!p) return
  var i = Math.min(t.n - 1, q.idx), lx = -t.dz[i] * 0.3, lz = t.dx[i] * 0.3, h = p.y + (q.modele == 'rangerover' ? 2.05 : 1.45)
  var fa = RLD.ent[c.kg], fb = RLD.ent[c.kh]
  if (!fa || !fb) {
    rldFxCreer(server, c.kg, p.x + lx, h, p.z + lz, rldBloc('minecraft:redstone_block', [0.36, 0.3, 0.36], [-0.18, 0, -0.18], 'Glowing:1b,glow_color_override:16711680,'))
    rldFxCreer(server, c.kh, p.x - lx, h, p.z - lz, rldBloc('minecraft:lapis_block', [0.36, 0.3, 0.36], [-0.18, 0, -0.18], 'Glowing:1b,glow_color_override:2254591,'))
    return
  }
  var ax = p.x + c.vx * RL_DECOR.avance, az = p.z + c.vz * RL_DECOR.avance
  fa.m.setPos(ax + lx, h, az + lz); fb.m.setPos(ax - lx, h, az - lz)
  if (g.r % 4 == 0) {
    var rouge = (g.r >> 2) % 2 == 0
    rldPart(server, rouge ? rldPoussiere(1, 0.08, 0.08, 3) : rldPoussiere(0.1, 0.3, 1, 3), p.x + (rouge ? lx : -lx), h + 0.5, p.z + (rouge ? lz : -lz), 0.15, 0.1, 0.15, 0, 3)
  }
  if (g.r % 6 == 0) rldSon(server, 'minecraft:block.note_block.bit', p, 2, (g.r / 6) % 2 ? 1.19 : 0.89)
}

function rldTick(server, tick) {
  if (!RAL.on) return
  var D = rldEtat()
  RLD.tick = tick
  // entités suivies d'un chargement précédent du script (après un /reload ou une relance) : retirées, puis refaites d'après l'état
  if (!RLD.balaye || tick - RLD.balaye >= 100) { RLD.balaye = tick; rldCmd(server, 'kill @e[type=minecraft:block_display,tag=ral_dfx,tag=!' + RLD.epoque + ']') }
  if (RAL.phase != 'course') { if (RLD.nEnt > 0) rldToutOter(); return }
  var t = ralTrace(), L = RAL.voitures
  for (var n = 0; n < L.length; n++) {
    var q = L[n]
    if (q.retiree || q.abandon || q.fini) { if (RLD.nEnt > 0 || D.sir[q.n]) rldOterVoiture(q.n); continue }
    var e = q.effets, c = RLD.c[q.n] || rldVu(q), vit = q.vitAv || 0
    // les chocs : une perte de vitesse brutale (mur, autre voiture, piège) fait des étincelles et un bruit de tôle
    if (q.gel > 0) c.vit = 0   // remise en piste : la vitesse d'avant ne compte plus
    if (c.boost > 0) c.boost--
    if (e.nitro > 0 || e.cable > 0) c.boost = 20
    if (c.choc > 0) c.choc--
    else if (c.vit >= 8 && c.vit - vit >= RL_DECOR.chocPerte && !c.boost && !(q.gel > 0) && (e.creve > 0 || e.huile > 0 || !(e.sirene > 0))) { c.choc = 30; rldChoc(server, q, c.vit - vit) }
    c.vit = vit
    var cr = e.creve > 0, hu = e.huile > 0, si = e.sirene > 0, bo = e.bouclier || 0
    if (cr && !c.cr) rldSubi(server, q, 'creve')
    if (hu && !c.hu) rldSubi(server, q, 'huile')
    if (si && !c.si) rldSubi(server, q, 'sirene')
    if (c.bo > 0 && bo == 0) rldBlindageFin(server, q, c.bo > 1)   // tombé d'un coup : il vient d'arrêter une attaque
    c.cr = cr; c.hu = hu; c.si = si; c.bo = bo
    var g = D.sir[q.n]
    if (!cr && !hu && !si && !bo && !g && !(e.nitro > 0) && !(e.cable > 0)) {
      if (RLD.nEnt > 0) { rldFxOter(c.kb); rldFxOter(c.kk); rldFxOter(c.kg); rldFxOter(c.kh) }
      continue
    }
    var par = tick + q.n
    // ralentie par un piège : fumée noire tant que ça dure ; pneus crevés : les jantes font des étincelles
    if ((cr || hu) && par % 4 == 0) {
      var p = rldPos(server, q)
      if (p) {
        if (par % 8 == 0) rldPart(server, 'minecraft:squid_ink', p.x, p.y + 1.1, p.z, 0.4, 0.3, 0.4, 0.02, 3)
        else rldPart(server, 'minecraft:large_smoke', p.x, p.y + 1.1, p.z, 0.5, 0.3, 0.5, 0.02, 4)
      }
    }
    if (cr && par % 8 == 2) { var p = rldPos(server, q); if (p) rldPart(server, 'minecraft:electric_spark', p.x, p.y + 0.2, p.z, 0.8, 0.05, 0.8, 0.4, 4) }
    if (si && par % 4 == 1) { var p = rldPos(server, q); if (p) rldPart(server, rldPoussiere(0.85, 0.05, 0.05, 2.5), p.x, p.y + 1.6, p.z, 1.1, 0.5, 1.1, 0, 4) }
    // nitro : flammes bleues derrière la voiture
    if (e.nitro > 0 && par % 3 == 0) {
      var p = rldPos(server, q), i = Math.min(t.n - 1, q.idx)
      if (p) rldPart(server, 'minecraft:soul_fire_flame', p.x - t.dx[i] * 2.6, p.y + 0.5, p.z - t.dz[i] * 2.6, 0.2, 0.12, 0.2, 0.05, 6)
    }
    if (bo > 0) rldBulle(server, q, c, t, tick)
    else if (RLD.ent[c.kb]) rldFxOter(c.kb)
    if (e.cable > 0 && e.cableN) rldCable(server, q, c, tick)
    else if (RLD.ent[c.kk]) rldFxOter(c.kk)
    if (g) rldGyro(server, q, c, g, t, tick)
  }
  // les pièges posés : un par tick au plus, chacun une fois par seconde
  var P = RAL.pieges
  if (P && P.length) for (var k = 0; k < P.length; k++) { var pg = P[k]; if (pg.fin > RAL.s && (tick + pg.k * 3) % 20 == 0) rldPiege(server, pg, Math.floor(tick / 20)) }
  if (tick % 5 == 0) rldVirTick(server, D, tick)
}

// ---------- les virages serrés ----------
// Les « virMax » plus serrés du tracé, calculés une fois : { i : sommet, ang : degrés, cote : côté extérieur (+1 à droite) }.
function rldVirages() {
  var D = rldEtat()
  if (D.vir) return D.vir
  var t = ralTrace(), F = 15, cand = [], pris = [], seuil = Math.cos(RL_DECOR.virAngle * Math.PI / 180)
  for (var i = RALLYE.grilleIdx + RALLYE.grillePas * 7 + 60; i < t.arrivee - 120; i++) {
    var a = i - F, b = i + F, c = t.dx[a] * t.dx[b] + t.dz[a] * t.dz[b]
    if (c > seuil) continue
    // à droite du sens de marche : (-dz, dx). Le virage tourne à droite si le nouveau cap penche de ce côté : l'extérieur est à gauche.
    cand.push({ i: i, ang: Math.round(Math.acos(Math.max(-1, c)) * 180 / Math.PI), cote: t.dx[a] * t.dz[b] - t.dz[a] * t.dx[b] > 0 ? -1 : 1 })
  }
  cand.sort((p, q) => q.ang - p.ang || p.i - q.i)
  cand.forEach(c => { if (pris.length < RL_DECOR.virMax && !pris.some(p => Math.abs(p.i - c.i) < 150)) pris.push(c) })
  pris.sort((p, q) => p.i - q.i)
  D.vir = pris
  return pris
}
// les entités n'y sont posées que là où elles vivent (chunk actif) : un chunk seulement chargé en bordure les cacherait
function rldActif(level, x, y, z) {
  var pos = new ATHERIA_BP(Math.floor(x), Math.floor(y), Math.floor(z))
  try { return level.isPositionEntityTicking(pos) } catch (e) { return level.isLoaded(pos) }
}
function rldPlein(level, x, y, z) {
  var pos = new ATHERIA_BP(Math.floor(x), Math.floor(y), Math.floor(z)), st = level.getBlockState(pos)
  if (st.isAir()) return false
  if (!st.getFluidState().isEmpty()) return true
  return !st.getCollisionShape(level, pos).isEmpty()
}
// le sol où planter un panneau : plein dessous (pas de l'eau), libre sur 3 blocs de haut, à 2 blocs au plus de la hauteur de la route
function rldSol(level, x, z, y) {
  var essais = [0, 1, -1, 2, -2]
  for (var k = 0; k < essais.length; k++) {
    var yy = Math.floor(y) + essais[k]
    if (rldPlein(level, x, yy - 1, z) && !rldPlein(level, x, yy, z) && !rldPlein(level, x, yy + 1, z) && !rldPlein(level, x, yy + 2, z) &&
      level.getBlockState(new ATHERIA_BP(Math.floor(x), yy - 1, Math.floor(z))).getFluidState().isEmpty()) return yy
  }
  return null
}
// dans un passage ouvert par le rallye (ou la pelouse du podium), à 3 blocs près : on n'y pose rien
function rldDansPassage(x, z) {
  for (var k = 0; k < RALLYE.ouvertures.length; k++) { var o = RALLYE.ouvertures[k]; if (x >= o[0] - 3 && x <= o[3] + 4 && z >= o[2] - 3 && z <= o[5] + 4) return true }
  return false
}
// jamais au bord d'une autre partie de la route (lacets) : à 7 blocs au moins de tout point du tracé hors du virage lui-même
function rldLoinRoute(x, z, j) {
  var t = ralTrace(), a = Math.max(0, j - 600), b = Math.min(t.n - 1, j + 600)
  for (var m = a; m <= b; m++) {
    if (m > j - 25 && m < j + 25) continue
    var dx = t.x[m] - x, dz = t.z[m] - z
    if (dx * dx + dz * dz < 49) return false
  }
  return true
}
// Où irait le panneau « u » du virage V : null s'il n'a pas sa place (couloir étroit, porte toute proche, passage du rallye).
function rldPlacePanneau(V, u) {
  var t = ralTrace(), j = V.i + RL_DECOR.pas[u]
  if (+t.larg.charAt(j) < 3) return null
  for (var g = 0; g < t.portes.length; g++) if (Math.abs(t.portes[g] - j) < 14) return null
  return j
}
// Un panneau : un carré blanc sur un poteau, un chevron rouge dont la pointe donne le sens du virage, une torche allumée au
// pied. Il se plante hors de la route, du côté extérieur, face aux voitures qui arrivent : le plus loin possible du milieu
// (jusqu'à 7,5 blocs) tant que le sol est libre, donc contre le mur ou la glissière s'il y en a. Rend le nombre d'entités.
function rldPoserPanneau(server, level, V, u) {
  var t = ralTrace(), j = rldPlacePanneau(V, u), c = null
  if (j == null) return 0
  for (var lat = 4.5; lat <= 7.5; lat += 1) {
    var p = ralPoint(j, V.cote * lat)
    if (rldDansPassage(p.x, p.z) || !rldLoinRoute(p.x, p.z, j)) break
    var y = rldSol(level, p.x, p.z, t.y[j])
    if (y == null) break
    c = { x: p.x, y: y, z: p.z }
  }
  if (!c) return 0
  var a = Math.max(0, j - 12), lacet = (Math.atan2(t.dx[a], -t.dz[a]) * 180 / Math.PI).toFixed(1), sens = -V.cote   // pointe vers l'intérieur du virage
  var pre = 'summon minecraft:block_display ' + c.x.toFixed(2) + ' ' + c.y + ' ' + c.z.toFixed(2) + ' {Rotation:[' + lacet + 'f,0f],'
  var fin = ',brightness:{sky:15,block:15},view_range:3f,Tags:["atheria_live","' + RAL.marque + '","ral_decor","ral_dvir","ral_dv_' + V.i + '"]}'
  rldCmd(server, pre + rldBloc('minecraft:white_concrete', [1.3, 1.3, 0.08], [-0.65, 1.2, -0.04]) + fin)
  rldCmd(server, pre + rldBloc('minecraft:gray_concrete', [0.14, 1.2, 0.14], [-0.07, 0, -0.2]) + fin)
  // le chevron : 2 barres rouges à 40 degrés qui se rejoignent à la pointe
  var L = 0.66, T = 0.22, ang = 40 * Math.PI / 180, px = 0.30 * sens, py = 1.85
  ;[1, -1].forEach(haut => {
    // barre du haut (haut = 1) ou du bas : elle part de « d » et monte ou descend vers la droite de l'angle « phi »
    var phi = sens > 0 ? -haut * ang : haut * ang
    var dx = sens > 0 ? px - L * Math.cos(ang) : px, dy = sens > 0 ? py + haut * L * Math.sin(ang) : py
    rldCmd(server, pre + 'block_state:{Name:"minecraft:red_concrete"},transformation:{scale:[' + L + 'f,' + T + 'f,0.06f],translation:[' + (dx + T / 2 * Math.sin(phi)).toFixed(3) + 'f,' + (dy - T / 2 * Math.cos(phi)).toFixed(3) + 'f,0.04f],' +
      'left_rotation:[0f,0f,' + Math.sin(phi / 2).toFixed(4) + 'f,' + Math.cos(phi / 2).toFixed(4) + 'f],right_rotation:[0f,0f,0f,1f]}' + fin)
  })
  rldCmd(server, pre + rldBloc('minecraft:torch', [1.5, 1.5, 1.5], [-0.3, 0, -0.55]) + fin)
  rldCmd(server, pre + rldBloc('minecraft:fire', [0.4, 0.45, 0.4], [0.25, 0.92, -0.0]) + fin)
  return 6
}
// Toutes les 5 ticks : le prochain virage dont une voiture approche est équipé, un panneau à la fois, quand son chunk est actif.
function rldVirProche(v) {
  for (var n = 0; n < RAL.voitures.length; n++) { var q = RAL.voitures[n]; if (!q.retiree && !q.abandon && !q.fini && q.idx >= v.i - 200 && q.idx <= v.i + 20) return true }
  return false
}
function rldVirTick(server, D, tick) {
  var V = rldVirages()
  if (D.vc < 0) {
    if (tick % 20) return
    for (var k = 0; k < V.length; k++) if ((D.vp[k] || 0) < RL_DECOR.parVirage && rldVirProche(V[k])) { D.vc = k; break }
    if (D.vc < 0) return
  }
  var v = V[D.vc], u = D.vp[D.vc] || 0, level = server.overworld()
  if (!v || u >= RL_DECOR.parVirage) { D.vc = -1; return }
  var p = ralPoint(v.i + RL_DECOR.pas[u], v.cote * 6)
  if (!rldActif(level, p.x, p.y, p.z)) { if (tick % 20 == 0 && !rldVirProche(v)) D.vc = -1; return }   // pas encore actif : on attend, tant qu'une voiture approche
  D.vn += rldPoserPanneau(server, level, v, u)
  D.vp[D.vc] = u + 1
  if (u + 1 >= RL_DECOR.parVirage) D.vc = -1
}

function rldFin(server) {
  rldToutOter()
  RLD.c = {}; RLD.coul = {}
  rldCmd(server, 'kill @e[type=minecraft:block_display,tag=ral_decor]')
}

RAL_LOTS.decor = {
  debut: ctx => { RAL.decor = null; rldVirages(); RLD.c = {}; RLD.coul = {} },   // les virages sont calculés ici, pas pendant la course
  bonus: (server, q, info) => rldLance(server, q, info),
  tick: (server, tick) => rldTick(server, tick),
  arrivee: (server, q) => rldOterVoiture(q.n),
  abandon: (server, q) => rldOterVoiture(q.n),
  fin: server => rldFin(server)
}
