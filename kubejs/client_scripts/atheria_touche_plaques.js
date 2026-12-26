// Atheria - Fracture Point crée la touche « retirer les plaques » sur U sans l'inscrire dans les options du jeu : ni le menu
// des touches ni touches.txt ne peuvent la changer. U est la touche du tableau de bord des véhicules : on la lui rend ici.
try {
  Java.loadClass('com.raiiiden.warborn.client.event.ModKeybindings').REMOVE_PLATE_MENU.setKey(Java.loadClass('com.mojang.blaze3d.platform.InputConstants').UNKNOWN)
  Java.loadClass('net.minecraft.client.KeyMapping').resetMapping()
} catch (e) { console.error('[Atheria touches] plaques : ' + e) }
