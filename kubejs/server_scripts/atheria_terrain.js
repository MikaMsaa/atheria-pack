// Atheria - petits outils de terrain partagés (revue du 16/12 : largages, avant-postes, voyage vers Sada).
// La carte est gelée : rien de ce qui se pose en jeu ne doit remplacer un bloc de la carte, ni atterrir sur un toit,
// dans un arbre ou dans l'eau. Ces fonctions cherchent un VRAI sol : un bloc plein, à ciel ouvert, sans vide dessous.
var TERRAIN = {
  BP: Java.loadClass('net.minecraft.core.BlockPos'),
  HM: Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types'),
  refus: /leaves|_log$|_wood$|_stem$|hyphae|_planks$|_slab$|_stairs$|glass|scaffolding|_wool$|_carpet$|_fence|_wall$|bars$|trapdoor|_door$|^minecraft:(barrel|chest|hay_block|campfire|beacon|iron_block)$|^mts:|^create:/
}

function atheriaTerrainId(st) { return '' + st.getBlock().builtInRegistryHolder().key().location() }

// hauteur du premier bloc libre au-dessus d'un vrai sol en (x, z), ou -9999 :
//  - le tronçon est chargé, pas d'eau ni de lave ;
//  - le bloc du dessous est plein et n'est ni un toit, ni un arbre, ni une construction légère (planches, dalles, verre) ;
//  - rien de creux dans les 6 blocs sous lui (un toit, un pont ou une branche ont du vide dessous) ; les toits d'immeubles
//    pleins se refusent à part, par atheriaSolBas ;
//  - la case elle-même et celle du dessus sont libres (air, herbe, neige fine).
function atheriaSolFranc(level, x, z) {
  var BP = TERRAIN.BP
  if (!level.isLoaded(BP.containing(x, 64, z))) return -9999
  var y = level.getHeight(TERRAIN.HM.MOTION_BLOCKING_NO_LEAVES, x, z)
  if (y <= level.getMinBuildHeight() + 8) return -9999
  for (var h = 0; h <= 1; h++) {
    var ici = level.getBlockState(BP.containing(x, y + h, z))
    if (!ici.getFluidState().isEmpty() || !(ici.isAir() || ici.canBeReplaced())) return -9999
  }
  var dessous = BP.containing(x, y - 1, z), sol = level.getBlockState(dessous)
  if (!sol.getFluidState().isEmpty() || !sol.isSolidRender(level, dessous) || TERRAIN.refus.test(atheriaTerrainId(sol))) return -9999
  for (var d = 2; d <= 7; d++) {
    var pos = BP.containing(x, y - d, z), st = level.getBlockState(pos)
    if (st.getCollisionShape(level, pos).isEmpty()) return -9999
  }
  return y
}

// le niveau du sol autour de (x, z) : les immeubles de la carte sont souvent PLEINS (pas de vide sous le toit), alors on
// compare au voisinage. On prend une hauteur basse (le 15e centile de 81 relevés sur 33 blocs de côté) : la rue, la cour,
// le champ. Renvoie -9999 si la zone n'est pas chargée.
function atheriaSolNiveau(level, x, z) {
  var BP = TERRAIN.BP, hs = []
  for (var dx = -16; dx <= 16; dx += 4) for (var dz = -16; dz <= 16; dz += 4) {
    if (!level.isLoaded(BP.containing(x + dx, 64, z + dz))) continue
    hs.push(level.getHeight(TERRAIN.HM.MOTION_BLOCKING_NO_LEAVES, x + dx, z + dz))
  }
  if (hs.length < 20) return -9999
  hs.sort((a, b) => a - b)
  return hs[Math.floor(hs.length * 0.15)]
}

// vrai si la hauteur y en (x, z) est bien au niveau du sol du voisinage (3 blocs de marge : talus, trottoir, pente douce)
function atheriaSolBas(level, x, y, z) {
  var n = atheriaSolNiveau(level, x, z)
  return n != -9999 && y <= n + 3
}

// la hauteur où l'on marche en (x, z) quand on vient d'un sol à la hauteur yRef : la case libre la plus proche de yRef
// (à « marge » blocs au plus vers le bas, « margeHaut » vers le haut, le bas d'abord) qui a un appui dessous. Sert à ce qui doit suivre le sol sous un
// auvent ou un arbre, là où la carte des hauteurs donnerait le toit. -9999 si rien (intérieur d'un mur, vide, eau).
function atheriaSolAHauteur(level, x, yRef, z, marge, margeHaut) {
  var BP = TERRAIN.BP
  if (!level.isLoaded(BP.containing(x, 64, z))) return -9999
  var vide = y => { var pos = BP.containing(x, y, z), st = level.getBlockState(pos); return st.getFluidState().isEmpty() && st.getCollisionShape(level, pos).isEmpty() }
  for (var d = 0; d <= marge; d++) {
    if (vide(yRef - d) && !vide(yRef - d - 1)) return level.getFluidState(BP.containing(x, yRef - d - 1, z)).isEmpty() ? yRef - d : -9999
    if (d > 0 && d <= (margeHaut == null ? marge : margeHaut) && vide(yRef + d) && !vide(yRef + d - 1)) return yRef + d
  }
  return -9999
}

// où faire sortir un infecté autour d'un point d'intérêt : au sol du quartier, pas sur le toit d'un immeuble voisin
// d'où il ne redescendrait pas. Renvoie la hauteur, ou -9999 (eau, toit, zone non chargée).
function atheriaSolSortie(level, x, z) {
  var BP = TERRAIN.BP
  if (!level.isLoaded(BP.containing(x, 64, z))) return -9999
  var y = level.getHeight(TERRAIN.HM.MOTION_BLOCKING_NO_LEAVES, x, z)
  if (!level.getFluidState(BP.containing(x, y - 1, z)).isEmpty()) return -9999
  return atheriaSolBas(level, x, y, z) ? y : -9999
}

// un carré de (2r+1) de côté, plat (même hauteur partout) et franc, centré sur (x, z) : sa hauteur, ou -9999
function atheriaSolPlat(level, x, z, r) {
  var y = atheriaSolFranc(level, x, z)
  if (y == -9999) return -9999
  for (var dx = -r; dx <= r; dx++) for (var dz = -r; dz <= r; dz++) {
    if (dx == 0 && dz == 0) continue
    if (atheriaSolFranc(level, x + dx, z + dz) != y) return -9999
  }
  return y
}

// le sol plat le plus proche de (x, z) dans un rayon donné (spirale), ou null : { x, y, z }
function atheriaSolPlatProche(level, x, z, r, rayon) {
  for (var d = 0; d <= rayon; d++) {
    for (var dx = -d; dx <= d; dx++) for (var dz = -d; dz <= d; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) != d) continue
      var y = atheriaSolPlat(level, x + dx, z + dz, r)
      if (y != -9999 && atheriaSolBas(level, x + dx, y, z + dz)) return { x: x + dx, y: y, z: z + dz }
    }
  }
  return null
}

// charge un carré de tronçons le temps d'un travail : fn() est appelée 3 s plus tard, puis les tronçons sont relâchés
function atheriaTerrainCharger(server, x1, z1, x2, z2, fn) {
  var zone = Math.min(x1, x2) + ' ' + Math.min(z1, z2) + ' ' + Math.max(x1, x2) + ' ' + Math.max(z1, z2)
  server.runCommandSilent('forceload add ' + zone)
  server.scheduleInTicks(60, () => {
    try { fn() } catch (x) { console.error('[Atheria terrain] ' + x) }
    server.scheduleInTicks(20, () => server.runCommandSilent('forceload remove ' + zone))
  })
}

// couleur 0xRRGGBB -> « [r,g,b] » pour une particule de poussière
function atheriaRvbPoussiere(c) {
  return '[' + (((c >> 16) & 255) / 255).toFixed(2) + ',' + (((c >> 8) & 255) / 255).toFixed(2) + ',' + ((c & 255) / 255).toFixed(2) + ']'
}

// un joueur qui compte autour d'une caisse ou d'un avant-poste : vivant, debout (pas à terre), dans l'Overworld,
// ni créatif ni spectateur
function atheriaJoueurDebout(p) {
  if (!p.isAlive() || p.isSpectator() || p.isCreative() || String(p.level.dimension) != 'minecraft:overworld') return false
  return !(typeof atheriaATerre === 'function' && atheriaATerre(p))
}

// Les alliances présentes parmi « joueurs » (déjà filtrés par distance) : { id: { a: {id, nom}, joueurs: [], seul } }.
// Un nouveau venu encore protégé du PvP (5 premières heures) ne peut ni être délogé ni déloger personne : dès qu'une
// alliance non protégée est là, il ne compte plus (il ne bloque pas une caisse ou un avant-poste derrière sa protection).
function atheriaPresences(joueurs) {
  var pres = {}
  joueurs.forEach(q => {
    var a = typeof atheriaAlliance === 'function' ? atheriaAlliance(q) : { id: String(q.uuid), nom: String(q.username) }
    var protege = typeof atheriaPvpProtectionMin === 'function' && atheriaPvpProtectionMin(q) > 0
    if (!pres[a.id]) pres[a.id] = { a: a, joueurs: [], seul: a.id == String(q.uuid), libres: 0 }
    pres[a.id].joueurs.push(q)
    if (!protege) pres[a.id].libres++
  })
  var ids = Object.keys(pres)
  if (ids.length > 1 && ids.some(id => pres[id].libres > 0)) ids.forEach(id => { if (pres[id].libres == 0) delete pres[id] })
  return pres
}
