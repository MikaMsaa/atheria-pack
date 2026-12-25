// Atheria : courte cinématique en jeu quand une lune d'Enhanced Celestials 2 se lève (Mika 01/12 : « une courte
// cinématique qui s'adapte au joueur au moment d'un évènement de lune, pas forcément une lune de sang : elle montre
// la lune, le ciel qui change, ce qu'il y a d'intéressant autour du joueur pour cette lune, puis revient sur lui.
// Pas longue, les textes peuvent rester ceux d'Enhanced Celestials »).
//
// Déroulé (10 s, passable en maintenant Espace, rejouée une seule fois par joueur et par lune) :
//   1. La lune (4 s)  : derrière le joueur, la caméra monte doucement et regarde la lune pendant que le ciel prend
//                       sa couleur. Si un relief ou un arbre cache la lune, la caméra monte jusqu'à la voir.
//                       Nom de la lune et phrase d'Enhanced Celestials à l'écran.
//   2. Autour (3,5 s) : selon la lune.
//        lune de sang / super lune de sang : les infectés les plus proches. S'il y en a peu, quelques Dakouane
//                       arrivent par vagues à 20-26 blocs, dans un coin sombre hors des zones sûres (1 puis 1 puis 2,
//                       ou 2-2-2 pour la super lune), jamais plus de 8 en tout dans le plan.
//        lune de récolte : les cultures les plus proches, en plan rasant.
//        lune bleue      : tour lent autour du joueur.
//        super lune / autre : zoom sur la lune.
//   3. Retour (2,5 s) : la caméra revient se poser dans les yeux du joueur, exactement à son regard : il reprend la main
//                       sans saut d'image.
// Le moteur est le mod Récit (atheria-recit) : le scénario est calculé ici pour chaque joueur (sa position, les blocs
// autour, la place de la lune dans le ciel) puis lancé comme les autres cinématiques. Pendant le film le joueur est
// invulnérable (Récit + atheria_cinematiques_protection.js, First Aid compris), les monstres ne le ciblent pas, puis 3 s de grâce.
//
// Quand : dès que la lune commence à se lever (Enhanced Celestials 2 fait monter la couleur du ciel en 5 s).
// La lune se lève à 13300 (kubejs/data/minecraft/.../dimension_settings/overworld.json) : à 12500, l'heure d'origine,
// elle était encore sous l'horizon et le film n'aurait montré que le ciel. Un joueur qui n'a pas le ciel au-dessus de
// lui (grotte, sous-sol), qui conduit, nage, vole, tombe, se bat ou est déjà dans une cinématique la verra dès qu'il en
// sortira, tant que la lune dure. Les joueurs qui se connectent pendant la lune la voient 30 s après leur arrivée.
// Essai : /test lune cine [sang|super|bleue|recolte|superlune] la joue tout de suite, sans changer la lune.

var LCINE = {
  EC2: Java.loadClass('dev.corgitaco.enhancedcelestials2core.EnhancedCelestials'),
  Donnees: Java.loadClass('fr.atheria.recit.Donnees'),
  Cine: Java.loadClass('fr.atheria.recit.Donnees$Cinematique'),
  Protection: Java.loadClass('fr.atheria.recit.Protection'),
  JsonParser: Java.loadClass('com.google.gson.JsonParser'),
  BlockPos: Java.loadClass('net.minecraft.core.BlockPos'),
  Heightmap: Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types'),
  BlockTags: Java.loadClass('net.minecraft.tags.BlockTags'),
  AABB: Java.loadClass('net.minecraft.world.phys.AABB'),
  Mob: Java.loadClass('net.minecraft.world.entity.Mob'),
  LightLayer: Java.loadClass('net.minecraft.world.level.LightLayer'),
  OEIL: 1.62,
  // entrée en douceur (Récit 1.1, Mika 03/12) : la caméra quitte les yeux du joueur et rejoint le plan de la lune
  // pendant que les bandes arrivent ; le film commence après. Les renforts sont décalés d'autant.
  ENTREE: 1.5,
  CLE: 'atheria_lune_vue',
  ATTENTE_CONNEXION_MS: 30000,
  NUIT_LUNE: 13300,
  renforts: [] // { x, z, t } : endroits où des Dakouane sont déjà arrivés pour un film, réutilisés à moins de 48 blocs
}

// Textes d'Enhanced Celestials 2 (fr_fr du mod, super lune : kubejs/assets/enhancedcelestials2defaultlunarevents)
var LCINE_LUNES = {
  'enhancedcelestials2defaultlunarevents:blood_moon': { genre: 'sang', nom: 'Lune de Sang',
    texte: 'La lune de sang se lève... Au loin, on entend les morts bouger.', vagues: [1, 1, 2] },
  'enhancedcelestials2defaultlunarevents:super_blood_moon': { genre: 'sang', nom: 'Super Lune de Sang',
    texte: 'La super lune de sang se lève... Au loin, on entend les morts bouger. Beaucoup.', vagues: [2, 2, 2] },
  'enhancedcelestials2defaultlunarevents:blue_moon': { genre: 'bleue', nom: 'Lune Bleue',
    texte: 'La lune bleue se lève... Ce soir, la chance est avec toi.' },
  'enhancedcelestials2defaultlunarevents:super_blue_moon': { genre: 'bleue', nom: 'Super Lune Bleue',
    texte: 'La super lune bleue se lève... Ce soir, la chance est vraiment avec toi.' },
  'enhancedcelestials2defaultlunarevents:harvest_moon': { genre: 'recolte', nom: 'Lune de Récolte',
    texte: 'La lune des récoltes se lève... Tes cultures vont bien donner.' },
  'enhancedcelestials2defaultlunarevents:super_harvest_moon': { genre: 'recolte', nom: 'Super Lune de Récolte',
    texte: 'La super lune des récoltes se lève... Tes cultures vont donner comme jamais.' },
  'enhancedcelestials2defaultlunarevents:super_moon': { genre: 'zoom', nom: 'Super Lune',
    texte: 'La super lune se lève... Des slimes commencent à sortir.' }
}
var LCINE_ESSAIS = {
  sang: 'enhancedcelestials2defaultlunarevents:blood_moon',
  super: 'enhancedcelestials2defaultlunarevents:super_blood_moon',
  bleue: 'enhancedcelestials2defaultlunarevents:blue_moon',
  recolte: 'enhancedcelestials2defaultlunarevents:harvest_moon',
  superlune: 'enhancedcelestials2defaultlunarevents:super_moon'
}

// ---------- outils ----------
function lcR(v) { return Math.round(v * 100) / 100 }
function lcNorm(x, y, z) { var l = Math.sqrt(x * x + y * y + z * z) || 1; return [x / l, y / l, z / l] }
// angles Minecraft (lacet 0 = sud +Z, 90 = ouest -X ; tangage positif = vers le bas) pour regarder dans la direction d
function lcAngles(dx, dy, dz) {
  var h = Math.sqrt(dx * dx + dz * dz)
  return [lcR(Math.atan2(-dx, dz) * 180 / Math.PI), lcR(-Math.atan2(dy, h) * 180 / Math.PI)]
}
function lcId(holder) {
  try { return '' + holder.unwrapKey().get().location() } catch (e) {}
  var m = ('' + holder).match(/ResourceKey\[[^\]]* \/ ([a-z0-9_.\-]+:[a-z0-9_.\/\-]+)\]/)
  return m ? m[1] : null
}
// position de la lune dans le ciel, comme le jeu la calcule (elle tourne dans le plan est-ouest)
function lcLune(level) {
  var t = level.getDayTime() % 24000
  var d = (t / 24000 - 0.25) % 1
  if (d < 0) d += 1
  var a = (d * 2 + (0.5 - Math.cos(d * Math.PI) / 2)) / 3
  return [Math.sin(2 * Math.PI * a), -Math.cos(2 * Math.PI * a), 0]
}
// un bloc qui arrête la caméra : tout ce qui a une forme (feuilles et vitres comprises) ou un liquide
function lcPlein(level, x, y, z) {
  var pos = new LCINE.BlockPos(Math.floor(x), Math.floor(y), Math.floor(z))
  var st = level.getBlockState(pos)
  if (st.isAir()) return false
  if (!st.getFluidState().isEmpty()) return true
  return !st.getCollisionShape(level, pos).isEmpty()
}
// la caméra tient à cet endroit sans voir l'intérieur d'un bloc (marge de 0,35 bloc)
function lcLibre(level, p) {
  var m = 0.35
  return !lcPlein(level, p[0], p[1], p[2]) &&
    !lcPlein(level, p[0] + m, p[1], p[2]) && !lcPlein(level, p[0] - m, p[1], p[2]) &&
    !lcPlein(level, p[0], p[1] + m, p[2]) && !lcPlein(level, p[0], p[1] - m, p[2]) &&
    !lcPlein(level, p[0], p[1], p[2] + m) && !lcPlein(level, p[0], p[1], p[2] - m)
}
// le trajet entre deux points reste dans l'air (pas de 0,5 bloc)
function lcTrajet(level, a, b) {
  var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
  var n = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dy * dy + dz * dz) / 0.5))
  for (var i = 0; i <= n; i++) {
    var f = i / n
    if (!lcLibre(level, [a[0] + dx * f, a[1] + dy * f, a[2] + dz * f])) return false
  }
  return true
}
function lcChemin(level, pts) {
  for (var i = 0; i < pts.length; i++) if (!lcLibre(level, pts[i])) return false
  for (var j = 0; j + 1 < pts.length; j++) if (!lcTrajet(level, pts[j], pts[j + 1])) return false
  return true
}
// rien ne cache cette direction sur 64 blocs
function lcVue(level, p, d) {
  for (var s = 2; s <= 160; s += 1.5) if (lcPlein(level, p[0] + d[0] * s, p[1] + d[1] * s, p[2] + d[2] * s)) return false
  return true
}
function lcSol(level, x, z) { return level.getHeight(LCINE.Heightmap.MOTION_BLOCKING_NO_LEAVES, Math.floor(x), Math.floor(z)) }
function lcCiel(level, x, z) { return level.getHeight(LCINE.Heightmap.MOTION_BLOCKING, Math.floor(x), Math.floor(z)) }
// lacet / tangage du joueur : Rhino ne voit pas getYRot()/getXRot() sur ServerPlayer (test 02/12), on passe par
// les accesseurs KubeJS, puis par le champ Java en dernier recours
function lcRegard(p) {
  var essais = [() => [p.getYaw(), p.getPitch()], () => [p.yaw, p.pitch], () => [p.getYHeadRot(), p.getViewXRot(1)]]
  for (var i = 0; i < essais.length; i++) {
    try { var r = essais[i](); if (r[0] != null && !isNaN(r[0]) && r[1] != null && !isNaN(r[1])) return [Number(r[0]), Number(r[1])] } catch (e) {}
  }
  return [0, 0]
}
function lcAdd(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k] }

// ---------- conditions ----------
function lcDispo(p) {
  if (typeof atheriaSiegeEnCours === 'function' && atheriaSiegeEnCours()) return 'attaque de Longoni'
  if (typeof atheriaRallyePris === 'function' && atheriaRallyePris(p)) return 'rallye'   // paddock, grille, équipage : après l'épreuve
  // nuit du CHM : elle a son propre film d'ouverture, et sa lune de sang est posée par la soirée (pas de renforts Dakouane en plus)
  if (typeof atheriaChmHeure === 'function' && atheriaChmHeure()) return 'nuit du CHM'
  if (!p.isAlive() || p.isSpectator() || p.isSleeping()) return 'occupé'
  if (('' + p.level.dimension) != 'minecraft:overworld') return 'dimension'
  if (LCINE.Protection.protege(p)) return 'déjà dans une cinématique'
  if (p.isPassenger() || p.isFallFlying() || p.isInWater() || p.isNoGravity()) return 'en mouvement'
  if (!p.onGround()) return 'en l\'air'
  if (p.tickCount - p.getLastHurtByMobTimestamp() < 200 && p.getLastHurtByMobTimestamp() > 0) return 'combat'
  var depuis = p.persistentData.getLong('atheria_lune_connexion')
  if (depuis > 0 && Date.now() - depuis < LCINE.ATTENTE_CONNEXION_MS) return 'vient d\'arriver'
  var level = p.level
  var toit = lcSol(level, p.x, p.z)
  if (toit > p.y + 12) return 'sous terre'
  return null
}

// ---------- plans ----------
// Plan 1 : la lune derrière l'épaule du joueur, la caméra monte jusqu'à la voir
function lcPlanLune(level, P, lune) {
  var E = [P[0], P[1] + LCINE.OEIL, P[2]]
  var vise = lune[1] < 0.12 ? lcNorm(lune[0], 0.12, lune[2]) : lune // sous 7° : on vise juste au-dessus de l'horizon
  var hx = Math.abs(lune[0]) > 0.2 ? (lune[0] > 0 ? -1 : 1) : 0
  var dos = hx != 0 ? [hx, 0, 0] : [0, 0, 1]
  var cote = [0, 0, 1]
  if (hx == 0) cote = [1, 0, 0]
  var base = lcCiel(level, P[0], P[2]) > P[1] + 2 ? [P[0], lcCiel(level, P[0], P[2]) + 0.6, P[2]] : E // sous un toit : on part du toit
  var essais = [[3.5, 1.2], [3.5, -1.2], [2.2, 0.8], [2.2, -0.8], [1.2, 0], [0, 0]]
  for (var i = 0; i < essais.length; i++) {
    var e = essais[i]
    var A = lcAdd(lcAdd(base, dos, e[0]), cote, e[1]); A[1] += 0.6
    var B = lcAdd(lcAdd(base, dos, e[0] * 0.65), cote, e[1] * 0.7); B[1] += 1.8
    if (!lcLibre(level, A) || !lcTrajet(level, A, B)) continue
    // la lune cachée par un relief ou un immeuble, jusqu'à 160 blocs : on monte jusqu'à la voir (30 blocs au plus)
    var monte = 0
    while (monte < 30 && !lcVue(level, [B[0], B[1] + monte, B[2]], vise)) monte += 3
    var C = [B[0], B[1] + monte, B[2]]
    if (monte > 0 && !lcTrajet(level, B, C)) { C = B; monte = 0 }
    var pts = monte > 0 ? [A, B, C] : [A, B]
    return { pts: pts, regard: lcAdd(E, vise, 300), fin: C }
  }
  return { pts: [lcAdd(E, [0, 1, 0], 0.4), lcAdd(E, [0, 1, 0], 1.6)], regard: lcAdd(E, vise, 300), fin: lcAdd(E, [0, 1, 0], 1.6) }
}

// le monstre le plus entouré à moins de 40 blocs (en surface) : centre du groupe et nombre
function lcGroupe(level, P) {
  var box = new LCINE.AABB(P[0] - 40, P[1] - 16, P[2] - 40, P[0] + 40, P[1] + 16, P[2] + 40)
  var liste = level['getEntitiesOfClass(java.lang.Class,net.minecraft.world.phys.AABB)'](LCINE.Mob, box)
  var ms = []
  for (var i = 0; i < liste.size(); i++) {
    var m = liste.get(i)
    if (m.isAlive() && m.isMonster() && m.getY() >= lcSol(level, m.getX(), m.getZ()) - 3) ms.push([m.getX(), m.getY(), m.getZ()])
  }
  if (ms.length == 0) return null
  var meilleur = null, nb = -1
  ms.forEach(a => {
    var n = 0
    ms.forEach(b => { if ((a[0] - b[0]) * (a[0] - b[0]) + (a[2] - b[2]) * (a[2] - b[2]) < 64) n++ })
    if (n > nb) { nb = n; meilleur = a }
  })
  var c = [0, 0, 0], k = 0
  ms.forEach(b => { if ((meilleur[0] - b[0]) * (meilleur[0] - b[0]) + (meilleur[2] - b[2]) * (meilleur[2] - b[2]) < 64) { c[0] += b[0]; c[1] += b[1]; c[2] += b[2]; k++ } })
  return { c: [c[0] / k, c[1] / k, c[2] / k], n: k }
}

// un coin de sol sombre, à découvert, hors zone sûre, à 20-26 blocs, d'où arrivent les renforts
function lcSiteRenfort(level, P, lune) {
  var now = Date.now()
  LCINE.renforts = LCINE.renforts.filter(r => now - r.t < 30000)
  for (var i = 0; i < LCINE.renforts.length; i++) {
    var r = LCINE.renforts[i]
    if ((r.x - P[0]) * (r.x - P[0]) + (r.z - P[2]) * (r.z - P[2]) < 48 * 48) return { x: r.x, y: r.y, z: r.z, reutilise: true }
  }
  var E = [P[0], P[1] + LCINE.OEIL, P[2]]
  var meilleur = null, score = -1
  for (var k = 0; k < 16; k++) {
    var ang = k * Math.PI / 8
    var dx = Math.cos(ang), dz = Math.sin(ang)
    for (var dist = 26; dist >= 20; dist -= 3) {
      var x = Math.floor(P[0] + dx * dist) + 0.5, z = Math.floor(P[2] + dz * dist) + 0.5
      var y = lcSol(level, x, z)
      if (Math.abs(y - P[1]) > 10) continue
      if (typeof atheriaZoneSure == 'function' && atheriaZoneSure(level, x, z)) continue
      if (lcPlein(level, x, y, z) || lcPlein(level, x, y + 1, z) || !lcPlein(level, x, y - 1, z)) continue
      if (!level.getBlockState(new LCINE.BlockPos(Math.floor(x), y - 1, Math.floor(z))).getFluidState().isEmpty()) continue
      var lum = level.getBrightness(LCINE.LightLayer.BLOCK, new LCINE.BlockPos(Math.floor(x), y, Math.floor(z)))
      if (lum > 7) continue
      // de préférence du côté de la lune (Mika 04/12 : « elle ne montre pas les bons éléments ») : la nuit est noire,
      // les infectés ne se voient qu'en silhouettes devant le ciel rouge ; et bien visible depuis le joueur
      var s = (1 + (dx * lune[0])) * 2 + (lcTrajet(level, [E[0], E[1] + 2, E[2]], [x, y + 1.6, z]) ? 3 : 0) + Math.random() * 0.5
      if (s > score) { score = s; meilleur = { x: x, y: y, z: z } }
      break
    }
  }
  return meilleur
}

// Plan 2 : vers une cible au sol (monstres, cultures), la caméra glisse sur le côté en la regardant
function lcPlanCible(level, P, C, haut) {
  var E = [P[0], P[1] + LCINE.OEIL, P[2]]
  var u = lcNorm(C[0] - P[0], 0, C[2] - P[2]), perp = [-u[2], 0, u[0]]
  var dist = Math.sqrt((C[0] - P[0]) * (C[0] - P[0]) + (C[2] - P[2]) * (C[2] - P[2]))
  var avance = Math.min(6, dist * 0.3)
  var essais = [[1, haut], [-1, haut], [1, haut + 3], [-1, haut + 3], [0, haut + 6]]
  for (var i = 0; i < essais.length; i++) {
    var s = essais[i][0], h = essais[i][1]
    var A = lcAdd(lcAdd(E, u, avance * 0.6), perp, 2.5 * s); A[1] += h
    var B = lcAdd(lcAdd(E, u, avance), perp, -1 * s); B[1] += h + 0.6
    if (lcChemin(level, [A, B])) return { pts: [A, B], regard: [C[0], C[1] + 1, C[2]] }
  }
  return null
}

function lcCultures(level, P) {
  var cul = []
  for (var dx = -24; dx <= 24; dx += 2) for (var dz = -24; dz <= 24; dz += 2) {
    var x = Math.floor(P[0]) + dx, z = Math.floor(P[2]) + dz
    var y = lcCiel(level, x, z)
    for (var dy = 0; dy >= -1; dy--) {
      var st = level.getBlockState(new LCINE.BlockPos(x, y + dy, z))
      if (st.is(LCINE.BlockTags.CROPS)) { cul.push([x + 0.5, y + dy, z + 0.5]); break }
    }
  }
  if (cul.length == 0) return null
  cul.sort((a, b) => ((a[0] - P[0]) * (a[0] - P[0]) + (a[2] - P[2]) * (a[2] - P[2])) - ((b[0] - P[0]) * (b[0] - P[0]) + (b[2] - P[2]) * (b[2] - P[2])))
  var c = [0, 0, 0], n = Math.min(8, cul.length)
  for (var i = 0; i < n; i++) { c[0] += cul[i][0]; c[1] += cul[i][1]; c[2] += cul[i][2] }
  return [c[0] / n, c[1] / n, c[2] / n]
}

// tour lent autour du joueur (60°), à hauteur d'épaule plus 2 blocs
function lcPlanTour(level, P, depart) {
  var E = [P[0], P[1] + LCINE.OEIL, P[2]]
  for (var q = 0; q < 4; q++) for (var r = 4.5; r >= 2.5; r -= 1) for (var sens = 1; sens >= -1; sens -= 2) {
    var pts = []
    for (var k = 0; k < 4; k++) {
      var a = depart + q * Math.PI / 2 + sens * k * Math.PI / 9
      pts.push([E[0] + Math.cos(a) * r, E[1] + 1.8, E[2] + Math.sin(a) * r])
    }
    if (lcChemin(level, pts)) return { pts: pts, regard: [E[0], E[1] - 0.2, E[2]] }
  }
  return null
}

// Plan 3 : de derrière le joueur jusqu'au-dessus de son épaule droite, dans l'axe de son regard. Récit 1.1 finit
// le trajet tout seul (retour en douceur vers la caméra de jeu : yeux, ou épaule de Shoulder Surfing par défaut).
function lcPlanRetour(level, P, lacet, tangage) {
  var r = lacet * Math.PI / 180
  var avant = [-Math.sin(r), 0, Math.cos(r)]
  var droite = [-Math.cos(r), 0, -Math.sin(r)]
  var O = [P[0], P[1] + LCINE.OEIL, P[2]]
  var E = lcAdd(lcAdd(O, avant, -2.4), droite, 0.7); E[1] += 0.3
  if (!lcTrajet(level, O, E)) E = O
  var essais = [[4, 2.2], [2.8, 1.6], [1.6, 1], [0.8, 0.6], [0, 1.2]]
  for (var i = 0; i < essais.length; i++) {
    var A = lcAdd(E, avant, -essais[i][0]); A[1] += essais[i][1]
    var M = lcAdd(E, avant, -essais[i][0] * 0.35); M[1] += essais[i][1] * 0.25
    if (!lcChemin(level, [A, M, E])) continue
    var cible = lcAdd(E, avant, 8)
    var a1 = lcAngles(cible[0] - A[0], cible[1] - A[1], cible[2] - A[2])
    var a2 = lcAngles(cible[0] - M[0], cible[1] - M[1], cible[2] - M[2])
    return [
      { pos: A, lacet: a1[0], tangage: a1[1] },
      { pos: M, lacet: lcR((a2[0] + lacet) / 2), tangage: lcR((a2[1] + tangage) / 2) },
      { pos: E, lacet: lcR(lacet), tangage: lcR(tangage) }
    ]
  }
  return [{ pos: E, lacet: lcR(lacet), tangage: lcR(tangage) }, { pos: E, lacet: lcR(lacet), tangage: lcR(tangage) }]
}

// ---------- scénario ----------
function lcScenario(p, idLune) {
  var level = p.level
  var info = LCINE_LUNES[idLune] || { genre: 'zoom', nom: 'Lune', texte: '' }
  var P = [p.x, p.y, p.z]
  var rel = v => [lcR(v[0] - P[0]), lcR(v[1] - P[1]), lcR(v[2] - P[2])]
  var lune = lcLune(level)
  var plans = [], ev = [], renfort = null, t = 0
  var coupe = at => { ev.push({ t: lcR(at - 0.25), fondu: 'fermeture', duree: 0.25 }); ev.push({ t: lcR(at), fondu: 'ouverture', duree: 0.35 }) }

  // 1. la lune
  var p1 = lcPlanLune(level, P, lune)
  plans.push({ duree: 4, doux: true, regard: rel(p1.regard), points: p1.pts.map(v => ({ pos: rel(v) })) })
  // pas de grand titre (Mika 04/12 : « le gros LUNE DE SANG gâche tout, le petit texte suffit »)
  if (info.texte) ev.push({ t: 0.6, texte: info.texte, duree: 6.4 })
  t = 4

  // 2. autour du joueur
  var p2 = null
  if (info.genre == 'sang') {
    var g = lcGroupe(level, P)
    var vagues = info.vagues || [1, 1, 2]
    var deja = g ? g.n : 0
    if (deja < 4) {
      var site = lcSiteRenfort(level, P, lune)
      if (site) {
        var total = 0
        var plan = vagues.map(n => { var k = Math.max(0, Math.min(n, 8 - deja - total)); total += k; return k })
        if (site.reutilise) plan = [0, 0, 0]
        renfort = { site: site, vagues: plan }
        g = { c: [site.x, site.y, site.z], n: deja + total }
      }
    }
    if (g) p2 = lcPlanCible(level, P, g.c, 0.5)
    ev.push({ t: t + 0.4, son: 'minecraft:entity.zombie.ambient', volume: 0.7, hauteur: 0.8 })
    ev.push({ t: t + 2.0, son: 'minecraft:entity.zombie.ambient', volume: 0.9, hauteur: 0.7 })
  } else if (info.genre == 'recolte') {
    var c = lcCultures(level, P)
    if (c) p2 = lcPlanCible(level, P, c, 0.4)
  } else if (info.genre == 'bleue') {
    p2 = lcPlanTour(level, P, Math.atan2(-lune[2], -lune[0]))
  }
  if (p2) {
    coupe(t)
    plans.push({ duree: 3.5, doux: true, regard: rel(p2.regard), points: p2.pts.map(v => ({ pos: rel(v) })) })
  } else {
    // zoom lent sur la lune depuis le dernier point du plan 1 (super lune, ou rien d'autre à montrer)
    var F = p1.fin
    var F2 = [F[0], F[1] + 0.4, F[2]]
    if (!lcTrajet(level, F, F2)) F2 = F
    plans.push({ duree: 3.5, doux: true, regard: rel(p1.regard), points: [{ pos: rel(F), fov: 70 }, { pos: rel(F2), fov: 30 }] })
  }
  t += 3.5

  // 3. retour derrière le joueur (Récit le ramène ensuite à la caméra de jeu)
  coupe(t)
  var rg = lcRegard(p)
  var p3 = lcPlanRetour(level, P, rg[0], rg[1])
  plans.push({ duree: 2.5, doux: true, points: p3.map(o => ({ pos: rel(o.pos), lacet: o.lacet, tangage: o.tangage })) })
  t += 2.5

  var s = {
    _aide: 'Cinématique de lune calculée par kubejs/server_scripts/atheria_lunes_cinematique.js pour ' + p.username + ' (' + idLune + ')',
    // montrer_joueur : on voit le joueur sous la lune, comme en jeu à l'épaule
    passable: 'toujours', origine: 'joueur', attente: 0, entree: LCINE.ENTREE, bandes: true, debut_noir: false, eviter_sol: false,
    montrer_joueur: true, plans: plans, evenements: ev
  }
  return { scenario: s, duree: t, renfort: renfort, plan2: renfort ? 4 : -1 }
}

// vagues de Dakouane pendant le plan 2 (le joueur est protégé par Récit pendant le film)
function lcRenforts(server, level, r) {
  if (!r) return
  LCINE.renforts.push({ x: r.site.x, y: r.site.y, z: r.site.z, t: Date.now() })
  var types = (typeof ATHERIA_HORDE == 'object' && ATHERIA_HORDE.dakouane) ? ATHERIA_HORDE.dakouane : ['minecraft:zombie']
  r.vagues.forEach((n, i) => {
    server.scheduleInTicks(Math.round((LCINE.ENTREE + 4.2 + i * 1.0) * 20), () => {
      for (var k = 0; k < n; k++) {
        var x = r.site.x + (Math.random() * 6 - 3), z = r.site.z + (Math.random() * 6 - 3)
        var y = lcSol(level, x, z)
        if (Math.abs(y - r.site.y) > 3 || lcPlein(level, x, y, z) || lcPlein(level, x, y + 1, z)) { x = r.site.x; z = r.site.z; y = r.site.y }
        server.runCommandSilent('execute in minecraft:overworld positioned ' + lcR(x) + ' ' + y + ' ' + lcR(z) +
          ' run summon ' + types[Math.floor(Math.random() * types.length)] + ' ~ ~ ~ {Tags:["atheria_lune"],PersistenceRequired:0b}')
      }
    })
  })
}

function lcLancer(p, idLune) {
  var r = lcScenario(p, idLune)
  var json = JSON.stringify(r.scenario)
  var nom = 'lune_' + ('' + p.username).toLowerCase()
  var def = LCINE.JsonParser.parseString(json).getAsJsonObject()
  LCINE.Donnees.CINEMATIQUES.put(nom, new LCINE.Cine(json, r.duree, 'toujours', def))
  atheriaCineEcranLibre(p)
  if (!LCINE.Protection.lancerCinematique(p, nom)) return false
  if (typeof atheriaCineProteger == 'function') atheriaCineProteger(p, 1) // invulnérable dès ce tick, Récit prend le relais
  lcRenforts(p.server, p.level, r.renfort)
  // musique de la lune de sang (sans soirée live en cours, qui garde la sienne)
  if ((LCINE_LUNES[idLune] || {}).genre == 'sang' && typeof atheriaLiveEtat === 'function' && !atheriaLiveEtat(p.server)) p.sendData('atheria_musique', { m: 'lune_sang' })
  console.info('[Atheria] cinématique de lune ' + idLune + ' pour ' + p.username + ' (' + r.scenario.plans.length + ' plans' + (r.renfort ? ', renforts ' + r.renfort.vagues.join('+') : '') + ')')
  return true
}

// ---------- déclenchement ----------
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 20 != 7) return
  var level = server.overworld()
  var f = LCINE.EC2.lunarForecastWorldData(level).orElse(null)
  if (!f) return
  var actif = false
  try { actif = f.isEventActive() && f.getBlend() > 0.01 } catch (e) { return }
  if (!actif) return
  var id = lcId(f.currentLunarEventHolder())
  if (!id || id == 'enhancedcelestials2core:default') return
  var cle = id + '@' + Math.floor(level.getDayTime() / 24000)
  server.players.forEach(p => {
    try {
      if (('' + p.persistentData.getString(LCINE.CLE)) == cle) return
      if (lcDispo(p)) return
      if (lcLancer(p, id)) p.persistentData.putString(LCINE.CLE, cle)
    } catch (e) {
      console.error('[Atheria] cinématique de lune pour ' + p.username + ' : ' + e)
      p.persistentData.putString(LCINE.CLE, cle) // pas de nouvel essai à chaque seconde si quelque chose casse
    }
  })
})

PlayerEvents.loggedIn(event => {
  event.player.persistentData.putLong('atheria_lune_connexion', Date.now())
})

// La lune se lève désormais à 13300 : le calendrier déjà calculé (100 jours) gardait 12500. Recalcul une seule fois.
ServerEvents.loaded(event => {
  var server = event.server
  if (server.persistentData.getInt('atheria_lune_nuit') == LCINE.NUIT_LUNE) return
  try {
    var f = LCINE.EC2.lunarForecastWorldData(server.overworld()).orElse(null)
    if (f) { f.recomputeForecast(); console.info('[Atheria] calendrier des lunes recalculé (lever à ' + LCINE.NUIT_LUNE + ')') }
    server.persistentData.putInt('atheria_lune_nuit', LCINE.NUIT_LUNE)
  } catch (e) {
    console.error('[Atheria] recalcul du calendrier des lunes : ' + e)
  }
})

// /test lune cine [genre] (atheria_test.js) : jouer le film tout de suite, sans changer la lune
function atheriaLuneCineEssai(p, genre) {
  var id = LCINE_ESSAIS[genre] || LCINE_ESSAIS.sang
  return lcLancer(p, id)
}
