// Atheria - variété des véhicules de la carte (Mika 19/12 : « en explorant la map on croise presque tout le temps
// les mêmes, il faudra les placer intelligemment selon le contexte du lieu »).
// La carte est gelée : on ne repose aucune région. Quand une épave du pack maison (atheriavh) se charge, elle est
// remplacée une seule fois par un modèle d'un autre pack, de taille voisine, choisi selon le lieu :
//  coffres proches (tables Lootr) : militaire, hopital, prison (police), garage, refugies, ville (Lost Cities) ;
//  sinon : côte (plage), montagne (y > 100) ou campagne.
// Ne sont touchées que les épaves d'origine : sans moteur ET avec au moins une roue en moins, sans propriétaire,
// hors rallye, hors taxi du col. Les versions rouillées et brûlées restent (c'est la DA des épaves), et un tirage
// garde aussi des épaves maison. Le tirage dépend de l'identifiant du véhicule : le même véhicule donne toujours le
// même résultat, rien n'est stocké. Le remplaçant est une épave aussi (sans moteur, 1 à 3 roues en moins).
var VVAR = {
  periode: 10,       // un passage toutes les 0,5 s : l'épave est remplacée dès qu'elle se charge, donc au loin
  parPassage: 2,     // véhicules remplacés au plus par passage (4 par seconde)
  loinJoueur: 64,    // personne à moins de 64 blocs ne voit le remplacement
  garde: ['_rouille', '_brulee'],
  supercars: ['evija', 'valkyrie', 'valkyriespider', 'wiesmann', 'gtb', 'pantera', 'sagaris', '037stradale'],
  vu: {},            // épaves déjà tirées « garder » (mémoire du serveur, le tirage redonnerait le même résultat)
  lieux: {}          // lieu déjà calculé par chunk (mémoire du serveur)
}

// Peintures écartées exprès : celles qui portent un texte étranger ou une marque (Polizei, Polizia, CCPD, sponsors de
// course, poste, boulangerie), les drapeaux étrangers et les camouflages neige. Mayotte : restent « police » et « ambulance ».
var VVAR_MODELES = {
  'swift': ['svmp', 4.1, 1.7, ['swhite', 'ablue', 'atblue', 'bblue', 'black', 'cgreen', 'dblue', 'lgreen', 'mgrey', 'nyellow', 'sgred', 'silver']],
  'swift3': ['svmp', 3.8, 1.8, ['ayellow', 'ayellow2', 'cblue', 'fred', 'fred2', 'gwhite', 'gyellow', 'gyellow2', 'jgreen', 'mgray', 'oblack', 'silver', 'syellow', 'vviolet']],
  'swiftsedan': ['svmp', 4.1, 1.7, ['swhite', 'ablue', 'atblue', 'bblue', 'black', 'cgreen', 'dblue', 'lgreen', 'mgrey', 'nyellow', 'sgred', 'silver']],
  'swiftgti': ['svmp', 3.9, 1.7, ['swhite', 'ablue', 'atblue', 'bblue', 'black', 'cgreen', 'dblue', 'lgreen', 'mgrey', 'nyellow', 'sgred', 'silver']],
  'swiftcabrio': ['svmp', 3.7, 1.7, ['swhite', 'ablue', 'atblue', 'bblue', 'black', 'cgreen', 'dblue', 'lgreen', 'mgrey', 'nyellow', 'sgred', 'silver']],
  'megane': ['svmp', 3.9, 1.8, ['bgray', 'black', 'blue', 'bred', 'cinnamon', 'egray', 'fgreen', 'foam', 'fwhite', 'fyellow', 'red', 'sgreen', 'syellow', 'vgreen']],
  '480': ['svmp', 3.7, 1.8, ['black', 'cream', 'dgreen', 'fred', 'ggray', 'gray', 'lblue', 'lgray', 'pblue', 'red', 'vgreen', 'vrblue', 'white', 'yellow']],
  'w201': ['svmp', 4.3, 1.8, ['ablue', 'agray', 'awhite', 'black', 'cred', 'egreen', 'ivory', 'lyellow', 'mocca', 'mteal', 'rblue', 'sbeige', 'sred', 'ssilver']],
  'f30': ['svmp', 4.3, 1.9, ['ared', 'ablue', 'ablue2', 'sblue', 'sblue2', 'bblue', 'wquartz', 'swhite', 'swhite2', 'dred', 'black', 'lbeige', 'lfrost', 'cyellow']],
  'hbcosmo': ['svmp', 4.3, 1.7, ['mblue', 'bred', 'bblue', 'ssilver', 'lbeige', 'nsilver', 'tsilver', 'bblack', 'nwhite', 'cblue', 'gred', 'bblack2', 'nsilver2', 'ssilver2']],
  't180': ['svmp', 4.0, 2.0, ['white', 'lgray', 'gray', 'black', 'yellow', 'orange', 'red', 'magenta', 'blue', 'lblue', 'green', 'brown']],
  'flamingo': ['ccynho', 3.7, 1.8, ['red', 'blue', 'yellow', 'bronze', 'orange', 'gray', 'white', 'green']],
  'x8': ['ccynho', 4.0, 1.6, ['black', 'blue', 'blue2', 'bordeaux', 'cream', 'gray', 'gray2', 'lblue', 'orange', 'red', 'red2', 'silver', 'white', 'wine', 'yellow']],
  'citadel': ['svmp', 4.8, 2.1, ['rred', 'rblue', 'bsun', 'tdawn', 'tturquoise', 'epearl', 'slegacy', 'sblue', 'ffountain', 'srave']],
  'rangerover': ['svmp', 4.4, 2.1, ['ablue', 'agreen', 'asilver', 'black', 'dblue', 'ogreen', 'orange', 'pred', 'pyellow', 'rbronze', 'white', 'yellow']],
  'voscarrion': ['vehiclesofsurvival', 3.6, 1.5, ['']],
  'vosexplorer': ['vehiclesofsurvival', 3.9, 1.8, ['']],
  'kubel': ['panzerkrieg', 2.7, 1.4, ['raw', 'desert']],
  'campo': ['svmp', 5.0, 1.9, ['rrock', 'bteal', 'cwhite', 'eblack', 'igray', 'lsilver', 'mblue', 'pblue', 'vgreen', 'bred', 'ggreen', 'dirtyrrock', 'dirtybteal', 'dirtycwhite', 'dirtyeblack', 'dirtyigray', 'dirtylsilver', 'dirtymblue', 'dirtypblue', 'dirtyvgreen', 'dirtybred', 'dirtyggreen', 'forestry', 'dirtyforestry']],
  'campod': ['svmp', 5.0, 1.9, ['yyellow', 'tteal']],
  'highwayman': ['oamp', 5.4, 2.3, ['_lightblue', '_red', '_white', '_blue', '_jadegreen', '_seagreen']],
  'transporter': ['svmp', 4.6, 2.0, ['blgreen', 'cbronze', 'cwhite', 'dblack', 'fred', 'lorange', 'pgrey', 'rblue', 'rsilver', 'igrey']],
  'transportermulti': ['svmp', 4.6, 2.0, ['blgreen', 'blgreen2', 'cbronze', 'cbronze2', 'cwhite', 'dblack', 'dblack2', 'dblack3', 'fred', 'fred2', 'fred3', 'lorange', 'lorange2', 'pgrey', 'pgrey2', 'rblue', 'rblue2', 'rsilver', 'igrey', 'sblue', 'bblue']],
  'm939': ['svmp', 7.4, 2.4, ['tan', 'green', 'metal', 'gray', 'white', 'yellow', 'roadservices']],
  'gmcbrig': ['mtsofficialpack', 7.3, 2.6, ['_black', '_blue', '_green', '_red', '_gray', '_white', '_tan', '_maroon', '_brown', '_cream', '_blackwhite']],
  'mantgx': ['svmp', 5.6, 2.7, ['byellow', 'dorange', 'cred', 'nred', 'ublue', 'sblue', 'vblue', 'tgreen', 'cbrown', 'platinum', 'gray', 'oblack', 'twhite']],
  '260': ['svmp', 10.9, 2.5, ['blank']],
  'campop': ['svmp', 5.0, 1.9, ['roadservices', 'dirtyroadservices']],
  'x8p': ['ccynho', 4.0, 1.6, ['olice']],
  'citadelp': ['svmp', 4.8, 2.1, ['olice']],
  'transporterp': ['svmp', 4.6, 2.0, ['olice', 'creekwoodambulance', 'undercovergray', 'undercoverblack']],
  'evija': ['svmp', 4.5, 1.9, ['agreen', 'agreen2', 'agreen3', 'ared', 'awhite', 'cblack', 'lblue', 'syellow', 'syellow2', 'vgray', 'vgreen']],
  'valkyrie': ['svmp', 4.3, 1.9, ['corange', 'cyellow', 'cyellow2', 'hred', 'hred2', 'iblue', 'iblue2', 'qblue', 'qblue2', 'sgreen', 'sgreen2', 'ssilver', 'ssilver2', 'xgrey', 'xgrey2', 'zwhite', 'zwhite2']],
  'valkyriespider': ['svmp', 4.3, 1.9, ['corange', 'cyellow', 'cyellow2', 'hred', 'hred2', 'iblue', 'iblue2', 'qblue', 'qblue2', 'sgreen', 'sgreen2', 'ssilver', 'ssilver2', 'xgrey', 'xgrey2', 'zwhite', 'zwhite2']],
  'wiesmann': ['svmp', 4.0, 1.8, ['black', 'black2', 'blank', 'blue', 'blue2', 'bronze', 'darkred', 'darkred2', 'grey', 'grey2', 'paleblue', 'red', 'silver', 'silver2', 'yellow']],
  'gtb': ['ccynho', 4.4, 1.9, ['pyellow', 'pred', 'tgreen', 'mgreen', 'titanium', 'csilver', 'brown', 'bbrown', 'mblue', 'ablue', 'rred', 'nred', 'mygreen', 'cblack', 'sbrown', 'lwhite', 'pwhite']],
  'pantera': ['svmp', 4.3, 1.9, ['agray', 'agray2', 'brick', 'brick2', 'fred', 'fred2', 'fyellow', 'fyellow2', 'lblue', 'lblue2', 'sblue', 'sblue2', 'sgreen', 'sgreen2', 'tobacco', 'white', 'white2']],
  'sagaris': ['svmp', 4.0, 2.0, ['bcherry', 'black', 'cblue', 'corange', 'cream', 'jgreen', 'nblue', 'rglow', 'saturquoise', 'sgreen', 'sgrey', 'silver', 'white', 'fruitsalad', 'kilimanjaro', 'torpedo']],
  '037stradale': ['svmp', 3.8, 1.9, ['black', 'blue', 'blue2', 'green', 'orange', 'red', 'red2', 'silver', 'white', 'yellow']],
  'betamontecarlo': ['svmp', 3.6, 1.8, ['amber', 'amber2', 'green', 'green2', 'lblue', 'lblue2', 'black', 'black2', 'red', 'red2', 'sblue', 'sblue2', 'silver', 'silver2', 'white', 'white2', 'yellow', 'yellow2']],
  'ghia': ['svmp', 4.8, 2.0, ['black', 'red', 'darkred', 'blue', 'darkblue', 'tan', 'brown', 'silver', 'steelred', 'teal', 'yellowcream']],
  'quad': ['mtsofficialpack', 2.1, 0.8, ['_white', '_olive', '_green', '_red', '_yellow', '_tan', '_gray', '_orange']],
  // épaves comme en marche : les deux-roues maison (Mika 26/12)
  'moto_trail': ['atheriavh', 2.2, 0.8, ['_rouge', '_bleu', '_blanc', '_vert', '_noir', '_sable']],
  'moto_scooter': ['atheriavh', 1.9, 0.8, ['_rouge', '_bleu', '_blanc', '_vert', '_noir', '_sable']],
  'moto_route': ['atheriavh', 2.2, 0.8, ['_rouge', '_bleu', '_blanc', '_vert', '_noir', '_sable']],
  'velo': ['atheriavh', 1.9, 0.7, ['_rouge', '_bleu', '_blanc', '_vert', '_noir', '_sable']],
}

// Poids par classe d'épave et par lieu. « garder » = l'épave maison reste. Un modèle « m:sub1|sub2 » limite les teintes.
// Supercars : 2 % en ville, 12 % au garage, rares ailleurs.
var VVAR_SC = 'supercar'
var VVAR_CHOIX = {
  berline: {
    ville: { garder: 6, moto_trail: 1, moto_scooter: 2, moto_route: 0.5, velo: 2, swift: 3, swift3: 3, swiftsedan: 3, swiftgti: 1, swiftcabrio: 1, megane: 3, '480': 2, w201: 3, f30: 2, hbcosmo: 2, t180: 3, flamingo: 2, x8: 3, rangerover: 1, supercar: 0.8 },
    garage: { garder: 4, moto_trail: 1, moto_scooter: 2, moto_route: 1, betamontecarlo: 3, w201: 2, hbcosmo: 2, '480': 2, t180: 2, f30: 2, supercar: 2.3 },
    police: { garder: 3, x8p: 5, f30: 1 },
    militaire: { garder: 2, kubel: 6, quad: 2 },
    hopital: { garder: 4, megane: 2, t180: 2, swiftsedan: 2, w201: 1 },
    refugies: { garder: 3, moto_trail: 2, velo: 3, voscarrion: 4, vosexplorer: 4, quad: 2, swift3: 1 },
    cote: { garder: 4, moto_trail: 2, moto_scooter: 2, moto_route: 0.5, velo: 2, vosexplorer: 2, swiftcabrio: 2, flamingo: 2, t180: 2, quad: 2, rangerover: 1, supercar: 0.2 },
    montagne: { garder: 4, moto_trail: 2, moto_route: 0.5, rangerover: 4, vosexplorer: 2, kubel: 1, quad: 2, t180: 1 },
    campagne: { garder: 4, moto_trail: 2, velo: 1, moto_scooter: 1, rangerover: 2, vosexplorer: 2, t180: 2, '480': 2, megane: 2, swift: 2, quad: 1, kubel: 1, supercar: 0.2 }
  },
  pickup: {
    ville: { garder: 5, campo: 3, campod: 1, campop: 1, citadel: 2, ghia: 1, highwayman: 1, rangerover: 2, transporter: 2 },
    garage: { garder: 4, ghia: 3, highwayman: 2, campo: 2, citadel: 2 },
    police: { garder: 2, citadelp: 5 },
    militaire: { garder: 3, campo: 3, vosexplorer: 2 },
    hopital: { garder: 4, transporterp: 2, campo: 2 },
    refugies: { garder: 3, vosexplorer: 4, campod: 2, campo: 2 },
    cote: { garder: 4, highwayman: 3, campo: 3, rangerover: 2 },
    montagne: { garder: 4, campo: 4, rangerover: 3, vosexplorer: 2 },
    campagne: { garder: 5, campo: 4, campod: 1, rangerover: 2, highwayman: 2, vosexplorer: 2 }
  },
  fourgon: {
    ville: { garder: 4, transporter: 4, transportermulti: 3 },
    garage: { garder: 4, transporter: 3, transportermulti: 2 },
    police: { garder: 2, 'transporterp:olice|undercovergray|undercoverblack': 5 },
    militaire: { garder: 3, transporter: 2 },
    hopital: { garder: 2, 'transporterp:creekwoodambulance': 5 },
    refugies: { garder: 3, transportermulti: 4, transporter: 2 },
    cote: { garder: 4, transporter: 3, transportermulti: 2 },
    montagne: { garder: 4, transporter: 2 },
    campagne: { garder: 4, transporter: 3, transportermulti: 2 }
  },
  camion: {
    ville: { garder: 4, mantgx: 3, gmcbrig: 3, m939: 1 },
    militaire: { garder: 2, 'm939:tan|green': 6, 'gmcbrig:_green|_tan': 3 },
    campagne: { garder: 4, gmcbrig: 3, mantgx: 2, m939: 2 }
  },
  bus: {
    ville: { garder: 3, '260': 2 },
    campagne: { garder: 3, '260': 2 }
  }
}

// Tirage stable d'après l'identifiant du véhicule, entre 0 et 1. Un multiplicateur par tirage (sel) : avec un seul,
// la teinte suivait le modèle et on voyait trois fois la même voiture de la même couleur côte à côte.
// charCodeAt donne NaN sur certaines chaînes venues de Java : on lit les chiffres hexadécimaux de l'UUID.
var VVAR_MULT = [16807, 48271, 69621, 39373, 40692, 40014, 30345, 45991]
function vvarHash(s, sel) {
  var h = 7919 + sel, s2 = String(s), m = VVAR_MULT[sel % VVAR_MULT.length]
  for (var i = 0; i < s2.length; i++) h = (h * m + '0123456789abcdef-'.indexOf(s2.charAt(i)) + 1) % 2147483647
  for (var k = 0; k < 3; k++) h = (h * m + 12345) % 2147483647
  return h / 2147483647
}

// les champs de definition hérités (packID, systemName) sont invisibles depuis Rhino : on lit le nom d'objet
// « pack.modelesub » (ex. atheriavh.berline_rouge)
function vvarNom(v) {
  try {
    var n = String(v.cachedItem.getRegistrationName()), s = String(v.subDefinition.subName)
    n = n.substring(n.indexOf('.') + 1)
    return s && n.slice(-s.length) == s ? n.slice(0, n.length - s.length) : n
  } catch (e) { }
  return ''
}
function vvarPack(v) {
  try { var n = String(v.cachedItem.getRegistrationName()); return n.substring(0, n.indexOf('.')) } catch (e) { }
  return ''
}

function vvarEmplacements(v, genre) {
  var defs = v.definition.parts, l = []
  for (var i = 0; i < defs.size(); i++) if (String(defs.get(i).types).indexOf(genre) >= 0) l.push(i)
  return l
}
function vvarManqueRoue(v) {
  var l = vvarEmplacements(v, 'ground_')
  for (var i = 0; i < l.length; i++) if (v.partsInSlots.get(l[i]) == null) return true
  return false
}

// table de butin d'un coffre, sans l'écrire en NBT (coûteux) : coffre Lootr, sinon coffre ordinaire.
// Ne jamais comparer la clé à null avec != : KubeJS lève une erreur que try ne rattrape pas. On teste « if (t) ».
function vvarTable(be) {
  var t = null
  if (be.getInfoLootTable) t = be.getInfoLootTable()
  if (!t && be.getLootTable) t = be.getLootTable()
  return t ? String(t.location()) : ''
}

// lieu d'après les coffres des 9 chunks autour. null tant qu'un des 9 n'est pas chargé : on repassera, sinon une
// épave au bord de la zone chargée serait jugée sans voir le garage ou la caserne d'à côté.
function vvarLieu(level, x, y, z) {
  var cx = Math.floor(x) >> 4, cz = Math.floor(z) >> 4, cle = cx + ',' + cz
  if (VVAR.lieux[cle]) return VVAR.lieux[cle]
  var n = { militaire: 0, hopital: 0, police: 0, garage: 0, refugies: 0, ville: 0 }, chunks = []
  for (var dx = -1; dx <= 1; dx++) for (var dz = -1; dz <= 1; dz++) {
    var ch = level.getChunkSource().getChunkNow(cx + dx, cz + dz)
    if (ch == null) return null
    chunks.push(ch)
  }
  for (var i = 0; i < chunks.length; i++) {
    var it = chunks[i].getBlockEntities().values().iterator()
    while (it.hasNext()) {
      var t = vvarTable(it.next())
      if (!t) continue
      if (t.indexOf('militaire') >= 0) n.militaire++
      else if (t.indexOf('hopital') >= 0) n.hopital++
      else if (t.indexOf('prison') >= 0) n.police++
      else if (t.indexOf('garage') >= 0) n.garage++
      else if (t.indexOf('refugies') >= 0) n.refugies++
      else if (t.indexOf('lostcity') >= 0) n.ville++
    }
  }
  var mieux = null
  Object.keys(n).forEach(k => { if (n[k] > 0 && (mieux == null || n[k] > n[mieux] || (k != 'ville' && n[k] == n[mieux]))) mieux = k })
  if (!mieux) {
    var biome = ''
    try { biome = String(level.getBiome(Java.loadClass('net.minecraft.core.BlockPos').containing(x, y, z)).unwrapKey().get().location()) } catch (e) { }
    mieux = biome.indexOf('beach') >= 0 || biome.indexOf('ocean') >= 0 ? 'cote' : y > 100 ? 'montagne' : 'campagne'
  }
  VVAR.lieux[cle] = mieux
  return mieux
}

// tirage d'un modèle compatible avec la place de l'épave (longueur et largeur à 0,3 / 0,4 bloc près)
function vvarTirer(classe, lieu, id, L, W) {
  var t = VVAR_CHOIX[classe]
  if (!t) return null
  var p = t[lieu] || t.campagne || t.ville, l = [], total = 0
  Object.keys(p).forEach(k => {
    if (k == VVAR_SC) {
      var ok = VVAR.supercars.filter(m => VVAR_MODELES[m][1] <= L + 0.35 && VVAR_MODELES[m][2] <= W + 0.4)
      ok.forEach(m => { l.push([m, p[k] / ok.length]); total += p[k] / ok.length })
      return
    }
    var m = k.split(':')[0]
    if (k != 'garder' && (!VVAR_MODELES[m] || VVAR_MODELES[m][1] > L + 0.35 || VVAR_MODELES[m][2] > W + 0.4)) return
    l.push([k, p[k]]); total += p[k]
  })
  var r = vvarHash(id, 1) * total
  for (var i = 0; i < l.length; i++) {
    r -= l[i][1]
    if (r > 0) continue
    if (l[i][0] == 'garder') return null
    var m = l[i][0].split(':')[0], subs = l[i][0].indexOf(':') > 0 ? l[i][0].split(':')[1].split('|') : VVAR_MODELES[m][3]
    return { pack: VVAR_MODELES[m][0], modele: m, sub: subs[Math.floor(vvarHash(id, 2) * subs.length)] }
  }
  return null
}

var VVAR_TAILLES = { berline: [4.2, 1.8], pickup: [5.1, 1.9], fourgon: [5.1, 2.0], camion: [8.4, 2.5], bus: [11.9, 2.5] }

// pose le remplaçant à la place exacte de l'épave, en épave lui aussi
function vvarRemplacer(server, v, choix, id) {
  var c = rmtsC(), w = rmtsMonde(server)
  var objet = c.Pack.getItem(choix.pack, choix.modele, choix.sub)
  if (objet == null) return false
  var n = new c.Phys(w, null, objet, null)
  n.position.set(v.position); n.prevPosition.set(v.position)
  n.orientation.set(v.orientation); n.prevOrientation.set(v.orientation)
  n.motion.set(0, 0, 0); n.prevMotion.set(n.motion)
  rmtsDetruire(server, v)
  w.spawnEntity(n)
  n.addPartsPostAddition(null, null)
  vvarEmplacements(n, 'engine').forEach(i => { var pa = n.partsInSlots.get(i); if (pa != null) n.removePart(pa, false, true) })
  // un deux-roues garde ses roues : sans elles, il s'enfonce à moitié dans le sol. Il ne lui manque que le moteur
  var roues = choix.pack == 'atheriavh' ? [] : vvarEmplacements(n, 'ground_'), aOter = 1 + Math.floor(vvarHash(id, 3) * 3)
  for (var k = 0; k < aOter && roues.length; k++) {
    var j = Math.floor(vvarHash(id, 4 + k) * roues.length), pa = n.partsInSlots.get(roues[j])
    if (pa != null) n.removePart(pa, false, true)
    roues.splice(j, 1)
  }
  rmtsVar(n, 'p_brake').setTo(1, true)
  return true
}

function vvarPasse(server, force) {
  var l = rmtsMonde(server).getEntitiesExtendingType(rmtsC().Phys), faits = 0
  var proprios = typeof vcleEtat === 'function' ? vcleEtat(server) : {}
  var level = server.overworld()
  for (var i = 0; i < l.size() && faits < VVAR.parPassage; i++) {
    var v = l.get(i)
    try {
      if (!v.isValid) continue
      var id = String(v.uniqueUUID)
      if (VVAR.vu[id]) continue
      // jamais concernés (autre pack, épave rouillée ou brûlée) : notés une fois, plus relus à chaque passage
      if (vvarPack(v) != 'atheriavh') { VVAR.vu[id] = true; continue }
      var classe = vvarNom(v), sub = String(v.subDefinition.subName)
      if (!VVAR_TAILLES[classe] || VVAR.garde.indexOf(sub) >= 0) { VVAR.vu[id] = true; continue }
      var x = v.position.x, y = v.position.y, z = v.position.z
      if (!force) {
        var pres = false
        server.players.forEach(p => { if (p.distanceToSqr(x, y, z) < VVAR.loinJoueur * VVAR.loinJoueur) pres = true })
        if (pres) continue
      }
      if (rmtsMoteur(v) != null || !vvarManqueRoue(v)) continue
      if (proprios[id] || vcleRallye(server, id)) continue
      if (Math.abs(x - TAXI.col[0]) < 30 && Math.abs(z - TAXI.col[2]) < 30) continue
      var lieu = vvarLieu(level, x, y, z)
      if (!lieu) continue
      var choix = vvarTirer(classe, lieu, id, VVAR_TAILLES[classe][0], VVAR_TAILLES[classe][1])
      if (!choix) { VVAR.vu[id] = true; continue }
      VVAR.vu[id] = true   // quoi qu'il arrive, on ne retente pas ce véhicule à chaque passage
      if (vvarRemplacer(server, v, choix, id)) {
        faits++
        console.info('[Atheria variété] ' + classe + sub + ' (' + lieu + ') -> ' + choix.modele + ' ' + choix.sub + ' à ' + Math.round(x) + ' ' + Math.round(y) + ' ' + Math.round(z))
      }
    } catch (e) { try { VVAR.vu[String(v.uniqueUUID)] = true } catch (e2) { }; console.warn('[Atheria variété] ' + e) }
  }
  return faits
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % VVAR.periode != 7 || server.players.isEmpty()) return
  try { vvarPasse(server, false) } catch (e) { console.warn('[Atheria variété] passe ' + e) }
})
