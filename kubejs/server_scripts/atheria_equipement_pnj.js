// Atheria - équipement des PNJ armés (Mika 4/12 : « les Coupeurs de route devraient avoir des armes blanches ainsi que des
// armes à feu, mais ils ne les lâchent pas à leur mort ; ils n'ont pas les nouveaux équipements ; pareil pour la PAF »).
//  - Coupeurs (embuscades de la route, scène du péage) : les tireurs ont une arme à feu en main et un couteau à la
//    ceinture (main gauche), les autres une arme blanche ; arme à feu selon le stade (pistolets, puis Uzi et fusil court) ;
//  - à leur mort, ils lâchent ce qu'ils tiennent : l'arme blanche toujours, l'arme à feu avec ce qui reste dans le
//    chargeur (un tiers au plus : on ne ramasse pas un arsenal plein), le couteau de ceinture une fois sur deux ;
//  - Vinicius lâche son arme quand il tombe au péage ;
//  - les habitants (PAF de Longoni, Coupeurs de Majicavo et du péage) ne lâchent rien : ils reviennent à leur poste,
//    leurs armes deviendraient une ferme à fusils sur 30 jours ;
//  - tenue : l'équipement de Fracture Point (gilet, casque, sans drapeau ni écusson) quand le mod est là, sinon celui d'avant (Military Armors,
//    cuir teint) ; jamais de casque sur un PNJ de dialogue (on doit voir son visage).
var EQP = {
  // [GunId, munition, chargeur]
  armes: {
    glock_17: ['tacz:glock_17', 'tacz:9mm', 17], m1911: ['tacz:m1911', 'tacz:45acp', 7], cz75: ['tacz:cz75', 'tacz:9mm', 16],
    uzi: ['tacz:uzi', 'tacz:9mm', 20], db_short: ['tacz:db_short', 'tacz:12g', 2]
  },
  // armes à feu des Coupeurs par stade (index = stade)
  feuParStade: [['glock_17'], ['glock_17'], ['glock_17', 'm1911', 'cz75'], ['glock_17', 'm1911', 'cz75'], ['m1911', 'cz75', 'uzi'], ['cz75', 'uzi', 'db_short']],
  blanches: ['militaristic_armor:combat_knife', 'minecraft:iron_axe', 'minecraft:iron_sword', 'minecraft:stone_axe'],
  couteau: 'militaristic_armor:combat_knife',
  // tenues [pieds, jambes, torse, tête] ; chaque case : liste de choix, du plus souhaité au repli
  // tenues [pieds, jambes, torse, tête] ; chaque case : liste de choix, du plus souhaité au repli.
  // Jamais les tenues de Fracture Point qui portent un drapeau, un écusson ou un nom (IZ, RU, UKR, soviétiques, FSB, Killa…) :
  // vérifié sur le banc le 4/12, l'IZ urbain a un drapeau russe sur le gilet. PAF : Beta 7 ardoise (gilet sombre, casque à
  // lunettes) ; Coupeurs : gilets dépareillés (Insurgency, NATO forêt), le numéro du PNJ choisit torse et casque assortis.
  tenues: {
    paf: [[], [], ['fracturepoint:beta7_chestplate_slate', 'militaristic_armor:light_specops_chestplate'], ['fracturepoint:beta7_nvg_helmet_slate', 'militaristic_armor:light_specops_helmet']],
    paf_dialogue: [[], [], ['fracturepoint:beta7_chestplate_slate', 'militaristic_armor:light_specops_chestplate'], []],
    coupeur: [[], [], ['fracturepoint:insurgency_shturmovik_chestplate', 'fracturepoint:insurgency_commander_chestplate', 'fracturepoint:nato_shturmovik_chestplate_woodland', 'militaristic_armor:light_camo_chestplate'], []],
    coupeur_casque: [[], [], ['fracturepoint:insurgency_shturmovik_chestplate', 'fracturepoint:insurgency_commander_chestplate', 'fracturepoint:nato_shturmovik_chestplate_woodland', 'militaristic_armor:light_camo_chestplate'], ['fracturepoint:insurgency_shturmovik_helmet', 'fracturepoint:insurgency_commander_helmet', 'fracturepoint:nato_helmet_woodland', 'militaristic_armor:light_camo_helmet']],
    coupeur_dialogue: [[], [], ['fracturepoint:insurgency_commander_chestplate', 'militaristic_armor:light_camo_chestplate'], []]
  },
  existe: {}
}

function atheriaEqpExiste(id) {
  if (EQP.existe[id] == null) {
    try {
      var R = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries'), RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
      EQP.existe[id] = !!R.ITEM.containsKey(RL.parse(id))
    } catch (x) { EQP.existe[id] = false }
  }
  return EQP.existe[id]
}

function atheriaEqpPremier(liste) {
  for (var i = 0; i < liste.length; i++) if (atheriaEqpExiste(liste[i])) return liste[i]
  return null
}

// arme à feu en SNBT d'objet (chargeur plein)
function atheriaEqpFeu(cle) {
  var a = EQP.armes[cle] || EQP.armes.glock_17
  return '{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_data":{GunId:"' + a[0] + '",GunCurrentAmmoCount:' + a[2] + ',HasBulletInBarrel:1b}}}'
}

function atheriaEqpFeuStade(stade, i) {
  var l = EQP.feuParStade[Math.max(0, Math.min(5, stade))]
  return atheriaEqpFeu(l[(i + Math.floor(Math.random() * l.length)) % l.length])
}

function atheriaEqpBlanche(i) {
  var id = EQP.blanches[i % EQP.blanches.length]
  if (!atheriaEqpExiste(id)) id = 'minecraft:iron_axe'
  return '{id:"' + id + '",count:1}'
}

function atheriaEqpCouteau() {
  return '{id:"' + (atheriaEqpExiste(EQP.couteau) ? EQP.couteau : 'minecraft:stone_sword') + '",count:1}'
}

// ArmorItems:[pieds, jambes, torse, tête] pour une tenue ; null si aucune pièce n'existe dans le pack.
// variante (numéro du PNJ dans la bande) : les camouflages de Fracture Point alternent (forêt, désert), torse et casque assortis
function atheriaEqpTenue(nom, variante) {
  var t = EQP.tenues[nom]
  if (!t) return null
  var parts = [], une = false
  t.forEach(choix => {
    var fp = choix.filter(c => c.indexOf('fracturepoint:') == 0 && atheriaEqpExiste(c))
    var id = fp.length > 1 && variante != null ? fp[variante % fp.length] : atheriaEqpPremier(choix)
    if (id) une = true
    parts.push(id ? '{id:"' + id + '",count:1}' : '{}')
  })
  return une ? '[' + parts.join(',') + ']' : null
}

// habiller une entité déjà dans le monde (PNJ de quête, habitant d'une version précédente) : pièces manquantes seulement
function atheriaEqpHabiller(ent, nom, variante) {
  var t = EQP.tenues[nom]
  if (!t) return
  try {
    var ES = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
    var slots = [ES.FEET, ES.LEGS, ES.CHEST, ES.HEAD]
    t.forEach((choix, k) => {
      var fp = choix.filter(c => c.indexOf('fracturepoint:') == 0 && atheriaEqpExiste(c))
      var id = fp.length > 1 && variante != null ? fp[variante % fp.length] : atheriaEqpPremier(choix)
      if (!id) return
      var cur = ent.getItemBySlot(slots[k])
      if (cur && !cur.isEmpty() && String(cur.id) == id) return
      // une pièce posée par une version précédente (Military Armors, autre tenue Fracture Point) est remplacée ; le reste est gardé
      var ci = cur && !cur.isEmpty() ? String(cur.id) : ''
      if (ci && ci.indexOf('militaristic_armor:') != 0 && ci.indexOf('fracturepoint:') != 0) return
      ent.setItemSlot(slots[k], Item.of(id))
      try { ent.setDropChance(slots[k], 0) } catch (x) {}
    })
  } catch (x) { console.warn('[EQP] tenue ' + nom + ' : ' + x) }
}

// à la mort : l'objet tenu tombe ; une arme à feu garde au plus un tiers de son chargeur
function atheriaEqpLacher(e, st, chance) {
  if (!st || st.isEmpty() || Math.random() > chance) return
  var c = st.copy()
  try {
    if (String(c.id) == 'tacz:modern_kinetic_gun') {
      var cd = c.get(Java.loadClass('net.minecraft.core.component.DataComponents').CUSTOM_DATA)
      if (cd) {
        var tag = cd.copyTag(), gid = String(tag.getString('GunId')).replace('tacz:', '')
        var mag = EQP.armes[gid] ? EQP.armes[gid][2] : 10
        tag.putInt('GunCurrentAmmoCount', Math.floor(Math.random() * (Math.floor(mag / 3) + 1)))
        tag.putBoolean('HasBulletInBarrel', false)
        c.set(Java.loadClass('net.minecraft.core.component.DataComponents').CUSTOM_DATA, Java.loadClass('net.minecraft.world.item.component.CustomData').of(tag))
        // une poignée de ses munitions quand ce n'est pas du 9 mm (le 9 mm tombe déjà avec le butin des Coupeurs)
        var am = EQP.armes[gid] ? EQP.armes[gid][1] : null
        if (am && am != 'tacz:9mm' && Math.random() < 0.5) {
          e.server.runCommandSilent('execute in ' + e.level.dimension + ' run summon item ' + e.x.toFixed(2) + ' ' + (e.y + 0.5).toFixed(2) + ' ' + e.z.toFixed(2) + ' {Item:{id:"tacz:ammo",count:' + (2 + Math.floor(Math.random() * 5)) + ',components:{"minecraft:custom_data":{AmmoId:"' + am + '"}}}}')
        }
      }
    }
  } catch (x) { console.warn('[EQP] chargeur : ' + x) }
  try { e.spawnAtLocation(c) } catch (x) { console.warn('[EQP] lâcher : ' + x) }
}

EntityEvents.death('easy_npc:humanoid', event => {
  var e = event.entity
  var coupeur = e.tags.contains('atheria_coupeur'), vin = e.tags.contains('dialogue.vinicius')
  if (!coupeur && !vin) return
  try {
    atheriaEqpLacher(e, e.getMainHandItem(), 1)
    atheriaEqpLacher(e, e.getOffhandItem(), 0.5)
  } catch (x) { console.warn('[EQP] mort : ' + x) }
})

// habitants armés : tenue selon la ville et le métier (null = habits de tous les jours)
//  - Longoni : la PAF (gilet + casque urbains ; le magasinier sans casque, on lui parle) ;
//  - Majicavo et le péage : les Coupeurs (gilet camouflé ; casque pour les guetteurs des miradors et le chef du barrage ;
//    Kavelia et le chef sans casque, on leur parle).
var EQP_HABITANTS = {
  longoni: { garde_sas: 'paf', garde_quai: 'paf', soldat: 'paf', sentinelle: 'paf', convoi: 'paf', magasinier: 'paf_dialogue',
    // lot F (5/12) : porte du district et tours casquées ; rondes et plantons tête nue (on voit qui est qui)
    garde_porte: 'paf', guetteur: 'paf', patrouille_route: 'paf_dialogue', patrouille_port: 'paf_dialogue', planton: 'paf_dialogue' },
  majicavo: {
    sentinelle: 'coupeur_casque', vigie: 'coupeur_casque', chef_barrage: 'coupeur_casque', geolier: 'coupeur', garde_prison: 'coupeur',
    peager: 'coupeur', armurier: 'coupeur', chef: 'coupeur_dialogue', kavelia: 'coupeur_dialogue'
  },
  peage: { garde: 'coupeur', guetteur: 'coupeur' }
}
function atheriaEqpTenueHabitant(ville, metier) {
  var t = EQP_HABITANTS[ville]
  return t && t[metier] ? t[metier] : null
}
// signature de la tenue (change quand Fracture Point arrive dans le pack : les habitants déjà là sont rhabillés une fois)
function atheriaEqpSignature(nom) {
  var t = EQP.tenues[nom]
  return t ? t.map(c => atheriaEqpPremier(c) || '-').join('|') : ''
}
// habiller un habitant déjà dans le monde, une fois par version de tenue ; le tireur garde un couteau à la ceinture
// numéro stable tiré d'un identifiant (même habitant = même tenue à chaque retour)
function atheriaEqpNum(cle) {
  var n = 0
  cle = String(cle)
  for (var i = 0; i < cle.length; i++) n = (n * 31 + cle.charCodeAt(i)) % 9973
  return n
}
function atheriaEqpHabitant(ent, ville, metier, tireur, cle) {
  var nom = atheriaEqpTenueHabitant(ville, metier)
  if (!nom) return
  var sig = atheriaEqpSignature(nom)
  if (ent.persistentData.getString('ahab_tenue') == sig) return
  atheriaEqpHabiller(ent, nom, cle != null ? atheriaEqpNum(cle) : null)
  if (tireur && ent.getOffhandItem().isEmpty() && atheriaEqpExiste(EQP.couteau)) ent.setItemSlot(Java.loadClass('net.minecraft.world.entity.EquipmentSlot').OFFHAND, Item.of(EQP.couteau))
  ent.persistentData.putString('ahab_tenue', sig)
}

// PNJ de quête en tenue : gilet seulement (on leur parle, le visage reste visible)
var EQP_QUETE = { 'dialogue.brigadier_rayek': 'paf_dialogue', 'dialogue.brigadiere_kayssi': 'paf_dialogue', 'dialogue.vinicius': 'coupeur_dialogue' }
// Vinicius tient son pistolet (il le lâche quand il tombe au péage)
var EQP_QUETE_ARMES = { 'dialogue.vinicius': 'm1911' }
function atheriaEqpPnjQuete(ent, tag) {
  var arme = EQP_QUETE_ARMES[tag]
  if (arme && ent.getMainHandItem().isEmpty()) {
    var a = EQP.armes[arme]
    ent.server.runCommandSilent('item replace entity ' + ent.uuid + ' weapon.mainhand with tacz:modern_kinetic_gun[custom_data={GunId:"' + a[0] + '",GunCurrentAmmoCount:' + a[2] + '}]')
  }
  var nom = EQP_QUETE[tag]
  if (!nom) return
  var sig = atheriaEqpSignature(nom)
  if (ent.persistentData.getString('eqp_tenue') == sig) return
  atheriaEqpHabiller(ent, nom)
  ent.persistentData.putString('eqp_tenue', sig)
}
