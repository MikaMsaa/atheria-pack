// Atheria - habitants d'ambiance des villes (Mika 25/11 : « peupler les villes, avec des pnj qui ont leurs routines,
// qui circulent » ; une modification de la ville ne doit pas casser leur fonctionnement).
// Chaque ville est décrite dans un fichier atheria_habitants_<ville>.js (atheriaHabitantsVille) :
//  - repères nommés (jamais de coordonnées dans les routines), métiers avec quatre moments (matin, journée, soir, nuit),
//    habitants (prénom, skin unique, métier) ;
//  - les habitants ne sont pas enregistrés dans le monde : ils apparaissent quand un joueur approche et disparaissent
//    30 s après le départ du dernier joueur ; la nuit, les dormeurs rentrent puis disparaissent (consigne « dormir »),
//    ou s'allongent à la vue sur un sac de couchage (consigne « couche », repères posés sur le pied du sac, Mika 5/12) ;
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
var HAB_EN_LIGNE = true
// Un peu de vie au poste (test bêta 4/12 : une file de statues qui fixent toutes le joueur) : un habitant arrivé à son repère
// fait de temps en temps un geste court qui va avec ce qu'il fait là (emotes du pack, atheria_emotes.js). false = aucun geste.
var HAB_VIE = true
// Les gestes eux-mêmes (par lieu, métier, moment, temps) sont dans atheria_vie_pnj.js (Mika 5/12 : PNJ vivants et cohérents).
var HAB = { villes: {}, etat: {}, horloge: 0, pres: 72, loin: 96, ms: 0 }
var HabBP = Java.loadClass('net.minecraft.core.BlockPos')
var HabAABB = Java.loadClass('net.minecraft.world.phys.AABB')
var HabVec3 = Java.loadClass('net.minecraft.world.phys.Vec3')

// millisecondes de jeu (20 ticks = 1 s)
function atheriaHabMaintenant() { return HAB.ms }

function atheriaHabitantsVille(nom, d) {
  d.nom = nom
  HAB.villes[nom] = d
  HAB.etat[nom] = { actif: false, vide: 0, ents: {}, ronde: {}, jeu: {}, suivi: {}, morts: {}, verifie: false, ecartes: {}, prog: {} }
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
function atheriaHabEtape(v, ent, tx, tz, dist, ty, court) {
  // réseau de marche relevé sur la carte (atheria_habitants_<ville>_reseau.js) : prochaine étape du plus court chemin
  if (v.reseau) { var g = atheriaHabEtapeReseau(v, ent, tx, ty == null ? ent.y : ty, tz, court); if (g) return g; if (g === false) return null }
  // d'abord les repères de plein air (rondes, portes, places, feux, champs), sinon n'importe lequel
  if (!v.cles) {
    v.cles = Object.keys(v.reperes).filter(k => !HAB_PERCHE.test(k))
    v.clesDehors = v.cles.filter(k => HAB_DEHORS.test(k))
  }
  return atheriaHabEtapeDans(v, v.clesDehors, ent, tx, tz, dist) || atheriaHabEtapeDans(v, v.cles, ent, tx, tz, dist)
}
function atheriaHabitantsReseau(nom, d) {
  var v = HAB.villes[nom]
  if (!v) return
  var R = { pos: [], liens: d.liens, adj: [], grille: {} }
  d.noeuds.forEach((n, i) => {
    R.pos.push([n[1], n[2], n[3]])
    var c = Math.floor(n[1] / 16) + ':' + Math.floor(n[3] / 16)
    ;(R.grille[c] = R.grille[c] || []).push(i)
  })
  v.reseau = R; v.chemins = {}
}
function atheriaHabAdj(R, i) {
  if (!R.adj[i]) R.adj[i] = R.liens[i] ? R.liens[i].split(',').map(e => { var p = e.split(':'); return [+p[0], +p[1]] }) : []
  return R.adj[i]
}
// noeud du réseau le plus proche (même hauteur à 3 blocs près de préférence)
function atheriaHabNoeud(R, x, y, z) {
  var cx = Math.floor(x / 16), cz = Math.floor(z / 16), best = -1, bd = 1e9
  for (var a = cx - 1; a <= cx + 1; a++) for (var b = cz - 1; b <= cz + 1; b++) (R.grille[a + ':' + b] || []).forEach(i => {
    var p = R.pos[i], dx = p[0] + 0.5 - x, dz = p[2] + 0.5 - z, dy = Math.abs(p[1] - y)
    var d = dx * dx + dz * dz + (dy > 3 ? 400 : dy * dy)
    if (d < bd) { bd = d; best = i }
  })
  return best
}
function atheriaHabEtapeReseau(v, ent, tx, ty, tz, court) {
  var R = v.reseau, de = atheriaHabNoeud(R, ent.x, ent.y, ent.z), vers = atheriaHabNoeud(R, tx, ty, tz)
  if (de < 0 || vers < 0 || de == vers) return null
  var cle = de + '>' + vers, ch = v.chemins[cle]
  if (ch === undefined) {
    // Dijkstra avec tas binaire
    var dist = {}, prec = {}, tas = [[0, de]]; dist[de] = 0
    var pousser = (d, i) => { tas.push([d, i]); var k = tas.length - 1; while (k > 0) { var p = (k - 1) >> 1; if (tas[p][0] <= tas[k][0]) break; var x = tas[p]; tas[p] = tas[k]; tas[k] = x; k = p } }
    var tirer = () => { var r = tas[0], l = tas.pop(); if (tas.length) { tas[0] = l; var k = 0; for (;;) { var a = 2 * k + 1, b = a + 1, m = k; if (a < tas.length && tas[a][0] < tas[m][0]) m = a; if (b < tas.length && tas[b][0] < tas[m][0]) m = b; if (m == k) break; var x = tas[m]; tas[m] = tas[k]; tas[k] = x; k = m } } return r }
    while (tas.length) {
      var top = tirer(), u = top[1]
      if (top[0] > dist[u]) continue
      if (u == vers) break
      atheriaHabAdj(R, u).forEach(e => { var nd = dist[u] + e[1]; if (dist[e[0]] == null || nd < dist[e[0]]) { dist[e[0]] = nd; prec[e[0]] = u; pousser(nd, e[0]) } })
    }
    ch = null
    var fin = vers
    if (dist[vers] == null) {
      // but hors d'atteinte à pied (étage d'un immeuble, chemin de ronde, tour) : on marche jusqu'au point atteignable
      // le plus proche du but, à son pied ; de là l'habitant y monte (règle des postes perchés). Avant, il visait un
      // repère « qui rapproche » pris au hasard des environs, parfois sous terre, puis il était replacé d'office.
      var pv = R.pos[vers], bd2 = 1e9
      Object.keys(dist).forEach(k => { var p = R.pos[+k], dx = p[0] - pv[0], dz = p[2] - pv[2], d2 = dx * dx + dz * dz + Math.abs(p[1] - pv[1]); if (d2 < bd2) { bd2 = d2; fin = +k } })
    }
    if (dist[fin] != null) { ch = []; for (var c = fin; c != de; c = prec[c]) ch.unshift(c) }
    v.chemins[cle] = ch
  }
  // déjà au plus près par le réseau : marche directe (ou montée), sans passer par un autre repère
  if (ch && !ch.length) return false
  if (!ch) return null
  // à l'arrêt depuis 10 s (le chemin vers une étape lointaine n'a pas été trouvé) : l'étape voisine seulement
  if (court) return R.pos[ch[0]]
  // la plus lointaine des prochaines étapes à 24 pas de marche au plus
  var pick = ch[0], pas = 0, prev = de
  for (var j = 0; j < ch.length; j++) {
    var e = atheriaHabAdj(R, prev).filter(x => x[0] == ch[j])[0]
    pas += e ? e[1] : 99
    if (j > 0 && pas > 24) break
    pick = ch[j]; prev = ch[j]
  }
  return R.pos[pick]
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
  pistolet: '{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_data":{GunId:"tacz:glock_17",GunCurrentAmmoCount:17}}}',
  couteau: '{id:"minecraft:stone_sword",count:1}', houe: '{id:"minecraft:iron_hoe",count:1}', pelle: '{id:"minecraft:iron_shovel",count:1}',
  pioche: '{id:"minecraft:stone_pickaxe",count:1}', baton: '{id:"minecraft:stick",count:1}', harpon: '{id:"minecraft:trident",count:1}'
}
// riposte (Mika 01/12 : « les habitants doivent pouvoir riposter, pas de sentiment de toute puissance ; l'équipement dépend
// du contexte ») : arme selon le métier quand la fiche n'en donne pas. Les gardes de la PAF ont le pistolet, les autres gardes
// l'épée ; les civils se défendent avec l'outil de leur métier (poings pour les autres) ; enfants, blessés et soignants fuient.
var HAB_EQUIPEMENT = [
  [/^(soldat|sentinelle|garde_sas|garde_quai|guetteur)/, 'pistolet'], [/^(magasinier|convoi)/, 'epee'], [/^veilleur/, 'hache'],
  [/^docker/, 'hachette'], [/^(cultivateur|eleveur)/, 'houe'], [/^cuisinier/, 'couteau'], [/^(mecano|technicien)/, 'pioche'],
  [/^artisan/, 'hachette'], [/^(refugie|tente)/, 'couteau'], [/^(marchand|vendeur|magasin|porteuse)/, 'baton']
]
var HAB_FUIENT = /^(enfant|blesse|soignant)/
function atheriaHabArme(v, h) {
  var m = v.metiers[h[3]]
  if (h[4] || m.arme) return h[4] || m.arme
  if (m.enfant || HAB_FUIENT.test(h[3])) return null
  var a = null
  HAB_EQUIPEMENT.forEach(x => { if (!a && x[0].test(h[3])) a = x[1] })
  return a || (m.garde ? 'epee' : null)
}
function atheriaHabRiposte(v, h) { var m = v.metiers[h[3]]; return !m.enfant && !m.fuite && !HAB_FUIENT.test(h[3]) }

// tailles (Mika 5/12 : « les PNJ femmes ne sont pas assez différenciées des hommes, ils se ressemblent tous ») : chacun la
// sienne, toujours la même pour un habitant donné. Enfants 0,66 à 0,78 ; femmes 0,92 à 0,98 ; hommes 0,98 à 1,05.
// HAB_SKINS_F : skins de femmes (atheria_habitants_genres.js, produit par l'outil des skins).
function atheriaHabTaille(v, m, h) {
  // calcul sur le rang de l'habitant, en nombres seulement, et écrit en centièmes entiers : au banc du 5/12, le calcul
  // sur les lettres de son identifiant rendait « NaN » et tout le monde sortait minuscule
  var rang = v.habitants.indexOf(h)
  if (!(rang >= 0)) rang = 0
  var c = (rang * 37 + 13) % 100
  var femme = typeof HAB_SKINS_F != 'undefined' && HAB_SKINS_F[h[2]]
  var v100 = m.enfant ? 66 + Math.floor(c * 12 / 100) : femme ? 92 + Math.floor(c * 6 / 100) : 98 + Math.floor(c * 7 / 100)
  if (!(v100 >= 60 && v100 <= 110)) v100 = 100
  var u = Math.floor(v100 / 100), d = Math.round(v100 - u * 100)
  return u + '.' + (d < 10 ? '0' : '') + d
}

function atheriaHabSnbt(v, h) {
  var m = v.metiers[h[3]], arme = atheriaHabArme(v, h), riposte = atheriaHabRiposte(v, h)
  // tireurs (pistolet) : tir à distance ; territoire (Coupeurs) : ils rendent les coups
  var attaque = arme == 'pistolet' ? '{Type:"GUN_ATTACK",Prio:2,SpeedModifier:1.0d,AttackInterval:30,AttackRadius:16.0f}' : '{Type:"MELEE_ATTACK",Prio:2,SpeedModifier:1.1d}'
  var obj = m.garde
    ? '{Type:"FLOAT",Prio:0},{Type:"OPEN_DOOR",Prio:1},{Type:"CLOSE_DOOR",Prio:1},' + attaque + ',{Type:"ATTACK_MONSTER",Prio:2},' + '{Type:"HURT_BY_TARGET",Prio:1},' + '{Type:"LOOK_AT_PLAYER",Prio:7}'
    : '{Type:"FLOAT",Prio:0},{Type:"OPEN_DOOR",Prio:1},{Type:"CLOSE_DOOR",Prio:1},{Type:"FLEE_MONSTER",Prio:1},' + (riposte ? attaque + ',' : '') + (m.fuite ? '{Type:"FLEE_PLAYER",Prio:1},' : '') + '{Type:"LOOK_AT_PLAYER",Prio:7},{Type:"LOOK_RANDOM_AROUND",Prio:8}'
  var main = arme ? HAB_ARMES[arme] : '{}'
  // PAF de Longoni, Coupeurs de Majicavo et du péage : gilet (et casque) ; le tireur a un couteau à la ceinture (atheria_equipement_pnj.js)
  var tenue = typeof atheriaEqpTenueHabitant == 'function' ? atheriaEqpTenueHabitant(v.nom, h[3]) : null
  var armure = tenue ? atheriaEqpTenue(tenue, atheriaEqpNum(h[0])) : null, gauche = tenue && arme == 'pistolet' ? atheriaEqpCouteau() : '{}'
  var attr = '{id:"minecraft:generic.follow_range",base:64.0d},{id:"minecraft:generic.movement_speed",base:0.3d}' +
    ',{id:"minecraft:generic.scale",base:' + atheriaHabTaille(v, m, h) + 'd}' + (m.garde ? ',{id:"minecraft:generic.attack_damage",base:5.0d}' : riposte ? ',{id:"minecraft:generic.attack_damage",base:3.0d}' : '')
  // prénom affiché seulement sous le réticule du joueur (Mika 01/12), jamais « Humanoid » au-dessus de chacun
  return '{EasyNPCVersion:3,PersistenceRequired:1b,CustomName:' + atheriaPnjNom(h[1], '#D8D2C4') + ',CustomNameVisible:0b,' + atheriaPnjAffichage('MOUSE_OVER') + ',Tags:["ahab","ahab.' + v.nom + '","ahab.' + h[0] + '"],' +
    // monstres: false (survivants cachés des villes mortes et de Mamoudzou) : les infectés ne s'en prennent pas à eux
    'EntityAttribute:{IsAttackableByPlayers:1b,IsAttackableByMonsters:' + (v.monstres === false ? '0b' : '1b') + ',IsAttackableByFactions:1b,IsInvulnerable:0b,IsKnockbackResistant:0b,IsExplosionResistant:0b,HealthRegeneration:0.0d},' +
    'VariantType:"STEVE",SkinData:{Type:"RESOURCE_LOCATION",Texture:"atheria:textures/entity/habitants/' + h[2] + '.png"},' +
    'HandItems:[' + main + ',' + gauche + '],HandDropChances:[0.0f,0.0f],' + (armure ? 'ArmorItems:' + armure + ',' : '') + 'ArmorDropChances:[0.0f,0.0f,0.0f,0.0f],' +
    'attributes:[' + attr + '],ObjectiveData:{ObjectiveDataSet:[' + obj + ']}}'
}

// place libre : sol solide, deux blocs traversables au-dessus
function atheriaHabLibre(level, x, y, z) {
  var sol = level.getBlockState(new HabBP(x, y - 1, z)), a = level.getBlockState(new HabBP(x, y, z)), b = level.getBlockState(new HabBP(x, y + 1, z))
  return sol.isSolid() && !a.isSolid() && !b.isSolid() && a.getFluidState().isEmpty()
}

function atheriaHabSurSac(level, x, y, z) {
  try { return ('' + level.getBlockState(new HabBP(x, y, z)).getBlock().getDescriptionId()).indexOf('sleeping_bag') >= 0 } catch (err) { return false }
}

// place sûre près d'un point (un joueur a pu murer ou noyer le repère) : le point lui-même, sinon la place libre la plus
// proche à 4 blocs ; null s'il n'y en a pas
// aucune lave sous les pieds ni à côté (un joueur a pu en verser sur le repère)
function atheriaHabSansLave(level, x, y, z) {
  for (var dx = -1; dx <= 1; dx++) for (var dz = -1; dz <= 1; dz++) for (var dy = -1; dy <= 1; dy++)
    if (('' + level.getBlockState(new HabBP(x + dx, y + dy, z + dz)).getBlock().getDescriptionId()) == 'block.minecraft.lava') return false
  return true
}
function atheriaHabSur(level, x, y, z) {
  var p = atheriaHabSur0(level, x, y, z)
  return p && atheriaHabSansLave(level, Math.floor(p[0]), Math.floor(p[1]), Math.floor(p[2])) ? p : null
}
function atheriaHabSur0(level, x, y, z) {
  var bx = Math.floor(x), by = Math.floor(y), bz = Math.floor(z)
  // le repère lui-même tant que rien ne l'encombre (il peut être sur une dalle, un lit, une échelle de guet)
  var a = level.getBlockState(new HabBP(bx, by, bz)), b = level.getBlockState(new HabBP(bx, by + 1, bz))
  if (!b.blocksMotion() && !b.isSuffocating(level, new HabBP(bx, by + 1, bz)) && !a.isSuffocating(level, new HabBP(bx, by, bz)) && a.getFluidState().isEmpty()) return [x, y, z]
  for (var d = 1; d <= 4; d++) for (var dy = -2; dy <= 2; dy++) for (var dx = -d; dx <= d; dx++) for (var dz = -d; dz <= d; dz++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) != d) continue
    if (atheriaHabLibre(level, bx + dx, by + dy, bz + dz) && atheriaHabSansLave(level, bx + dx, by + dy, bz + dz)) return [bx + dx + 0.5, by + dy, bz + dz + 0.5]
  }
  return null
}

// sortie d'un enclos ou d'une flaque : le noeud libre du réseau de marche le plus proche, entre 3 et 16 blocs
function atheriaHabSortie(v, level, ent) {
  var R = v.reseau
  if (!R) return null
  var cx = Math.floor(ent.x / 16), cz = Math.floor(ent.z / 16), best = null, bd = 1e9
  for (var a = cx - 1; a <= cx + 1; a++) for (var b = cz - 1; b <= cz + 1; b++) (R.grille[a + ':' + b] || []).forEach(i => {
    var p = R.pos[i], d = Math.hypot(p[0] + 0.5 - ent.x, p[2] + 0.5 - ent.z)
    if (d < 3 || d > 16 || Math.abs(p[1] - ent.y) > 4 || d >= bd) return
    if (!atheriaHabLibre(level, p[0], p[1], p[2]) || !atheriaHabSansLave(level, p[0], p[1], p[2])) return
    best = p; bd = d
  })
  return best
}

// enfermé par un joueur (blocs autour de lui, trou creusé sous lui) : sa place était ouverte sur la carte gelée (noeud du
// réseau de marche avec des liens) et aucune des quatre cases voisines n'est plus franchissable (portes comprises)
function atheriaHabPasse(level, x, y, z) {
  var st = level.getBlockState(new HabBP(x, y, z))
  return !st.blocksMotion() || /door|gate/.test('' + st.getBlock().getDescriptionId())
}
function atheriaHabEnferme(v, level, ent) {
  var R = v.reseau
  if (!R) return false
  var x = Math.floor(ent.x), y = Math.floor(ent.y), z = Math.floor(ent.z), i = atheriaHabNoeud(R, ent.x, ent.y, ent.z)
  if (i < 0 || !atheriaHabAdj(R, i).length) return false
  var p = R.pos[i]
  if (Math.abs(p[0] - x) > 1 || Math.abs(p[2] - z) > 1 || Math.abs(p[1] - y) > 3) return false
  var ok = false
  ;[[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => {
    var nx = x + d[0], nz = z + d[1]
    if ((atheriaHabPasse(level, nx, y, nz) && atheriaHabPasse(level, nx, y + 1, nz)) ||
      (atheriaHabPasse(level, nx, y + 1, nz) && atheriaHabPasse(level, nx, y + 2, nz) && atheriaHabPasse(level, x, y + 2, z))) ok = true
  })
  return !ok
}

// Mika 6/12 « parfois les PNJ ont un bug visuel où ils glitchent » : ce sont les sauts de rattrapage (habitant coincé
// ramené d'un coup jusqu'à 25 blocs plus loin, sous les yeux du joueur). Tant qu'un joueur est à moins de 48 blocs du
// départ ou de l'arrivée, il cherche un nouveau chemin au lieu de sauter, pendant 2 min au plus.
function atheriaHabSautVu(level, ent, tx, ty, tz, depuis) {
  if (depuis > 120000) return false
  if (!atheriaHabProche(level, ent.x, ent.y, ent.z, 48) && !atheriaHabProche(level, tx, ty, tz, 48)) return false
  if (Math.floor(depuis / 1000) % 10 == 0) ent.getNavigation().stop()   // nouveau chemin toutes les 10 s
  return true
}

// ramène un habitant à son repère : détaché (laisse, bateau, wagonnet, véhicule), arrêté, posé sur une place libre ; sans
// place libre il est retiré et réapparaîtra plus tard sur un repère libre
function atheriaHabRamener(level, e, id, ent, tx, ty, tz, pourquoi) {
  e.ramenes = e.ramenes || {}
  e.ramenes[pourquoi || '?'] = (e.ramenes[pourquoi || '?'] || 0) + 1
  e.ramenesQui = e.ramenesQui || {}; e.ramenesQui[id] = (e.ramenesQui[id] || 0) + 1
  // trace (test bêta 05/12) : chaque retour forcé est noté, pour retrouver les trajets qui coincent
  console.info('[Atheria habitants] ramene ' + id + ' ' + (pourquoi || '?') + ' de ' + Math.round(ent.x) + ' ' + Math.round(ent.y) + ' ' + Math.round(ent.z) + ' vers ' + Math.round(tx) + ' ' + Math.round(ty) + ' ' + Math.round(tz) + ' etape ' + ((e.etape && e.etape[id]) || '?'))
  if (ent.isPassenger()) ent.stopRiding()
  if (ent.isLeashed()) ent.dropLeash(true, true)
  ent.getNavigation().stop()
  var p = atheriaHabSur(level, tx, ty, tz)
  if (!p) { ent.discard(); return }
  ent.setDeltaMovement(HabVec3.ZERO); ent.resetFallDistance()
  ent.teleportTo(p[0], p[1], p[2])
  e.suivi[id] = { x: p[0], z: p[2], t: atheriaHabMaintenant() }
  delete e.prog[id]
}

// contrôle des repères (chunks chargés seulement) : déplacement de 6 blocs au plus, sinon écarté et signalé
function atheriaHabVerifier(v, level, forcer) {
  var e = HAB.etat[v.nom], rapport = []
  Object.keys(v.reperes).forEach(k => {
    var r = v.reperes[k], x = r[0], y = r[1], z = r[2]
    if (!level.isLoaded(new HabBP(x, y, z))) return
    // un couchage est posé exprès SUR un sac de couchage (bloc bas, « solide » pour le jeu) : on ne le déplace pas
    if (atheriaHabLibre(level, x, y, z) || atheriaHabSurSac(level, x, y, z)) { delete e.ecartes[k]; return }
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

// civils face aux infectés (QC mobs 01/12 : un civil restait planté et mourait en 7 s) : un monstre à moins de 10 blocs,
// il détale à l'opposé pendant 6 s au moins ; les gardes (atheriaHabDefendre) s'en chargent
// les infectés Spore ne sont pas des Monster vanilla (PathfinderMob) : on les reconnaît à leur identifiant
var HabMonstre = Java.loadClass('net.minecraft.world.entity.monster.Monster'), HabMob = Java.loadClass('net.minecraft.world.entity.PathfinderMob')
var HAB_INFECTES = /^(spore|hordes):/
function atheriaHabFuirMonstres(level, ent, now, e, id) {
  e.fuiteM = e.fuiteM || {}
  var m = null, bd = 101
  var l = level['getEntitiesOfClass(java.lang.Class,net.minecraft.world.phys.AABB)'](HabMob, new HabAABB(ent.x - 10, ent.y - 4, ent.z - 10, ent.x + 10, ent.y + 4, ent.z + 10))
  for (var i = 0; i < l.size(); i++) {
    var x = l.get(i)
    if (!x.isAlive() || x.tags.contains('ahab') || !(x instanceof HabMonstre || HAB_INFECTES.test('' + x.type))) continue
    var d = ent.distanceToSqr(x)
    if (d < bd) { m = x; bd = d }
  }
  if (m != null) {
    var dx = ent.x - m.x, dz = ent.z - m.z, n = Math.sqrt(dx * dx + dz * dz) || 1
    ent.getNavigation().moveTo(ent.x + dx / n * 16, ent.y, ent.z + dz / n * 16, 1.35)
    e.fuiteM[id] = now
    return true
  }
  return e.fuiteM[id] != null && now - e.fuiteM[id] < 6000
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
    e.tags.forEach(t => { t = '' + t; if (t.indexOf('ahab.') == 0 && t != 'ahab' && t != 'ahab.' + v.nom) id = t.substring(5) })
    // sans fiche (id renommé ou retiré d'une version à l'autre) ou en double : retiré
    if (!id || !v.habitants.some(h => h[0] == id) || ents[id]) { e.discard(); return }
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
  // temps du jeu (ticks), pas l'horloge murale : un serveur qui rame ne déclenche pas les garde-fous à tort
  var level = server.overworld(), e = HAB.etat[v.nom], now = atheriaHabMaintenant()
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
  var alerte = { tempete: server.persistentData.getLong('atheria_tempete_fin') > Date.now(), horde: atheriaHabScore(server, '#horde') > 0 ||
    // l'attaque du district (atheria_live_siege.js) : les civils de Longoni vont aux abris, les gardes sur le mur
    (v.nom == 'longoni' && typeof atheriaSiegeEnCours === 'function' && atheriaSiegeEnCours()) }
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
      // mort aujourd'hui : il revient demain ; un double resté dans un chunk (rechargé plus tard) est retiré, sinon il
      // resterait planté là sans routine
      if (e.morts[h[0]] != null && e.morts[h[0]] >= jour) { if (ent) ent.discard(); return }
      var liste = atheriaHabGroupe(v, groupe)
      if (!liste.length) { if (ent) ent.discard(); return }
      // décalage : un repère muré par un joueur est laissé pour le suivant du groupe
      var rang = rangs[h[0]] + (e.decale && e.decale[h[0]] || 0)
      // ronde : points dans l'ordre, chacun part d'un point différent
      var cle
      if (sorte == 'ronde') {
        var idx = e.ronde[h[0]]
        if (idx == null || idx >= liste.length) idx = e.ronde[h[0]] = (rang * Math.max(1, Math.floor(liste.length / Math.max(1, compte[c])))) % liste.length
        cle = liste[idx]
      } else cle = liste[rang % liste.length]
      var r = v.reperes[cle]
      var tx = r[0] + 0.5, ty = r[1], tz = r[2] + 0.5
      // plus d'habitants que de repères dans le groupe (test bêta 4/12 : 19 personnes pour 6 places au feu de Coconi, 15 pour
      // 6 à la file d'eau de Longoni) : ils se retrouvaient exactement au même point, l'un dans l'autre. Les suivants se
      // placent autour du repère, sur une place libre, chacun à un angle différent
      if (sorte != 'ronde' && sorte != 'jeu' && sorte != 'dormir' && rang >= liste.length) {
        var tourR = Math.floor(rang / liste.length), angR = rang * 2.399963, rayR = 1.3 + 0.7 * (tourR - 1)
        var oxR = tx + Math.cos(angR) * rayR, ozR = tz + Math.sin(angR) * rayR
        if (atheriaHabLibre(level, Math.floor(oxR), Math.floor(ty), Math.floor(ozR))) { tx = oxR; tz = ozR }
      }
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
        // jamais dans un bloc posé par un joueur
        var sp = atheriaHabSur(level, tx, ty, tz)
        if (!sp) return
        server.runCommandSilent('execute in minecraft:overworld positioned ' + sp[0] + ' ' + sp[1] + ' ' + sp[2] + ' rotated ' + (r[3] || 0) + ' 0 summon easy_npc:humanoid run data merge entity @s ' + atheriaHabSnbt(v, h))
        e.suivi[h[0]] = { x: sp[0], z: sp[2], t: now }
        delete e.prog[h[0]]
        return
      }
      // contrôle qualité (Mika 01/12 : tout ce que les joueurs peuvent leur faire) : jamais emmenés en bateau, wagonnet,
      // véhicule ni en laisse, jamais d'un portail vers une autre dimension, aucun effet de potion (invisibilité, lenteur,
      // lévitation...) ; coincé dans un bloc ou emmené hors de la ville (poussé, traîné, tombé) : il revient à son repère
      if (ent.isPassenger()) ent.stopRiding()
      if (ent.isLeashed()) ent.dropLeash(true, true)
      ent.setPortalCooldown(300)
      if (!ent.getActiveEffects().isEmpty()) ent.removeAllEffects()
      var hz = v.zone, hors = Math.max(hz[0] - ent.x, ent.x - hz[2], hz[1] - ent.z, ent.z - hz[3])
      // laisse (Mika 4/12 : il se téléportait au bord de sa zone et revenait à la charge) : un habitant qui poursuit un
      // joueur hors de sa ville lâche prise à 4 blocs du bord et rentre à pied reprendre sa routine
      if (hors > 4 && ent.getTarget() != null && ent.getTarget().isPlayer()) {
        ent.setTarget(null); ent.getNavigation().stop()
        if (e.alerte) delete e.alerte[h[0]]
      }
      if (ent.isInWall() || hors > 16 || ent.isInLava()) {
        if (sorte == 'dormir') { ent.discard(); return }
        // sorti de sa ville sous les yeux d'un joueur (poursuite, poussé, tombé) : jamais téléporté devant lui, il rentre
        // à pied ; il ne sera reposé d'un coup qu'une fois seul (personne à 48 blocs) ou s'il s'est perdu très loin
        if (!ent.isInWall() && !ent.isInLava() && hors <= 64 && atheriaHabProche(level, ent.x, ent.y, ent.z, 48)) {
          if (ent.getTarget() != null) ent.setTarget(null)
          if ((HAB.horloge + i) % 5 == 0) {
            var rx = ent.x - tx, rz = ent.z - tz, rd = Math.sqrt(rx * rx + rz * rz)
            var re = rd > (v.reseau ? 20 : 40) ? atheriaHabEtape(v, ent, tx, tz, rd, ty) : null
            if (re) ent.getNavigation().moveTo(re[0] + 0.5, re[1], re[2] + 0.5, 0.9)
            else ent.getNavigation().moveTo(tx, ty, tz, 0.9)
          }
          e.suivi[h[0]] = { x: ent.x, z: ent.z, t: now }
          return
        }
        var so2 = hors > 16 ? null : atheriaHabSortie(v, level, ent)
        if (so2) atheriaHabRamener(level, e, h[0], ent, so2[0] + 0.5, so2[1], so2[2] + 0.5, ent.isInWall() ? 'mur' : 'lave')
        else atheriaHabRamener(level, e, h[0], ent, tx, ty, tz, ent.isInWall() ? 'mur' : ent.isInLava() ? 'lave' : 'hors')
        return
      }
      // enfermé 10 s (blocs posés autour, trou) : il passe au repère suivant de son groupe et y est posé
      if ((HAB.horloge + i) % 5 == 0) {
        e.enf = e.enf || {}
        if (atheriaHabEnferme(v, level, ent)) {
          if (!e.enf[h[0]]) e.enf[h[0]] = now
          else if (now - e.enf[h[0]] >= 9000) {
            delete e.enf[h[0]]
            if (sorte == 'dormir') { ent.discard(); return }
            e.decale = e.decale || {}
            e.decale[h[0]] = (e.decale[h[0]] || 0) + 1
            if (sorte == 'ronde') e.ronde[h[0]] = (e.ronde[h[0]] + 1) % liste.length
            // posé juste à côté de l'enclos (il ne disparaît pas sous les yeux du joueur), puis il reprend sa routine
            var so = atheriaHabSortie(v, level, ent) || [tx - 0.5, ty, tz - 0.5]
            atheriaHabRamener(level, e, h[0], ent, so[0] + 0.5, so[1], so[2] + 0.5, 'enferme'); return
          }
        } else delete e.enf[h[0]]
      }
      // garde-fou (Mika 30/11 : jamais bloqués) : quelle que soit la raison, un habitant immobile depuis 30 s hors de son
      // repère et sans combat en cours le rejoint
      var s0 = e.suivi[h[0]]
      if (s0 && now - s0.t > 30000 && Math.abs(s0.x - ent.x) + Math.abs(s0.z - ent.z) <= 1 && !(ent.getTarget && ent.getTarget() != null)
          && !atheriaHabSautVu(level, ent, tx, ty, tz, now - s0.t)) {
        if (sorte == 'dormir') { ent.discard(); return }
        // loin du but : un saut d'une étape du réseau de marche, pas une disparition jusqu'au bout du trajet
        // (sauf au coucher : un seul saut jusqu'au sac, plutôt qu'une suite de sauts dans la nuit)
        var d0 = Math.sqrt((ent.x - tx) * (ent.x - tx) + (ent.z - tz) * (ent.z - tz)), b0 = d0 > 24 && sorte != 'couche' ? atheriaHabEtape(v, ent, tx, tz, d0, ty) : null
        if (b0) atheriaHabRamener(level, e, h[0], ent, b0[0] + 0.5, b0[1], b0[2] + 0.5, 'immobile30')
        else atheriaHabRamener(level, e, h[0], ent, tx, ty, tz, 'immobile30')
      }
      // invulnérable dans les murs, tuable dehors
      // Easy NPC lit son propre attribut de combat (isInvulnerable() ne voit pas le drapeau vanilla) : on règle les deux
      var dedans = atheriaHabDansMurs(v, ent.x, ent.z)
      ent.setInvulnerable(dedans)
      if (dedans && ent.getRemainingFireTicks() > 0) ent.clearFire()
      var attrs = ent.getEntityAttributes(), ca = attrs.getCombatAttributes()
      if (ca.isInvulnerable() != dedans) attrs.setCombatAttributes(ca.withIsInvulnerable(dedans))
      // portes : par défaut Easy NPC ne les ouvre pas et retire l'objectif OPEN_DOOR (les habitants restaient devant)
      var ma = attrs.getMovementAttributes()
      if (!ma.canOpenDoor() || !ma.canPassDoor()) {
        attrs.setMovementAttributes(ma.withCanOpenDoor(true).withCanCloseDoor(true).withCanPassDoor(true))
        ent.refreshGroundNavigation(); ent.registerAttributeBasedObjectives()
      }
      // prénom sous le réticule seulement (Mika 01/12) ; un habitant d'une version précédente est remis au réglage, une fois
      if (!ent.persistentData.getBoolean('ahab_nom')) { ent.setDisplayAttribute(HAB_AFFICHAGE.NAME_VISIBILITY, HAB_NOM_VISIBLE.MOUSE_OVER); ent.setCustomNameVisible(false); ent.persistentData.putBoolean('ahab_nom', true) }
      // tenue des gardes (PAF, Coupeurs) : un habitant d'une version précédente est rhabillé, une fois par version de tenue
      if (typeof atheriaEqpHabitant == 'function') atheriaEqpHabitant(ent, v.nom, h[3], atheriaHabArme(v, h) == 'pistolet', h[0])
      // un civil ne se bat pas contre les infectés : il fuit (FLEE_MONSTER) et les gardes le défendent ; il ne riposte qu'aux joueurs
      var cm = ent.getTarget()
      if (cm != null && !cm.isPlayer() && !v.metiers[h[3]].garde) ent.setTarget(null)
      // riposte terminée : 30 s après l'alerte, ou le joueur parti à plus de 28 blocs, mort, en créatif
      var cb = ent.getTarget()
      if (cb != null && cb.isPlayer() && !(v.territoire && atheriaHabDansTerritoire(v, cb.x, cb.z))) {
        var al = e.alerte && e.alerte[h[0]]
        if (!cb.isAlive() || cb.isCreative() || cb.isSpectator() || ent.distanceToSqr(cb) > 784 || !al || now - al > 30000) ent.setTarget(null)
      }
      if (v.territoire && v.metiers[h[3]].garde) atheriaHabTerritoire(v, v.metiers[h[3]], level, ent)
      if (!v.metiers[h[3]].garde && v.monstres !== false && atheriaHabFuirMonstres(level, ent, now, e, h[0])) { delete e.prog[h[0]]; if (e.vie && typeof atheriaVieBouge == 'function') atheriaVieBouge(ent, e.vie[h[0]], now); var sf = e.suivi[h[0]]; e.suivi[h[0]] = { x: ent.x, z: ent.z, t: now, c: sf && sf.c }; return }
      // fuyards (pillards) : un joueur à moins de 10 blocs, ils détalent à l'opposé, puis reprennent leur routine
      if (v.metiers[h[3]].fuite && atheriaHabFuir(level, ent, now, e, h[0])) { delete e.prog[h[0]]; if (e.vie && typeof atheriaVieBouge == 'function') atheriaVieBouge(ent, e.vie[h[0]], now); return }
      // un ordre de marche toutes les 5 s, jamais tous ensemble
      if ((HAB.horloge + i) % 5) return
      e.etape = e.etape || {}
      if (ent.getTarget && ent.getTarget() != null) { e.etape[h[0]] = 'cible'; delete e.prog[h[0]]; if (e.vie && typeof atheriaVieBouge == 'function') atheriaVieBouge(ent, e.vie[h[0]], now); return }
      // pause de ronde ou fin d'un geste de jeu : il ne repart qu'après
      if (e.pause && e.pause[h[0]] > now) { e.suivi[h[0]] = { x: ent.x, z: ent.z, t: now, c: cle }; return }
      var dx = ent.x - tx, dz = ent.z - tz, dist = Math.sqrt(dx * dx + dz * dz)
      e.etape[h[0]] = c + ' ' + cle + ' a ' + Math.round(dist)
      // progrès vers le repère (enfermé par des blocs, dans un trou, poussé en rond, ralenti) : 40 s sans gagner 2 blocs,
      // il est ramené ; à moins de 5 blocs (repère muré par un joueur), il le tient pour atteint
      var pk = cle + (sorte == 'jeu' ? ':' + e.jeu[h[0]].t : ''), pg = e.prog[h[0]]
      if (!pg || pg.k != pk) pg = e.prog[h[0]] = { k: pk, best: dist, t: now }
      else if (dist < pg.best - 2) { pg.best = dist; pg.t = now }
      var arrive = dist < 1.8 || (dist < 5 && now - pg.t > 40000)
      if (!arrive && now - pg.t > 40000 && !atheriaHabSautVu(level, ent, tx, ty, tz, now - pg.t)) {
        if (sorte == 'dormir') { ent.discard(); return }
        var b1 = dist > 24 && sorte != 'couche' ? atheriaHabEtape(v, ent, tx, tz, dist, ty) : null
        if (b1) atheriaHabRamener(level, e, h[0], ent, b1[0] + 0.5, b1[1], b1[2] + 0.5, 'progres40')
        else atheriaHabRamener(level, e, h[0], ent, tx, ty, tz, 'progres40')
        return
      }
      if (arrive) {
        delete e.prog[h[0]]
        if (sorte == 'ronde') e.ronde[h[0]] = (e.ronde[h[0]] + 1) % liste.length
        else if (sorte == 'dormir') { ent.discard(); return }
        // setPositionAndRotation : nom KubeJS de moveTo(x, y, z, lacet, tangage) ; sous l'ancien nom l'appel échouait en silence
        // couché (sorte « couche », Mika 5/12 : personne dans les maisons ni les tentes) : posé exactement sur son couchage,
        // dans l'axe du sac, puis il dort à la vue (atheria_vie_pnj.js) au lieu de disparaître comme « dormir »
        else if (sorte == 'couche' && rang < liste.length) {
          // l'emote « dormir » couche le corps vers l'arrière : il se tient à cheval sur les deux cases du sac, dos à la
          // tête du sac (le repère est le pied du sac, son angle regarde la tête)
          try {
            var ac = (r[3] || 0) * Math.PI / 180, lc = ((r[3] || 0) + 180) % 360
            ent.getNavigation().stop(); ent.setDeltaMovement(HabVec3.ZERO)
            ent.setPositionAndRotation(tx - 0.5 * Math.sin(ac), ty, tz + 0.5 * Math.cos(ac), lc, 0); ent.setYHeadRot(lc); ent.setYBodyRot(lc)
          } catch (err) {}
        }
        else if (r[3] != null && sorte != 'jeu') { try { ent.setPositionAndRotation(ent.x, ent.y, ent.z, r[3], 0); ent.setYHeadRot(r[3]) } catch (err) {} }
        // un peu de vie à sa place (atheria_vie_pnj.js) ; en ronde, une courte pause pour regarder autour ; un enfant au bout
        // de sa course fait un geste de jeu et reste le temps de le finir
        if (HAB_VIE && typeof atheriaVieHabitant == 'function') {
          e.pause = e.pause || {}
          if (sorte == 'ronde') { var pz = atheriaVieRonde(v, h, ent, level, moment, now, e); if (pz) e.pause[h[0]] = now + pz }
          else {
            atheriaVieHabitant(v, h, ent, ents, sorte, groupe, moment, alerte, level, now, e)
            if (sorte == 'jeu' && e.vie && e.vie[h[0]] && e.vie[h[0]].fin > now) { e.pause[h[0]] = e.vie[h[0]].fin; e.jeu[h[0]].t = e.vie[h[0]].fin - 7000 }
          }
        }
        e.suivi[h[0]] = { x: ent.x, z: ent.z, t: now, c: cle, d: 0 }
        return
      }
      // il se remet en marche : son geste s'arrête (jamais d'emote en glissant)
      if (e.vie && typeof atheriaVieBouge == 'function') atheriaVieBouge(ent, e.vie[h[0]], now)
      // Easy NPC ne trouve pas de chemin au-delà de ~64 blocs : loin du but, il marche de repère en repère
      var but = dist > (v.reseau ? 20 : 40) ? atheriaHabEtape(v, ent, tx, tz, dist, ty, e.suivi[h[0]] && e.suivi[h[0]].relance) : null
      // un trajet du réseau peut d'abord s'éloigner du but (contourner un immeuble) : chaque nouvelle étape atteinte compte
      // comme un progrès (12 au plus par trajet, pour qu'un habitant poussé en rond finisse quand même par être ramené)
      if (but && pg) {
        var bk = but[0] + ',' + but[2]
        if (pg.b != bk) { if (pg.b != null && (pg.n = (pg.n || 0) + 1) <= 12) pg.t = now; pg.b = bk }
      }
      if (but) ent.getNavigation().moveTo(but[0] + 0.5, but[1], but[2] + 0.5, sorte == 'abri' ? 1.15 : 0.75)
      else ent.getNavigation().moveTo(tx, ty, tz, sorte == 'abri' ? 1.15 : 0.75)
      // coincé (moins d'un bloc en 30 s) et personne pour le voir : il rejoint son repère directement
      var s = e.suivi[h[0]]
      // poste perché (mirador, guérite à échelle) : arrivé au pied, il y monte, et il en descend de même (la marche des
      // PNJ ne prend pas les échelles)
      if (s) { s.c = cle; s.d = Math.round(dist) }
      if (dist < 10 && Math.abs(ent.y - ty) >= 2 && s && now - s.t > 4000) { ent.teleportTo(tx, ty, tz); e.suivi[h[0]] = { x: tx, z: tz, t: now }; return }
      // même règle pour une étape du réseau à un autre niveau (le matin, descendre d'un étage sans escalier) : à l'arrêt
      // depuis 4 s à moins de 20 blocs d'une étape située 2 blocs plus haut ou plus bas, il la rejoint
      if (but && s && now - s.t > 4000 && Math.abs(ent.y - but[1]) >= 2) {
        var ex = but[0] + 0.5 - ent.x, ez = but[2] + 0.5 - ent.z
        if (ex * ex + ez * ez < 400) { ent.teleportTo(but[0] + 0.5, but[1], but[2] + 0.5); e.suivi[h[0]] = { x: but[0] + 0.5, z: but[2] + 0.5, t: now }; return }
      }
      if (!s || Math.abs(s.x - ent.x) + Math.abs(s.z - ent.z) > 1) e.suivi[h[0]] = { x: ent.x, z: ent.z, t: now }
      // Mika 30/11 : un habitant ne doit jamais rester bloqué. 10 s sans avancer : nouveau chemin (et nouveau point s'il
      // flâne) ; 15 s et personne pour le voir : il rejoint son repère ; 30 s : il le rejoint même devant un joueur
      else if (now - s.t > 10000 && !s.relance) {
        s.relance = true; ent.getNavigation().stop()
        if (sorte == 'jeu') delete e.jeu[h[0]]
      }
      // test bêta 05/12 : « personne pour le voir » = aucun joueur à 80 blocs (à 32, un joueur voyait le saut à 35-60 blocs)
      else if (now - s.t > 15000 && !atheriaHabProche(level, ent.x, ent.y, ent.z, 80) && !atheriaHabProche(level, tx, ty, tz, 80)) {
        if (sorte == 'dormir') ent.discard()
        else atheriaHabRamener(level, e, h[0], ent, tx, ty, tz, 'sans_temoin')
      }
    } catch (err) {
      console.error('[Atheria habitants] ' + v.nom + ' ' + h[0] + ' : ' + err)
    }
  })
}

ServerEvents.tick(event => {
  var server = event.server
  HAB.ms = server.tickCount * 50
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

// riposte : un joueur qui frappe ou tire sur un habitant (même invulnérable dans les murs) est pris pour cible par lui
// s'il se défend, et par les gardes de sa ville à moins de 32 blocs ; ils le lâchent après 30 s ou à plus de 28 blocs
function atheriaHabAlerte(cible, joueur) {
  if (!joueur || !joueur.isPlayer() || joueur.isCreative() || joueur.isSpectator()) return
  var q = atheriaHabQui(cible)
  if (!q) return
  // pendant l'attaque de Longoni, un tir perdu sur un habitant ne retourne pas la garde contre un défenseur
  if (atheriaHabSiege(q)) return
  var v = HAB.villes[q.n], e = HAB.etat[q.n], now = atheriaHabMaintenant()
  e.alerte = e.alerte || {}
  v.habitants.forEach(h => {
    var en = e.ents[h[0]]
    if (!en || !en.isAlive()) return
    var soi = h[0] == q.id
    if (!(soi && atheriaHabRiposte(v, h)) && !(v.metiers[h[3]].garde && en.distanceToSqr(joueur) < 1024)) return
    en.setTarget(joueur); e.alerte[h[0]] = now
  })
}
// un habitant attaqué par un infecté ou une bête : les gardes de sa ville à moins de 24 blocs, sans joueur en vue, s'en chargent
function atheriaHabDefendre(cible, agresseur) {
  var q = atheriaHabQui(cible)
  if (!q || !agresseur.isAlive()) return
  var v = HAB.villes[q.n], e = HAB.etat[q.n]
  v.habitants.forEach(h => {
    var en = e.ents[h[0]]
    if (!en || !en.isAlive() || !v.metiers[h[3]].garde || en.distanceToSqr(agresseur) > 576) return
    var t = en.getTarget()
    if (t == null || !t.isAlive() || !t.isPlayer()) en.setTarget(agresseur)
  })
}
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.AttackEntityEvent', event => {
  try {
    var t = event.getTarget()
    if (t.tags.contains('ahab')) atheriaHabAlerte(t, event.getEntity())
  } catch (err) { console.error('[Atheria habitants] ' + err) }
})
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  try {
    var t = event.getEntity()
    if (!t.tags.contains('ahab')) return
    var a = event.getSource().actual
    // dans les murs, aucun dégât ne passe (Easy NPC laisse passer les coups d'un joueur en créatif, entre autres)
    var q = atheriaHabQui(t)
    var mid = '' + event.getSource().type().msgId()
    // attaque de Longoni (serveur 20/12 : 5 habitants morts, tirs perdus, chien, chutes) : rien ne les blesse jusqu'à la fin
    if (q && mid != 'genericKill' && mid != 'outOfWorld' && atheriaHabSiege(q)) { event.setCanceled(true); return }
    if (q && mid != 'genericKill' && mid != 'outOfWorld' && atheriaHabDansMurs(HAB.villes[q.n], t.x, t.z)) {
      event.setCanceled(true)
      // bêta 6/12 (n°3) : « les coups sur la PAF ne font aucun dégât » ; le joueur sait maintenant pourquoi
      if (a && a.isPlayer() && !a.isCreative() && typeof atheriaProtectionAvis == 'function')
        atheriaProtectionAvis(a, 'Dans l\'enceinte, personne ne tombe sous tes coups. Mais la garde t\'a vu, et elle riposte.')
    }
    // survivants cachés (monstres: false) : aucun infecté ne les blesse, Spore compris (Easy NPC ne retient que les monstres vanilla)
    if (q && HAB.villes[q.n].monstres === false && a && !a.isPlayer() && !a.tags.contains('ahab')) event.setCanceled(true)
    if (a && a.isPlayer()) atheriaHabAlerte(t, a)
    else if (a && a.isLiving() && !a.tags.contains('ahab')) atheriaHabDefendre(t, a)
  } catch (err) { console.error('[Atheria habitants] ' + err) }
})
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.ProjectileImpactEvent', event => {
  try {
    var r = event.getRayTraceResult()
    if (!r || ('' + r.getType()) != 'ENTITY') return
    var t = r.getEntity(), o = event.getProjectile().getOwner()
    if (t && t.tags.contains('ahab') && o && o.isPlayer()) atheriaHabAlerte(t, o)
  } catch (err) { console.error('[Atheria habitants] ' + err) }
})

// survivants cachés (monstres: false) : un infecté ou un mob hostile ne les prend jamais pour cible
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingChangeTargetEvent', event => {
  try {
    var t = event.getNewAboutToBeSetTarget()
    if (!t || !t.tags.contains('ahab')) return
    var m = event.getEntity()
    if (m.isPlayer() || m.tags.contains('ahab')) return
    var q = atheriaHabQui(t)
    if (q && HAB.villes[q.n].monstres === false) event.setCanceled(true)
  } catch (err) { console.error('[Atheria habitants] ' + err) }
})

// ville et identifiant d'un habitant d'après ses étiquettes (ahab, ahab.<ville>, ahab.<id>)
function atheriaHabSiege(q) {
  return q && q.n == 'longoni' && typeof atheriaSiegeEnCours === 'function' && atheriaSiegeEnCours()
}

function atheriaHabQui(ent) {
  if (!ent.tags.contains('ahab')) return null
  var n = null, id = null
  Object.keys(HAB.villes).forEach(v => { if (ent.tags.contains('ahab.' + v)) n = v })
  if (!n) return null
  ent.tags.forEach(t => { t = '' + t; if (t.indexOf('ahab.') == 0 && t != 'ahab' && t != 'ahab.' + n) id = t.substring(5) })
  return id ? { n: n, id: id } : null
}

// aucun clic droit sur un habitant (Mika 25/11) : ni laisse, ni étiquette, ni seau, ni rien d'autre
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$EntityInteract', event => {
  try {
    if (event.getTarget().tags.contains('ahab')) event.setCanceled(true)
  } catch (err) { console.error('[Atheria habitants] ' + err) }
})
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$EntityInteractSpecific', event => {
  try {
    if (event.getTarget().tags.contains('ahab')) event.setCanceled(true)
  } catch (err) { console.error('[Atheria habitants] ' + err) }
})

// un habitant ne vit que dans sa ville active : un habitant rechargé d'un chunk (poussé ou traîné au loin, serveur
// redémarré) alors que sa ville dort, déjà présent ailleurs, ou arrivé dans une autre dimension, n'est pas gardé
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.EntityJoinLevelEvent', event => {
  try {
    var level = event.getLevel()
    if (level.isClientSide()) return
    var ent = event.getEntity()
    if (!ent.tags.contains('ahab')) return
    if (('' + level.dimension) !== 'minecraft:overworld' || !HAB_EN_LIGNE) { event.setCanceled(true); return }
    var q = atheriaHabQui(ent)
    if (!q) return
    var e = HAB.etat[q.n], autre = e.ents[q.id]
    if (!e.actif || (autre && autre.isAlive() && ('' + autre.uuid) != ('' + ent.uuid))) event.setCanceled(true)
  } catch (err) { console.error('[Atheria habitants] ' + err) }
})

// toutes les 10 s, autour de chaque joueur : un habitant hors du champ de sa ville (que la ville ne voit plus) est retiré
ServerEvents.tick(event => {
  var server = event.server
  if (!HAB_EN_LIGNE || server.tickCount % 200 != 57) return
  server.players.forEach(p => {
    p.level.getEntities(null, new HabAABB(p.x - 160, p.level.getMinBuildHeight(), p.z - 160, p.x + 160, p.level.getMaxBuildHeight(), p.z + 160)).forEach(ent => {
      if (!ent.tags.contains('ahab')) return
      if (('' + p.level.dimension) !== 'minecraft:overworld') { ent.discard(); return }
      var q = atheriaHabQui(ent)
      if (!q) return
      var z = HAB.villes[q.n].zone
      if (ent.x < z[0] - 64 || ent.x > z[2] + 64 || ent.z < z[1] - 64 || ent.z > z[3] + 64) ent.discard()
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
