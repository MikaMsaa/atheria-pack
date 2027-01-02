// Atheria - dans l'infobulle (inventaire et JEI), quand un objet sans recette se fabrique, ou comment l'avoir (Mika 29/12 :
// « les joueurs viennent régulièrement me poser la question si tel item est craftable ou non »).
// Recopie les verrous du serveur, qui restent la seule règle :
//  - paliers de fabrication par date : server_scripts/atheria_paliers.js (sur le serveur seulement) ; objets de PAL_OBJETS
//    tirés des recettes que ses expressions retirent (fracturepoint 3.0.0-PT1-fix, spore), armes recopiées telles quelles ;
//  - armes lourdes : startup_scripts/atheria_calendrier_armes.js (lu directement) ;
//  - quêtes : atheria_exclusifs.js, atheria_exclusifs_quetes.js, atheria_recettes.js ; Eniy : atheria_eniy.js, atheria_coffre_fort.js.
// Si un de ces fichiers change, changer ce tableau aussi. Une recette retirée revient au redémarrage de 4 h (Réunion,
// 0 h UTC) qui suit sa date : c'est ce jour-là qui est affiché.
var PAL_JOURS = [4, 8, 11, 15, 18, 22]
var PAL_ARMES = {
  4: ['hk_mp5a5', 'ump45', 'deagle', 'timeless50', 'lonetrail', 'b93r'],
  8: ['ak47', 'm16a1', 'm16a4', 'type_81', 'aug', 'qbz_95', 'scar_l', 'p90'],
  11: ['m1014', 'fn_fal', 'hk_g3', 'g36k', 'qbz_191', 'hk416d', 'm700', 'vector45'],
  15: ['mk14', 'spr15hb'],
  18: ['scar_h', 'spas_12', 'taurus500']
}
var PAL_OBJETS = {
  4: ["fracturepoint:beta7_boots", "fracturepoint:beta7_boots_ash", "fracturepoint:beta7_boots_slate", "fracturepoint:beta7_nvg_helmet", "fracturepoint:beta7_nvg_helmet_ash", "fracturepoint:beta7_nvg_helmet_slate", "fracturepoint:fsb_boots", "fracturepoint:fsb_machine_gunner_helmet", "fracturepoint:fsb_soldier_helmet", "fracturepoint:fsb_squad_leader_helmet", "fracturepoint:ghillie_boots_acacia", "fracturepoint:ghillie_boots_birch", "fracturepoint:ghillie_boots_dark_oak", "fracturepoint:ghillie_boots_jungle", "fracturepoint:ghillie_boots_mangrove", "fracturepoint:ghillie_boots_oak", "fracturepoint:ghillie_boots_snow", "fracturepoint:ghillie_boots_spruce", "fracturepoint:ghillie_helmet_acacia", "fracturepoint:ghillie_helmet_birch", "fracturepoint:ghillie_helmet_dark_oak", "fracturepoint:ghillie_helmet_jungle", "fracturepoint:ghillie_helmet_mangrove", "fracturepoint:ghillie_helmet_oak", "fracturepoint:ghillie_helmet_snow", "fracturepoint:ghillie_helmet_spruce", "fracturepoint:insurgency_shturmovik_helmet", "fracturepoint:iz_boots_desert", "fracturepoint:iz_boots_forest", "fracturepoint:iz_boots_ops", "fracturepoint:iz_boots_snow", "fracturepoint:iz_boots_urban", "fracturepoint:iz_helmet_desert", "fracturepoint:iz_helmet_forest", "fracturepoint:iz_helmet_ops", "fracturepoint:iz_helmet_snow", "fracturepoint:iz_helmet_urban", "fracturepoint:iz_machine_gunner_helmet_desert", "fracturepoint:iz_machine_gunner_helmet_forest", "fracturepoint:iz_machine_gunner_helmet_ops", "fracturepoint:iz_machine_gunner_helmet_snow", "fracturepoint:iz_machine_gunner_helmet_urban", "fracturepoint:nato_helmet", "fracturepoint:nato_helmet_woodland", "fracturepoint:nato_sqad_leader_helmet", "fracturepoint:nato_sqad_leader_helmet_woodland", "fracturepoint:nato_ukr_helmet", "fracturepoint:nato_ukr_helmet_woodland", "fracturepoint:ratnik_boots", "fracturepoint:ratnik_helmet", "fracturepoint:ru_helmet", "fracturepoint:soviet_boots", "fracturepoint:soviet_officer_helmet", "fracturepoint:soviet_soldier_helmet", "fracturepoint:sso_boots", "fracturepoint:sso_machine_gunner_helmet", "fracturepoint:sso_soldier_helmet", "fracturepoint:sso_squad_leader_helmet"],
  8: ["fracturepoint:beta7_chestplate", "fracturepoint:beta7_chestplate_ash", "fracturepoint:beta7_chestplate_slate", "fracturepoint:beta7_leggings", "fracturepoint:beta7_leggings_ash", "fracturepoint:beta7_leggings_slate", "fracturepoint:fsb_leggings", "fracturepoint:fsb_machine_gunner_chestplate", "fracturepoint:fsb_soldier_chestplate", "fracturepoint:fsb_squad_leader_chestplate", "fracturepoint:ghillie_chestplate_acacia", "fracturepoint:ghillie_chestplate_birch", "fracturepoint:ghillie_chestplate_dark_oak", "fracturepoint:ghillie_chestplate_jungle", "fracturepoint:ghillie_chestplate_mangrove", "fracturepoint:ghillie_chestplate_oak", "fracturepoint:ghillie_chestplate_snow", "fracturepoint:ghillie_chestplate_spruce", "fracturepoint:ghillie_leggings_acacia", "fracturepoint:ghillie_leggings_birch", "fracturepoint:ghillie_leggings_dark_oak", "fracturepoint:ghillie_leggings_jungle", "fracturepoint:ghillie_leggings_mangrove", "fracturepoint:ghillie_leggings_oak", "fracturepoint:ghillie_leggings_snow", "fracturepoint:ghillie_leggings_spruce", "fracturepoint:insurgency_shturmovik_chestplate", "fracturepoint:iz_chestplate_desert", "fracturepoint:iz_chestplate_forest", "fracturepoint:iz_chestplate_ops", "fracturepoint:iz_chestplate_snow", "fracturepoint:iz_chestplate_urban", "fracturepoint:iz_leggings_desert", "fracturepoint:iz_leggings_forest", "fracturepoint:iz_leggings_ops", "fracturepoint:iz_leggings_snow", "fracturepoint:iz_leggings_urban", "fracturepoint:iz_machine_gunner_chestplate_desert", "fracturepoint:iz_machine_gunner_chestplate_forest", "fracturepoint:iz_machine_gunner_chestplate_ops", "fracturepoint:iz_machine_gunner_chestplate_snow", "fracturepoint:iz_machine_gunner_chestplate_urban", "fracturepoint:mashinegunner_ru_chestplate", "fracturepoint:nato_mg_chestplate", "fracturepoint:nato_mg_chestplate_woodland", "fracturepoint:nato_shturmovik2_chestplate", "fracturepoint:nato_shturmovik2_chestplate_woodland", "fracturepoint:nato_shturmovik_chestplate", "fracturepoint:nato_shturmovik_chestplate_woodland", "fracturepoint:nato_sqad_leader_chestplate", "fracturepoint:nato_sqad_leader_chestplate_woodland", "fracturepoint:nato_ukr_chestplate", "fracturepoint:nato_ukr_chestplate_woodland", "fracturepoint:polyethylene_plate_level_iii", "fracturepoint:ratnik_chestplate", "fracturepoint:ratnik_chestplate_variant", "fracturepoint:ratnik_leggings", "fracturepoint:razvetchik_chestplate", "fracturepoint:shturmovik_ru_chestplate", "fracturepoint:shturmovikv2_chestplate", "fracturepoint:soviet_leggings", "fracturepoint:soviet_officer_chestplate", "fracturepoint:soviet_soldier_chestplate", "fracturepoint:squad_lider_ru_chestplate", "fracturepoint:sso_machine_gunner_chestplate", "fracturepoint:sso_machine_gunner_leggings", "fracturepoint:sso_soldier_chestplate", "fracturepoint:sso_soldier_leggings", "fracturepoint:sso_squad_leader_chestplate", "fracturepoint:sso_squad_leader_leggings", "fracturepoint:steel_plate_level_iii", "spore:plated_boots", "spore:plated_chest", "spore:plated_helmet", "spore:plated_pants"],
  15: ["fracturepoint:ceramic_plate_level_iv", "fracturepoint:composite_plate_level_iv", "fracturepoint:killa_chestplate", "fracturepoint:killa_helmet", "fracturepoint:tagilla_chestplate", "fracturepoint:tagilla_helmet", "fracturepoint:tagilla_leggings", "fracturepoint:tagilla_molot", "spore:inf_boots", "spore:inf_chest", "spore:inf_helmet", "spore:inf_pants"],
  22: ["fracturepoint:insurgency_commander_boots", "fracturepoint:insurgency_commander_chestplate", "fracturepoint:insurgency_commander_helmet", "fracturepoint:insurgency_commander_leggings", "fracturepoint:insurgency_commander_shoulderpads", "fracturepoint:insurgency_commander_uniform", "spore:inf_up_boots", "spore:inf_up_chest", "spore:inf_up_helmet", "spore:inf_up_pants"],
}
// objets sans recette -> ce qui s'affiche après « Pas de recette : » (ceux cachés de JEI ne sont pas repris)
var DEB_SANS = {
  'fracturepoint:ratnik_uniform': 'récompense unique (25 contrats des Coupeurs).',
  'fracturepoint:soviet_uniform': 'récompense unique (25 contrats des Pêcheurs du Sud).',
  'fracturepoint:ghillie_uniform_jungle': 'récompense unique (25 contrats de Coconi).',
  'fracturepoint:ghillie_uniform_snow': 'récompense unique (25 contrats des Enfants du Choléra).',
  'fracturepoint:insurgency_commander_uniform': 'récompense unique (25 contrats des Passeurs).',
  'fracturepoint:ghillie_uniform_mangrove': 'récompense unique (25 contrats des Goblini).',
  'fracturepoint:beta7_uniform': 'récompense unique (25 contrats de la PAF).',
  'trydeas_meleez:katana': 'récompense unique (contrat « La phase 2 »).',
  'sophisticatedbackpacks:stack_upgrade_tier_3': 'récompense unique (les 4 métiers).',
  'sophisticatedstorage:netherite_chest': 'récompense unique (les 10 quêtes de survie).',
  'tacz:muzzle_silencer_mirage': 'récompense unique (10 contrats des Passeurs).',
  'tacz:scope_mk5hd': 'récompense unique (10 contrats des Goblini).',
  'minecraft:wolf_armor': 'récompense unique (10 contrats de Coconi).',
  'spore:bile_blaster': 'récompense unique (10 contrats des Enfants du Choléra).',
  'lrtactical:flash_shield': 'récompense unique (10 contrats de la PAF).',
  'create:wand_of_symmetry': 'récompense unique (métier).',
  'spore:boomerang': 'récompense unique (métier).',
  'railways:red_conductor_cap': 'récompense unique (métier).',
  'create:extendo_grip': 'récompense unique (métier).',
  'create:netherite_backtank': 'récompense unique (quête de survie « plongée »).',
  'thirstcanteen:dragon_bottle': 'récompense unique (quête de survie « eau potable »).',
  'spore:acidic_assassin': 'récompense unique (chapitre 3).',
  'sophisticatedbackpacks:everlasting_upgrade': 'récompense unique (chapitre 2).',
  'parcool:grappling_hook': 'récompense unique (13 lieux explorés).',
  'explorerscompass:explorerscompass': 'récompense unique (8 lieux explorés).',
  'naturescompass:naturescompass': 'récompense unique (4 lieux explorés).',
  'atheria:carte_vip': 'récompense unique (10 Puffs trouvées).',
  'create:potato_cannon': 'récompense unique (5 Puffs trouvées).',
  'mts:svmp.valkyriespiderhred': 'récompense unique (40 archives lues).',
  'tacz:deagle_golden': 'récompense unique (30 archives lues).',
  'sophisticatedbackpacks:inception_upgrade': 'récompense unique (20 archives lues).',
  'sophisticatedbackpacks:netherite_backpack': 'récompense unique (10 archives lues).',
  'tacz:sks_tactical': 'récompense du chapitre 3.',
  'tacz:m4a1': 'récompense du chapitre 4 (choix de la PAF).',
  'tacz:hk_mk23': 'récompense du chapitre 5.',
  'tacz:scope_acog_ta31': 'récompense du chapitre 3.',
  'tacz:muzzle_silencer_knight_qd': 'récompense des chapitres 1 et 5.',
  'minecraft:enchanting_table': 'les enchantements n\'existent pas sur l\'île.'   // atheria_sans_enchantement.js (serveur)
}
;['minecraft:ender_chest', 'atheria:chocolat_dubai', 'militaristic_armor:stimpack', 'fracturepoint:simple_nvg_goggles', 'atheria:passe_eniy']
  .forEach(id => { DEB_SANS[id] = 'vendu seulement par Eniy.' })
;['levitation', 'teleport', 'snow', 'zombie', 'potion', 'lightning', 'launch', 'fake'].map(n => 'landmines:' + n + '_landmine')
  .concat(['create:repackager', 'ftbquests:screen_1', 'ftbquests:screen_3', 'ftbquests:screen_5', 'ftbquests:screen_7', 'ftbquests:task_screen_configurator'])
  .forEach(id => { DEB_SANS[id] = 'retiré du jeu.' })   // atheria_overworld.js, atheria_anti_duplication.js
var DEB_CHAPITRES = [7, 14, 21, 28, 35]   // ouverture des chapitres 2 à 5 et du final (server_scripts/atheria_actes_calendrier.js)
var DEB_JOURS_NOMS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']

// objet ou arme (clé « tacz:<GunId> ») -> { j: jours après l'ouverture, lourde: vrai si aussi absente du butin }
var DEB_DATES = {}
PAL_JOURS.forEach(j => {
  ;(PAL_ARMES[j] || []).forEach(a => { DEB_DATES['tacz:' + a] = { j: j } })
  ;(PAL_OBJETS[j] || []).forEach(id => { DEB_DATES[id] = { j: j } })
})

function atheriaDebOuverture(v) {
  if (v.t == null) {
    // armes lourdes : la date est déjà en millisecondes (atheria_calendrier_armes.js)
    var d = v.ms != null ? v.ms : global.atheriaSaisonDate(v.j)
    v.t = Math.ceil(d / 86400000) * 86400000
    var jours = (d - global.atheriaSaisonDate(0)) / 86400000, n = 1
    DEB_CHAPITRES.forEach(c => { if (jours >= c) n++ })
    var o = new Date(v.t)
    v.quand = DEB_JOURS_NOMS[o.getUTCDay()] + ' ' + o.getUTCDate() + '/' + (o.getUTCMonth() + 1)
    v.chap = n > 5 ? 'du chapitre final' : 'du chapitre ' + n
  }
  return v
}

var DEB_DONNEES = Java.loadClass('net.minecraft.core.component.DataComponents')
function atheriaDebCle(stack, id) {
  if (id != 'tacz:modern_kinetic_gun' && id != 'tacz:attachment') return id
  var cd = stack.get(DEB_DONNEES.CUSTOM_DATA)
  if (cd == null) return id
  var t = cd.copyTag(), s = '' + (id == 'tacz:attachment' ? t.getString('AttachmentId') : t.getString('GunId'))
  return s.indexOf(':') >= 0 ? s : 'tacz:' + s
}

var DEB_LOURDES = null
// lignes à ajouter sous le nom de l'objet, ou null
function atheriaDebLignes(stack) {
  if (!DEB_LOURDES) {
    DEB_LOURDES = {}
    ;(global.ATHERIA_ARMES_LOURDES || []).forEach(v => v[1].forEach(id => { DEB_LOURDES[id] = { ms: v[0], lourde: true } }))
  }
  var cle = atheriaDebCle(stack, '' + stack.getItem().builtInRegistryHolder().key().location())
  var v = DEB_DATES[cle] || DEB_LOURDES[cle]
  if (v) {
    atheriaDebOuverture(v)
    if (Date.now() >= v.t) return [Text.green('Fabricable à l\'établi')]
    return [Text.gold('Pas encore fabricable').append(Text.gray(' : à l\'établi dès le ' + v.quand + ', semaine ' + v.chap + '.')),
      Text.darkGray(v.lourde ? 'Introuvable sur l\'île avant cette date.' : 'En attendant : coffres dangereux, Eniy, autres survivants.')]
  }
  return DEB_SANS[cle] ? [Text.aqua('Pas de recette').append(Text.gray(' : ' + DEB_SANS[cle]))] : null
}

function atheriaDebArme(stack) { return '' + stack.getItem().builtInRegistryHolder().key().location() == 'tacz:modern_kinetic_gun' }

NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent', event => {
  try {
    var stack = event.getItemStack()
    if (stack.isEmpty() || atheriaDebArme(stack)) return
    var l = atheriaDebLignes(stack)
    if (l) l.forEach((c, i) => event.getToolTip().add(1 + i, c))
  } catch (e) {}
})

// armes TaCZ : leur infobulle dessinée repousse les lignes ordinaires tout en bas ; on place les nôtres sous le nom
var DEB_EITHER = Java.loadClass('com.mojang.datafixers.util.Either')
NativeEvents.onEvent('net.neoforged.neoforge.client.event.RenderTooltipEvent$GatherComponents', event => {
  try {
    var stack = event.getItemStack()
    if (stack.isEmpty() || !atheriaDebArme(stack)) return
    var l = atheriaDebLignes(stack), el = event.getTooltipElements()
    if (l) l.forEach((c, i) => el.add(Math.min(1 + i, el.size()), DEB_EITHER.left(c)))
  } catch (e) {}
})
