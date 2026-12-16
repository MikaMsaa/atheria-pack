// Atheria - butin qui comble ce qui manque (Mika 16/12, « Tout, dans l'ordre proposé » : butin, survie, gaz).
// Inspiré du « directeur » de Left 4 Dead : le hasard ne doit pas laisser un joueur des heures sans balles pour son arme,
// sans eau ou sans filtre alors qu'il en a besoin. Rien n'est donné gratuitement : il faut ouvrir des coffres.
//
// À chaque coffre Lootr NEUF pour le joueur (première ouverture, ou coffre regarni depuis, voir config/lootr-common.toml),
// pour chaque besoin en cours, un compteur monte si le coffre n'en contient pas. Au seuil, le coffre en contient (on glisse
// l'objet dans une case libre). Un coffre qui en contient déjà remet le compteur à zéro. Un seul ajout par coffre.
//   eau      : soif sous 12/20 ou aucune eau potable sur soi -> 2 bouteilles d'eau pure au 3e coffre ;
//   filtre   : un masque (porté ou artisanal) et aucun filtre sur soi -> 1 filtre au 3e coffre ;
//   munitions: une arme à feu dont on a moins d'un chargeur -> un chargeur (plafonné) au 4e coffre ; calibres courants
//              seulement, les armes lourdes et de précision gardent des munitions rares ;
//   soins    : ni bandage ni pansement -> 1 bandage au 5e coffre.
// En même temps, l'ouverture montre le palier du coffre en étoiles (1 à 5), sans texte à lire.
var DIRECTEUR = {
  regarni: 3456000,          // même valeur que refresh_value de Lootr (2 jours de serveur) : un coffre regarni recompte
  vus: 'atheria_dir_vus',    // « clé@tick » des coffres comptés (les 300 derniers)
  besoins: [
    { id: 'eau', seuil: 3 },
    { id: 'filtre', seuil: 3 },
    { id: 'munitions', seuil: 4 },
    { id: 'soins', seuil: 5 }
  ],
  // calibre -> balles données au plus (un chargeur, plafonné) ; absent = pas d'aide
  calibres: {
    'tacz:9mm': 17, 'tacz:45acp': 14, 'tacz:357mag': 12, 'tacz:50ae': 7, 'tacz:12g': 6,
    'tacz:762x39': 20, 'tacz:556x45': 20, 'tacz:545x39': 20, 'tacz:308': 10, 'tacz:792x57': 8, 'tacz:762x54': 10
  },
  eauPure: 'minecraft:potion[minecraft:potion_contents={potion:"minecraft:water"},thirst:purity=3]',
  soins: ['firstaid:bandage', 'firstaid:plaster'],
  etoiles: ['', '★☆☆☆☆', '★★☆☆☆', '★★★☆☆', '★★★★☆', '★★★★★'],
  couleurs: ['', '', 'vert', 'ambre', 'rouge', 'rouge']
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
    return { cal: cal, chargeur: chargeur, sur: a, don: Math.min(max, chargeur) }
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
    return bas || !a ? { cmd: DIRECTEUR.eauPure, n: 2, test: dirEstEau } : null
  }
  if (id == 'filtre') {
    var masque = /mask|masque|respirator/.test(String(p.getHeadArmorItem().getId())) || inv.count('atheria:masque_artisanal') > 0
    return masque && inv.count('atheria:filtre') == 0 ? { cmd: 'atheria:filtre', n: 1, test: st => String(st.id) == 'atheria:filtre' } : null
  }
  if (id == 'munitions') {
    var c = dirCalibre(p)
    if (!c || c.sur >= c.chargeur) return null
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

PlayerEvents.chestOpened(event => {
  var p = event.player
  if (!p || p.isSpectator() || p.isCreative()) return
  var inv = event.getInventory(), cle = null
  try { cle = String(inv.getInfo().getInfoUUID()).substring(0, 13) } catch (e) { return }
  if (!cle) return
  try {
    // coffre neuf pour ce joueur ? (jamais compté, ou compté avant le dernier regarnissage possible)
    var d = p.persistentData, maintenant = Number(p.server.overworld().getLevelData().getGameTime())
    var liste = String(d.getString(DIRECTEUR.vus) || '').split(';').filter(x => x)
    var k = -1
    for (var i = 0; i < liste.length; i++) if (liste[i].split('@')[0] == cle) { k = i; break }
    if (k >= 0 && maintenant - Number(liste[k].split('@')[1]) < DIRECTEUR.regarni) return
    if (k >= 0) liste.splice(k, 1)
    liste.push(cle + '@' + maintenant)
    if (liste.length > 300) liste = liste.slice(liste.length - 300)
    d.putString(DIRECTEUR.vus, liste.join(';'))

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
