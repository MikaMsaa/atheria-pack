// Atheria - butin qui comble ce qui manque, et coffres de ville regarnis en « restes » (Mika 16/12).
//
// 1. LE DIRECTEUR (inspiré de Left 4 Dead) : le hasard ne doit pas laisser un joueur des heures sans rien pour son arme,
//    sans eau ou sans filtre alors qu'il en a VRAIMENT besoin. C'est un secours, pas un revenu (revue du 16/12 : la
//    première version donnait un chargeur entier tous les 4 coffres à qui laissait ses balles à la base, soit jusqu'à
//    3 fois plus de 9 mm que le butin normal). Il ne compte que les coffres ouverts pour la PREMIÈRE fois.
//    Pour chaque besoin en cours, un compteur monte si le coffre n'en contient pas ; au seuil, on glisse l'objet dans
//    une case libre. Un coffre qui en contient déjà remet le compteur à zéro. Un seul ajout par coffre.
//      eau      : soif sous 12/20 ET aucune eau potable sur soi -> 1 bouteille d'eau pure au 3e coffre ;
//      filtre   : masque, aucun filtre de rechange ET filtre en place sous 25 % -> 1 filtre au 4e coffre ;
//      munitions: une arme à feu dont on a moins d'un demi-chargeur -> quelques balles au 4e coffre (la valeur de
//                 6 balles de 9 mm, convertie au calibre comme la paie de l'aube) ; calibres courants seulement ;
//      soins    : ni bandage ni pansement -> 1 bandage au 5e coffre.
//    La première ouverture montre aussi le palier du coffre en étoiles (1 à 5), sans texte à lire.
//
// 2. LES RESTES. Mika 16/12 : « est-ce que le fait que les coffres se remplissent tous les 2 jours ne récompense pas
//    trop les joueurs ? je veux un équilibre et pas forcément tout donner ». Le regarnissage de Lootr redonnait le
//    butin COMPLET (armes, équipement, bons CAF, objets de quête) à chaque joueur, effaçait pour tout le monde ce qui
//    restait dans le coffre, et 507 des 1 281 coffres concernés sont à Mamoudzou au palier 5 : la ville la plus
//    dangereuse devenait une ferme (par joueur et par tour : ~31 armes longues, ~250 bons, ~3 300 balles militaires).
//    Lootr ne regarnit donc plus rien (config/lootr-common.toml). À la place, comme dans 7 Days to Die (coffre vidé,
//    pas rouvert) et Project Zomboid (coffre presque vide, pas de construction de joueur autour) :
//      - seuls les coffres des tables de ville ci-dessous sont concernés ;
//      - le joueur doit avoir VIDÉ sa copie du coffre, et 3 jours réels doivent être passés depuis son dernier butin
//        dans ce coffre (compté pour chaque joueur) ;
//      - pas à moins de 48 blocs d'une base (lit d'un joueur) : on ne se nourrit pas du coffre de sa propre maison ;
//      - le coffre ne reçoit que des RESTES : 2 ou 3 piles de vivres et de petits matériaux selon le lieu. Jamais
//        d'arme, de munitions, d'équipement, de bons ni d'objet de quête, pas de bonus de palier, et le directeur
//        ne les compte pas. Un coffre neuf ailleurs vaut toujours beaucoup plus (environ dix fois) qu'un reste.
var DIRECTEUR = {
  vus: 'atheria_dir_vus',    // clés des coffres déjà comptés par le directeur (les 300 derniers)
  besoins: [
    { id: 'eau', seuil: 3 },
    { id: 'filtre', seuil: 4 },
    { id: 'munitions', seuil: 4 },
    { id: 'soins', seuil: 5 }
  ],
  // calibres aidés (les armes lourdes et de précision gardent des munitions rares) -> balles données si la grille de
  // l'économie ne connaît pas le calibre
  calibres: {
    'tacz:9mm': 6, 'tacz:45acp': 4, 'tacz:357mag': 3, 'tacz:50ae': 2, 'tacz:12g': 2,
    'tacz:762x39': 3, 'tacz:556x45': 4, 'tacz:545x39': 4, 'tacz:308': 2, 'tacz:792x57': 2, 'tacz:762x54': 2
  },
  ballesEquiv: 6,            // secours en munitions : la valeur de 6 balles de 9 mm
  ballesRef: 0.264,          // valeur d'une balle de 9 mm dans la grille de l'économie
  filtreFaible: 0.25,        // filtre en place sous 25 % (le seuil du souffle dans le masque)
  eauPure: 'minecraft:potion[minecraft:potion_contents={potion:"minecraft:water"},thirst:purity=3]',
  soins: ['firstaid:bandage', 'firstaid:plaster'],
  etoiles: ['', '★☆☆☆☆', '★★☆☆☆', '★★★☆☆', '★★★★☆', '★★★★★'],
  couleurs: ['', '', 'vert', 'ambre', 'rouge', 'rouge']
}

var RESTES = {
  actif: true,
  delaiMin: 3 * 24 * 60,     // minutes réelles entre deux butins d'un même joueur dans un même coffre (3 jours)
  rayonBase: 48,             // pas de restes à moins de 48 blocs d'un lit de joueur
  piles: [2, 3],             // nombre de piles tirées
  suivi: 'atheria_coffres_ville',   // par joueur : clé du coffre -> minute du dernier butin
  tables: {
    'lostcities:chests/lostcitychest': 'maison',
    'minecraft:chests/village/village_plains_house': 'maison',
    'create_fallout:chests/fallout': 'abri',
    'atheria:chests/garage': 'garage',
    'atheria:chests/hopital': 'hopital',
    'atheria:chests/refugies': 'refugies'
  },
  eau: 'minecraft:potion[minecraft:potion_contents={potion:"minecraft:water"},thirst:purity=2]',
  // [poids, objet, mini, maxi]
  familles: {
    maison: [[5, 'minecraft:bread', 1, 2], [4, 'minecraft:potato', 1, 3], [3, 'minecraft:apple', 1, 2], [4, 'EAU', 1, 1],
      [3, 'minecraft:string', 1, 2], [3, 'minecraft:paper', 1, 3], [3, 'minecraft:stick', 2, 4], [2, 'minecraft:charcoal', 1, 2],
      [1, 'firstaid:plaster', 1, 1]],
    abri: [[4, 'create_fallout:browning_sauce', 1, 1], [4, 'minecraft:bread', 1, 2], [4, 'EAU', 1, 1], [3, 'minecraft:iron_nugget', 2, 5],
      [3, 'minecraft:paper', 1, 3], [1, 'create_fallout:nuka_cola', 1, 1], [1, 'firstaid:plaster', 1, 1]],
    garage: [[5, 'minecraft:iron_nugget', 2, 6], [3, 'minecraft:chain', 1, 1], [3, 'minecraft:copper_ingot', 1, 1],
      [3, 'create:andesite_alloy', 1, 2], [3, 'minecraft:string', 1, 2], [2, 'minecraft:charcoal', 1, 3], [2, 'EAU', 1, 1]],
    hopital: [[5, 'firstaid:plaster', 1, 2], [2, 'firstaid:bandage', 1, 1], [4, 'minecraft:paper', 1, 3], [3, 'minecraft:glass_bottle', 1, 2],
      [3, 'minecraft:white_wool', 1, 2], [3, 'EAU', 1, 1]],
    refugies: [[5, 'minecraft:bread', 1, 2], [1, 'atheria:ration', 1, 1], [4, 'EAU', 1, 1], [3, 'minecraft:string', 1, 2],
      [3, 'minecraft:leather', 1, 1], [3, 'minecraft:paper', 1, 2], [1, 'firstaid:bandage', 1, 1]]
  }
}

function dirGunId(st) {
  try {
    if (!st || st.isEmpty() || String(st.id) != 'tacz:modern_kinetic_gun') return ''
    var cd = st.getComponents().get(Java.loadClass('net.minecraft.core.component.DataComponents').CUSTOM_DATA)
    return cd ? String(cd.copyTag().getString('GunId')) : ''
  } catch (e) { return '' }
}

function dirAmmoId(st) {
  try {
    if (!st || st.isEmpty() || String(st.id) != 'tacz:ammo') return ''
    var cd = st.getComponents().get(Java.loadClass('net.minecraft.core.component.DataComponents').CUSTOM_DATA)
    return cd ? String(cd.copyTag().getString('AmmoId')) : ''
  } catch (e) { return '' }
}

function dirEstEau(st) {
  if (!st || st.isEmpty()) return false
  var id = String(st.id)
  if (id == 'minecraft:potion') return /water/.test(String(st.getComponentsPatch())) && !/purity=0|purity:0/.test(String(st.getComponentsPatch()))
  return /^thirst|canteen/.test(id) && /purity/.test(String(st.getComponentsPatch()))
}

// calibre de l'arme du joueur (en main, sinon la première du sac) et ce qu'il en a sur lui
function dirCalibre(p) {
  var gid = dirGunId(p.getMainHandItem()), inv = p.getInventory()
  for (var i = 0; i < inv.getContainerSize() && !gid; i++) gid = dirGunId(inv.getItem(i))
  if (!gid) return null
  try {
    var idx = Java.loadClass('com.tacz.guns.api.TimelessAPI').getCommonGunIndex(Java.loadClass('net.minecraft.resources.ResourceLocation').parse(gid))
    if (!idx.isPresent()) return null
    var cal = String(idx.get().getGunData().getAmmoId()), chargeur = Number(idx.get().getGunData().getAmmoAmount()) || 10
    var max = DIRECTEUR.calibres[cal]
    if (!max) return null
    var a = 0
    for (var j = 0; j < inv.getContainerSize(); j++) { var s = inv.getItem(j); if (dirAmmoId(s) == cal) a += s.count }
    // quelques balles, à valeur égale d'un calibre à l'autre (même grille que la paie de l'aube des hordes)
    var don = max
    try {
      var v = typeof ATHERIA_VALEURS !== 'undefined' ? ATHERIA_VALEURS['tacz:ammo{' + cal + '}'] : null
      if (v && v[0] > 0) don = Math.max(1, Math.round(DIRECTEUR.ballesEquiv * DIRECTEUR.ballesRef / Number(v[0])))
    } catch (e2) { }
    return { cal: cal, chargeur: chargeur, sur: a, don: Math.max(1, Math.min(don, DIRECTEUR.ballesEquiv, chargeur)) }
  } catch (e) { return null }
}

// le besoin est-il en cours pour ce joueur ? (renvoie de quoi le remplir, ou null)
function dirBesoin(p, id) {
  var inv = p.getInventory()
  if (id == 'eau') {
    var soif = typeof atheriaBaseSoif == 'function' ? atheriaBaseSoif(p) : null
    var bas = false
    try { bas = soif != null && Number(soif.getThirst()) < 12 } catch (e) { }
    var a = false
    for (var i = 0; i < inv.getContainerSize() && !a; i++) if (dirEstEau(inv.getItem(i))) a = true
    return bas && !a ? { cmd: DIRECTEUR.eauPure, n: 1, test: dirEstEau } : null
  }
  if (id == 'filtre') {
    var surTete = /mask|masque|respirator/.test(String(p.getHeadArmorItem().getId())), artisanal = inv.count('atheria:masque_artisanal') > 0
    if ((!surTete && !artisanal) || inv.count('atheria:filtre') > 0) return null
    // le filtre en place est-il presque saturé ? (même durée que atheria_air.js)
    var plein = typeof AIR !== 'undefined' ? (surTete ? AIR.filtreSec : AIR.filtreArtisanalSec) : 480
    if (p.persistentData.getInt('atheria_filtre_reste') > plein * DIRECTEUR.filtreFaible) return null
    return { cmd: 'atheria:filtre', n: 1, test: st => String(st.id) == 'atheria:filtre' }
  }
  if (id == 'munitions') {
    var c = dirCalibre(p)
    if (!c || c.sur >= Math.ceil(c.chargeur / 2)) return null
    return { cmd: 'tacz:ammo[minecraft:custom_data={AmmoId:"' + c.cal + '"}]', n: c.don, test: st => dirAmmoId(st) == c.cal }
  }
  if (id == 'soins') {
    var s = 0
    DIRECTEUR.soins.forEach(x => { s += inv.count(x) })
    return s == 0 ? { cmd: 'firstaid:bandage', n: 1, test: st => DIRECTEUR.soins.indexOf(String(st.id)) >= 0 } : null
  }
  return null
}

function dirLibre(inv) {
  // une case vide au hasard, pour que l'objet ait l'air d'avoir toujours été là
  var vides = []
  for (var i = 0; i < inv.getContainerSize(); i++) if (inv.getItem(i).isEmpty()) vides.push(i)
  return vides.length ? vides[Math.floor(Math.random() * vides.length)] : -1
}

var DIR_ETOILES = {}

PlayerEvents.inventoryClosed(event => {
  try {
    var p = event.player, e = DIR_ETOILES[String(p.username)]
    if (!e) return
    delete DIR_ETOILES[String(p.username)]
    if (Number(p.server.tickCount) - e.t > 1200) return
    atheriaHudAction(p, 'minecraft:chest', DIRECTEUR.etoiles[e.pal], DIRECTEUR.couleurs[e.pal])
  } catch (err) { }
})

// tirage des restes d'un coffre de ville (famille du lieu), posés dans des cases au hasard
function restesTirer(famille) {
  var liste = RESTES.familles[famille] || RESTES.familles.maison, total = 0, piles = []
  liste.forEach(l => { total += l[0] })
  var n = RESTES.piles[0] + Math.floor(Math.random() * (RESTES.piles[1] - RESTES.piles[0] + 1)), pris = {}
  for (var essai = 0; essai < 20 && piles.length < n; essai++) {
    var r = Math.random() * total, l = null
    for (var i = 0; i < liste.length; i++) { r -= liste[i][0]; if (r < 0) { l = liste[i]; break } }
    if (!l || pris[l[1]]) continue
    pris[l[1]] = true
    piles.push(Item.of(l[1] == 'EAU' ? RESTES.eau : l[1], l[2] + Math.floor(Math.random() * (l[3] - l[2] + 1))))
  }
  return piles
}

// un lit de joueur (le sien ou celui d'un autre, registre des bases) à moins de RESTES.rayonBase blocs du coffre ?
function restesPresBase(p, pos) {
  var r2 = RESTES.rayonBase * RESTES.rayonBase, pres = false
  var voir = b => { if (b && !pres) { var dx = b.x - pos.getX(), dz = b.z - pos.getZ(); if (dx * dx + dz * dz <= r2) pres = true } }
  try { if (typeof atheriaBaseLit == 'function') voir(atheriaBaseLit(p)) } catch (e) { }
  try {
    if (typeof atheriaBaseRegistreLire == 'function') { var reg = atheriaBaseRegistreLire(p.server); Object.keys(reg).forEach(k => voir(reg[k])) }
  } catch (e2) { }
  return pres
}

// coffre de ville : premier butin du joueur (renvoie 'neuf'), restes posés (renvoie 'restes'), ou rien (renvoie '')
function restesOuvrir(p, inv, info, cle) {
  var table = ''
  try { table = String(info.getInfoLootTable().location()) } catch (e) { return null }
  var famille = RESTES.tables[table]
  if (!famille) return null   // pas une table de ville : le directeur garde sa propre mémoire
  var d = p.persistentData, suivi = d.getCompound(RESTES.suivi), maintenant = Math.floor(Date.now() / 60000)
  var dernier = suivi.getInt(cle)
  if (dernier <= 0) {
    suivi.putInt(cle, maintenant)
    d.put(RESTES.suivi, suivi)
    return 'neuf'
  }
  if (!RESTES.actif || maintenant - dernier < RESTES.delaiMin) return ''
  for (var i = 0; i < inv.getContainerSize(); i++) if (!inv.getItem(i).isEmpty()) return ''   // pas vidé : rien
  if (String(p.level.dimension) != 'minecraft:overworld' || restesPresBase(p, info.getInfoPos())) return ''
  var piles = restesTirer(famille), pose = 0
  piles.forEach(st => { var libre = dirLibre(inv); if (libre >= 0 && !st.isEmpty()) { inv.setItem(libre, st); pose++ } })
  if (pose > 0) inv.setChanged()
  suivi.putInt(cle, maintenant)
  d.put(RESTES.suivi, suivi)
  return 'restes'
}

PlayerEvents.chestOpened(event => {
  var p = event.player
  if (!p || p.isSpectator() || p.isCreative()) return
  var inv = event.getInventory(), cle = null, info = null
  try { info = inv.getInfo(); cle = String(info.getInfoUUID()).substring(0, 13) } catch (e) { return }
  if (!cle) return
  try {
    var d = p.persistentData
    // coffre de ville : son propre suivi (premier butin ou restes) ; les autres : les 300 derniers coffres comptés
    var ville = restesOuvrir(p, inv, info, cle)
    if (ville == '' || ville == 'restes') return
    if (ville == null) {
      var liste = String(d.getString(DIRECTEUR.vus) || '').split(';').filter(x => x).map(x => x.split('@')[0])
      if (liste.indexOf(cle) >= 0) return
      liste.push(cle)
      if (liste.length > 300) liste = liste.slice(liste.length - 300)
      d.putString(DIRECTEUR.vus, liste.join(';'))
    }

    // palier du coffre, en étoiles
    if (typeof atheriaPalierButin == 'function') {
      var pal = atheriaPalierButin(p)
      // le coffre ouvert cache la barre d'action : les étoiles s'affichent à la fermeture du coffre
      if (pal >= 1 && pal <= 5) DIR_ETOILES[String(p.username)] = { pal: pal, t: Number(p.server.tickCount) }
    }

    var ajoute = false
    DIRECTEUR.besoins.forEach(b => {
      var cleB = 'atheria_dir_' + b.id
      var besoin = dirBesoin(p, b.id)
      if (!besoin) { d.remove(cleB); return }
      var dedans = false
      for (var j = 0; j < inv.getContainerSize() && !dedans; j++) { var st = inv.getItem(j); if (!st.isEmpty() && besoin.test(st)) dedans = true }
      if (dedans) { d.remove(cleB); return }
      var n = d.getInt(cleB) + 1
      if (n < b.seuil || ajoute) { d.putInt(cleB, Math.min(n, b.seuil)); return }
      var libre = dirLibre(inv)
      if (libre < 0) { d.putInt(cleB, n); return }
      inv.setItem(libre, Item.of(besoin.cmd, besoin.n))
      inv.setChanged()
      d.remove(cleB)
      ajoute = true
    })
  } catch (err) {
    console.error('[Atheria directeur] ' + err)
  }
})
