// Mise à jour des bases : à quoi sert l'objet et le niveau de base demandé (mêmes niveaux que server_scripts/atheria_base_defenses.js),
// et, dans le livre de recettes, seulement les objets de SecurityCraft qu'on peut fabriquer (le mod en a plus de 600)
var BASE_OBJETS = {
  'atheria:cadenas_1': [1, 'Clic droit sur ton coffre pour le fermer.'],
  'atheria:cadenas_2': [25, 'Clic droit sur ton coffre. Plus dur à crocheter.'],
  'atheria:cadenas_3': [75, 'Clic droit sur ton coffre. Le plus dur à crocheter.'],
  'atheria:crochet': [0, 'Clic droit sur un coffre fermé, en ville ou en guerre.'],
  'atheria:truelle': [10, 'Clic droit : construit. Accroupi et clic droit : change de mode.'],
  'securitycraft:security_camera': [10, 'Montre sur tes écrans ce qui se passe.'],
  'securitycraft:keypad_frame': [10, 'Écran : clic droit pour changer de caméra.'],
  'securitycraft:keypad_door_item': [10, 'Tu choisis le code. Ton alliance passe sans le taper.'],
  'securitycraft:alarm': [10, 'Sonne quand elle reçoit du courant.'],
  'securitycraft:panic_button': [10, 'Allume ou éteint tes alarmes.'],
  'securitycraft:motion_activated_light': [10, 'S\'allume quand quelqu\'un passe.'],
  'securitycraft:universal_block_reinforcer_lvl1': [25, 'Clic gauche sur un mur de ta base pour le blinder.'],
  'securitycraft:electrified_iron_fence': [25, 'Blesse les infectés et les ennemis en guerre.'],
  'securitycraft:cage_trap': [25, 'Enferme 15 s un infecté ou un ennemi en guerre.'],
  'securitycraft:claymore': [25, 'Explose devant un infecté ou un ennemi en guerre.'],
  'securitycraft:laser_block': [50, 'Pose 2 lasers face à face : le rayon coupé envoie du courant.'],
  'securitycraft:scanner_door_item': [50, 'S\'ouvre quand tu la regardes.'],
  'securitycraft:keycard_reader': [50, 'Ouvre la porte voisine avec un badge.'],
  'securitycraft:keycard_lv1': [0, 'Clic droit sur ton lecteur pour le relier.'],
  'securitycraft:sentry': [50, 'Tourelle. Clic droit avec des balles de 9 mm pour la charger.'],
  'securitycraft:wire_cutters': [0, 'Désamorce les mines d\'un ennemi en guerre.']
}
ItemEvents.modifyTooltips(event => {
  Object.keys(BASE_OBJETS).forEach(id => {
    var o = BASE_OBJETS[id], l = [Text.gray(o[1])]
    if (o[0] > 1) l.push(Text.gold('Base niveau ' + o[0]))
    event.add(id, l)
  })
})
RecipeViewerEvents.removeEntries('item', event => {
  Ingredient.of('@securitycraft').itemIds.forEach(id => { if (!BASE_OBJETS['' + id]) event.remove('' + id) })
})
