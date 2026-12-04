// Atheria - une seule fois par installation : range les touches pour qu'aucune action importante n'en partage une autre.
// Gardées volontairement : R pour TaCZ et Underground Bunkers (recharger), clics pour tirer et viser,
// Espace et Ctrl pour l'hélicoptère, Maj, Alt et Ctrl comme modificateurs de Create et Jade.
// Ensuite, chaque joueur garde ses réglages.
var ATHERIA_LIBRE = 'key.keyboard.unknown'
var ATHERIA_TOUCHES = {
  // Essential
  'keybind.name.EMOTE_WHEEL': ATHERIA_LIBRE,
  'keybind.name.COSMETIC_STUDIO': ATHERIA_LIBRE,
  'keybind.name.CHAT_PEEK': ATHERIA_LIBRE,
  'keybind.name.ZOOM': ATHERIA_LIBRE,
  'keybind.name.SCREENSHOT_MANAGER': ATHERIA_LIBRE,
  'keybind.name.MENU_ACCESS': ATHERIA_LIBRE,
  'keybind.name.ESSENTIAL_FRIENDS': ATHERIA_LIBRE,
  // Armes : R recharger, G mode de tir, H inspecter, C ramper, O interagir, X mêlée, bouton 4 de la souris pour la lunette
  'key.tacz.melee.desc': 'key.keyboard.x',
  'key.tacz.zoom.desc': 'key.mouse.4',
  'key.cinematiczoom.zoom': 'key.mouse.5',
  // Soins
  'keybinds.show_wounds': 'key.keyboard.j',
  'keybinds.give_up': 'key.keyboard.backspace',
  // Inventaire
  'supplementaries.keybind.quiver': 'key.keyboard.i',
  'key.curios.open.desc': 'key.keyboard.comma',
  'key.sophisticatedbackpacks.inventory_interaction': ATHERIA_LIBRE,
  // Voix : V pour parler
  'key.mute_microphone': 'key.keyboard.backslash',
  'key.disable_voice_chat': ATHERIA_LIBRE,
  'key.voice_chat_group': ATHERIA_LIBRE,
  'key.hide_icons': ATHERIA_LIBRE,
  // Carte
  'gui.xaero_enlarge_map': ATHERIA_LIBRE,
  'gui.xaero_minimap_settings': ATHERIA_LIBRE,
  'gui.xaero_open_settings': ATHERIA_LIBRE,
  'gui.xaero_new_waypoint': 'key.keyboard.period',
  // Interface et divers
  'iris.keybind.reload': ATHERIA_LIBRE,
  'iris.keybind.shaderPackSelection': 'key.keyboard.f9',
  'key.kubejs.kubedex': ATHERIA_LIBRE,
  'Open configuration screen': ATHERIA_LIBRE,
  'key.corpse.death_history': 'key.keyboard.f7',
  'key.emotecraft.fastchoose': 'key.keyboard.y',
  // Caméra
  'key.shouldersurfing.swap_shoulder': 'key.keyboard.f8',
  'key.shouldersurfing.free_look': ATHERIA_LIBRE,
  'key.shouldersurfing.adjust_camera_left': ATHERIA_LIBRE,
  'key.shouldersurfing.adjust_camera_right': ATHERIA_LIBRE,
  'key.shouldersurfing.adjust_camera_in': ATHERIA_LIBRE,
  'key.shouldersurfing.adjust_camera_out': ATHERIA_LIBRE,
  'key.shouldersurfing.adjust_camera_up': ATHERIA_LIBRE,
  'key.shouldersurfing.adjust_camera_down': ATHERIA_LIBRE,
  // Véhicules de Jurassic Reborn
  'key.jurassicreborn.switch_seat': 'key.keyboard.semicolon',
  'key.jurassicreborn.next_station': 'key.keyboard.keypad.7',
  'key.jurassicreborn.helicopter_autopilot': 'key.keyboard.keypad.subtract',
  'key.jurassicreborn.helicopter_lock': 'key.keyboard.keypad.6',
  'key.jurassicreborn.helicopter_rotate_left': 'key.keyboard.left',
  'key.jurassicreborn.helicopter_rotate_right': 'key.keyboard.right',
  'key.jurassicreborn.helicopter_zoom_out': ATHERIA_LIBRE,
  'key.jurassicreborn.helicopter_zoom_in': ATHERIA_LIBRE,
  'key.jurassicreborn.microraptor_dismount': 'key.keyboard.keypad.divide'
}
var ATHERIA_TOUCHES_FICHIER = 'kubejs/config/atheria_touches_v2.json'
var atheriaTouchesFait = false

NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', event => {
  if (atheriaTouchesFait) return
  atheriaTouchesFait = true
  try {
    if (JsonIO.read(ATHERIA_TOUCHES_FICHIER)) return
    var mc = Client
    var Input = Java.loadClass('com.mojang.blaze3d.platform.InputConstants')
    var KeyMapping = Java.loadClass('net.minecraft.client.KeyMapping')
    mc.options.keyMappings.forEach(k => {
      var cible = ATHERIA_TOUCHES[String(k.getName())]
      if (cible) mc.options.setKey(k, Input.getKey(cible))
    })
    KeyMapping.resetMapping()
    mc.options.save()
    JsonIO.write(ATHERIA_TOUCHES_FICHIER, { fait: true })
  } catch (e) {
    console.error('[Atheria touches] ' + e)
  }
})

// Fracture Point (4/12) : ses touches par défaut tombaient sur des touches déjà prises (N zoom, B sac, H TaCZ).
// Rangées une seule fois, y compris chez les joueurs déjà installés : Fin vision nocturne ou thermique (K est l'arbre de compétences, F4 le Guide du survivant),
// Origine (Home) relever ou baisser les lunettes, sac à dos Fracture Point sans touche (on garde Sophisticated Backpacks).
var ATHERIA_TOUCHES_FP = {
  'key.warborn.toggle_special_vision': 'key.keyboard.end',
  'key.warborn.toggle_helmet_top': 'key.keyboard.home',
  'key.warborn.open_backpack': ATHERIA_LIBRE
}
var atheriaTouchesFpFait = false
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', event => {
  if (atheriaTouchesFpFait) return
  atheriaTouchesFpFait = true
  try {
    if (JsonIO.read('kubejs/config/atheria_touches_fp.json')) return
    var Input = Java.loadClass('com.mojang.blaze3d.platform.InputConstants')
    var KeyMapping = Java.loadClass('net.minecraft.client.KeyMapping')
    Client.options.keyMappings.forEach(k => {
      var cible = ATHERIA_TOUCHES_FP[String(k.getName())]
      if (cible) Client.options.setKey(k, Input.getKey(cible))
    })
    KeyMapping.resetMapping()
    Client.options.save()
    JsonIO.write('kubejs/config/atheria_touches_fp.json', { fait: true })
  } catch (e) {
    console.error('[Atheria touches FP] ' + e)
  }
})

// Zoom des cinématiques (4/12) : passe sur le bouton 5 de la souris. C sert déjà à descendre du microraptor et N à changer de main.
// Une seule fois, et seulement si le joueur l'avait encore sur C ou N (on ne touche pas à un choix personnel).
var atheriaTouchesZoomAttente = 60
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', event => {
  if (atheriaTouchesZoomAttente <= 0 || --atheriaTouchesZoomAttente > 0) return
  try {
    if (JsonIO.read('kubejs/config/atheria_touches_zoom.json')) return
    var Input = Java.loadClass('com.mojang.blaze3d.platform.InputConstants')
    var KeyMapping = Java.loadClass('net.minecraft.client.KeyMapping')
    Client.options.keyMappings.forEach(k => {
      if (String(k.getName()) != 'key.cinematiczoom.zoom') return
      var actuelle = String(k.saveString())
      if (actuelle == 'key.keyboard.c' || actuelle == 'key.keyboard.n') Client.options.setKey(k, Input.getKey('key.mouse.5'))
    })
    KeyMapping.resetMapping()
    Client.options.save()
    JsonIO.write('kubejs/config/atheria_touches_zoom.json', { fait: true })
  } catch (e) {
    console.error('[Atheria touches zoom] ' + e)
  }
})

// Vision nocturne (4/12) : F4 ouvre déjà le Guide du survivant (atheria_guide.js, touche lue directement), donc la vision
// passe sur Fin, à côté d'Origine qui relève les lunettes. Une seule fois, seulement si elle était encore sur F4.
var atheriaTouchesVisionAttente = 70
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', event => {
  if (atheriaTouchesVisionAttente <= 0 || --atheriaTouchesVisionAttente > 0) return
  try {
    if (JsonIO.read('kubejs/config/atheria_touches_vision.json')) return
    var Input = Java.loadClass('com.mojang.blaze3d.platform.InputConstants')
    var KeyMapping = Java.loadClass('net.minecraft.client.KeyMapping')
    Client.options.keyMappings.forEach(k => {
      if (String(k.getName()) != 'key.warborn.toggle_special_vision') return
      if (String(k.saveString()) == 'key.keyboard.f4') Client.options.setKey(k, Input.getKey('key.keyboard.end'))
    })
    KeyMapping.resetMapping()
    Client.options.save()
    JsonIO.write('kubejs/config/atheria_touches_vision.json', { fait: true })
  } catch (e) {
    console.error('[Atheria touches vision] ' + e)
  }
})
