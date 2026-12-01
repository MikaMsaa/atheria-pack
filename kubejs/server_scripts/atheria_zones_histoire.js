// Atheria - zones ouvertes selon l'histoire (lot de gameplay 2, Mika 27/11 : « accès aux zones selon l'histoire / PNJ »).
// Un joueur qui entre dans une zone encore fermée pour lui est ramené là où il était juste avant, avec un message à l'écran.
// Règle du récit : « pas de blocage irréversible ». Chaque zone a plusieurs façons de s'ouvrir, et le passe-partout
// d'Eniy (atheria:passe_eniy, 150 bons, 1 par joueur et par semaine) ouvre une fois pour toutes une zone qui l'accepte.
// Les contours viennent du fil de la carte (carte figée) ; une zone sans contour ne fait rien.
//   boites : [x1, y1, z1, x2, y2, z2] dans le monde normal (bornes comprises)
//   ouverte(p) : vrai si l'histoire du joueur ouvre la zone ; passe : le passe-partout l'ouvre aussi ;
//   retenir : la zone reste ouverte une fois entré ; eau : on peut nager dans la zone (plage)
// Contours : fil de la carte, carte figée gel-carte-20261130-visite2 (40062), modpack/docs/zones-verrouillage-carte-20261130.md.
var ZH_HAUT = 320, ZH_BAS = -64
// les galeries : tout ce qui est sous y 61 dans ces rectangles (station des veilleurs, galerie ouest, tunnel du tram)
var ZH_GALERIES = [
  [2499, -3011, 2542, -2990], [2512, -3024, 2515, -3011], [2534, -3003, 2537, -2999], [2448, -3026, 2495, -2961],
  [2400, -3008, 2447, -2997], [2350, -3008, 2399, -2950], [2300, -2956, 2349, -2910], [2250, -2923, 2299, -2863],
  [2200, -2870, 2249, -2809], [2150, -2819, 2199, -2752], [2100, -2772, 2149, -2752], [2050, -2780, 2099, -2724], [2000, -2780, 2049, -2723],
  [2455, -2960, 2480, -2881], [2453, -2880, 2460, -2721], [2453, -2720, 2493, -2641], [2488, -2640, 2522, -2561],
  [2517, -2560, 2522, -2241], [2517, -2240, 2533, -2161], [2528, -2160, 2555, -2081], [2550, -2080, 2580, -1996]
].map(r => [r[0], ZH_BAS, r[1], r[2], 60, r[3]])

function atheriaZoneMarque(p, nom) {
  return p.tags.contains(nom) || p.stages.has(nom)
}

var ZONES_HISTOIRE = [
  {
    // toute la terre ferme de Petite-Terre, sans toucher Grande-Terre ; on peut nager jusqu'à la plage (exploit « Léon Marchand »)
    cle: 'petite_terre', nom: 'Petite-Terre', passe: false, eau: true,
    boites: [[3216, ZH_BAS, -1810, 5200, ZH_HAUT, -200], [3500, ZH_BAS, -199, 5200, ZH_HAUT, 64]],
    ouverte: p => atheriaZoneMarque(p, 'traversee_ok'),
    refus: 'Personne ne débarque à Petite-Terre sans traversée organisée. Chapitre 5 : la barge, le kwassa ou la pirogue.'
  },
  {
    // la tour Somaco (accueil et bureaux, ch5_4 et ch5_5) et le laboratoire central (ch5_6) ; le badge est sur le parking
    cle: 'somaco', nom: 'le bâtiment Somaco', passe: true, retenir: true,
    boites: [[4162, 70, -691, 4189, 96, -673], [4186, 62, -633, 4213, 85, -608]],
    ouverte: p => atheriaCompter(p, 'atheria:badge_somaco') > 0,
    refus: 'Le lecteur de badge clignote en rouge. Il faut le badge Somaco, ou un passe-partout d\'Eniy.'
  },
  {
    // ouvertes à qui a rencontré Kamel au chapitre 1 (clé des galeries), quel que soit son choix ensuite
    cle: 'galeries', nom: 'les galeries de Longoni', passe: true,
    boites: ZH_GALERIES,
    ouverte: p => atheriaZoneMarque(p, 'q_ch1_kamel') || atheriaZoneMarque(p, 'choix_ch1_passeurs') || atheriaZoneMarque(p, 'choix_ch1_paf') ||
      atheriaCompter(p, 'atheria:cle_galeries') > 0 || atheriaCompter(p, 'atheria:carte_galeries') > 0,
    refus: 'La grille des galeries est cadenassée. Kamel en a la clé, à l\'entrée des galeries ; Eniy vend un passe-partout.'
  },
  {
    // l'intérieur du CHM, toutes hauteurs (héliport compris) ; le parvis et la voie des ambulances restent ouverts
    cle: 'chm', nom: 'le CHM', passe: false,
    boites: [[2870, ZH_BAS, -1297, 2944, ZH_HAUT, -1245], [2883, 77, -1244, 2887, 81, -1230], [2876, ZH_BAS, -1229, 2911, ZH_HAUT, -1188]],
    ouverte: p => atheriaZoneMarque(p, 'acte_5'),
    refus: 'Les portes du CHM sont barricadées de l\'intérieur. Elles ne s\'ouvriront que pour la dernière nuit.'
  }
]
var ZONES_HISTOIRE_REGLAGES = { periode: 10, pause: 3000 }

function atheriaZoneDedans(z, p) {
  var x = p.x, y = p.y, zz = p.z
  return z.boites.some(b => x >= Math.min(b[0], b[3]) && x < Math.max(b[0], b[3]) + 1 && y >= Math.min(b[1], b[4]) && y < Math.max(b[1], b[4]) + 1 && zz >= Math.min(b[2], b[5]) && zz < Math.max(b[2], b[5]) + 1)
}

// hauteur du sol, tronçon chargé au besoin (sinon la carte des hauteurs répond -64)
function atheriaZoneSol(level, x, z) {
  level.getChunk(x >> 4, z >> 4)
  return atheriaHauteur(level, x, z) + 1
}

// le point juste hors de la zone le plus proche du joueur (hors de toutes ses boîtes)
function atheriaZoneSortie(z, p) {
  var x = Math.floor(p.x), zz = Math.floor(p.z), mieux = null
  z.boites.forEach(b => {
    var x1 = Math.min(b[0], b[3]), x2 = Math.max(b[0], b[3]), z1 = Math.min(b[2], b[5]), z2 = Math.max(b[2], b[5])
    if (x < x1 || x > x2 || zz < z1 || zz > z2) return
    ;[[x1 - 2, zz, x - x1], [x2 + 2, zz, x2 - x], [x, z1 - 2, zz - z1], [x, z2 + 2, z2 - zz]].forEach(c => {
      var y = atheriaZoneSol(p.level, c[0], c[1])
      var dedans = z.boites.some(o => c[0] >= Math.min(o[0], o[3]) && c[0] <= Math.max(o[0], o[3]) && c[1] >= Math.min(o[2], o[5]) && c[1] <= Math.max(o[2], o[5]) && y >= Math.min(o[1], o[4]) && y <= Math.max(o[1], o[4]))
      // le plus proche, en évitant les toits : l'écart de hauteur compte aussi
      var cout = c[2] + Math.abs(y - p.y)
      if (!dedans && (!mieux || cout < mieux[2])) mieux = [c[0], c[1], cout]
    })
  })
  return mieux || [x, zz]
}

function atheriaZoneOuverte(z, p) {
  if (p.tags.contains('atheria_ouvert_' + z.cle)) return true
  var ok = true
  try { ok = !!z.ouverte(p) } catch (e) { }
  if (ok && z.retenir) p.addTag('atheria_ouvert_' + z.cle) // le badge peut se perdre ou se voler : la porte reste ouverte
  return ok
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % ZONES_HISTOIRE_REGLAGES.periode != 3) return
  server.players.forEach(p => {
    if (p.isSpectator() || p.isCreative() || String(p.level.dimension) != 'minecraft:overworld') return
    var pd = p.persistentData, fermee = null
    for (var i = 0; i < ZONES_HISTOIRE.length; i++) {
      var z = ZONES_HISTOIRE[i]
      if (z.boites.length == 0 || (z.eau && p.isInWater()) || !atheriaZoneDedans(z, p) || atheriaZoneOuverte(z, p)) continue
      if (z.passe && atheriaRetirer(p, 'atheria:passe_eniy', 1) == 1) {
        p.addTag('atheria_ouvert_' + z.cle)
        atheriaHudBanniere(p, 'signal', 'PASSE-PARTOUT D\'ENIY', null, 'Le passe-partout fait son office : ' + z.nom + ' t\'est ouvert pour de bon. « Satisfait ou satisfait. »')
        console.info('[Atheria zones] ' + p.username + ' ouvre ' + z.cle + ' avec le passe-partout')
        continue
      }
      fermee = z
      break
    }
    if (!fermee) {
      // dernière position sûre (au sol ou dans l'eau, jamais en pleine chute), pour y ramener le joueur s'il entre dans une zone fermée
      if (!p.onGround() && !p.isInWater() && !p.isPassenger() && !p.level.getBlockState(ATHERIA_BP.containing(p.x, p.y - 0.2, p.z)).isSolid()) return
      pd.putDouble('atheria_zone_x', p.x); pd.putDouble('atheria_zone_y', p.y); pd.putDouble('atheria_zone_z', p.z)
      pd.putBoolean('atheria_zone_ok', true)
      return
    }
    if (p.isPassenger()) p.stopRiding()
    var sx = pd.getDouble('atheria_zone_x'), sy = pd.getDouble('atheria_zone_y'), sz = pd.getDouble('atheria_zone_z')
    if (pd.getBoolean('atheria_zone_ok') && (sx - p.x) * (sx - p.x) + (sz - p.z) * (sz - p.z) < 48 * 48 && sy > -60) p.teleportTo(sx, sy, sz)
    else {
      // téléporté ou pas de position sûre proche : on sort par le bord le plus proche de la zone, en surface
      var sortie = atheriaZoneSortie(fermee, p)
      p.teleportTo(sortie[0] + 0.5, atheriaZoneSol(p.level, sortie[0], sortie[1]), sortie[1] + 0.5)
    }
    p.setDeltaMovement(Java.loadClass('net.minecraft.world.phys.Vec3').ZERO)
    var t = Date.now()
    if (t - pd.getLong('atheria_zone_msg') > ZONES_HISTOIRE_REGLAGES.pause) {
      pd.putLong('atheria_zone_msg', t)
      atheriaHudBanniere(p, 'danger', 'ACCÈS FERMÉ', fermee.nom.charAt(0).toUpperCase() + fermee.nom.slice(1), fermee.refus)
    }
  })
})

// Le badge Somaco (ch5_4) : sur le squelette d'Idriss, au parking de la grande halle du campus, hors de la tour et du laboratoire.
// Clic droit sur le crâne : le badge, une fois par joueur (fil de la carte : décor posé autour du crâne).
var BADGE_SOMACO = { crane: [4270, 71, -708] }
BlockEvents.rightClicked(event => {
  if ('' + event.hand != 'MAIN_HAND') return
  var b = event.block, p = event.player, c = BADGE_SOMACO.crane
  if (!p || b.x != c[0] || b.y != c[1] || b.z != c[2] || String(b.level.dimension) != 'minecraft:overworld') return
  if (p.tags.contains('atheria_badge_somaco_pris')) {
    if (atheriaCompter(p, 'atheria:badge_somaco') == 0) atheriaHudAction(p, 'atheria:badge_somaco', 'Idriss n\'a plus rien sur lui.', '')
  } else {
    p.addTag('atheria_badge_somaco_pris')
    p.give('atheria:badge_somaco')
    atheriaHudAction(p, 'atheria:badge_somaco', 'Un badge au cordon, encore accroché au cou : Idriss, stagiaire.', 'ambre')
    console.info('[Atheria zones] ' + p.username + ' prend le badge Somaco')
  }
  event.cancel()
})
