// Atheria - menu principal épuré : FancyMenu ne peut pas masquer ces boutons, on les retire ici.
var ATHERIA_BOUTONS_RETIRES = /SpriteIconButton|supplementaries\..*ConfigButton|OpenCreateMenuButton/
var ATHERIA_ECRAN_TITRE = /\.TitleScreen@/
var ATHERIA_ECRAN_PAUSE = /\.PauseScreen@/
var ATHERIA_FOND = 'atheria:textures/gui/fond_menu.png'
var ATHERIA_VOILE = -1728053248 // noir à 60 %

// REJOINDRE (Mika 22/11) : remplace MULTIJOUEUR. Adresse en lettres depuis le 12/12 (enregistrement SRV vers 5031.mystrator.com:28416 ; l'IP 91.197.6.18:28416 marche toujours) et connecte directement au serveur Atheria (Minestrator).
// Le bouton MULTIJOUEUR est masqué dans la mise en page FancyMenu ; SOLO reste une partie normale.
var ATHERIA_SERVEUR = { nom: 'Atheria Zombie Edition', adresse: 'AtheriaZombies.minesr.com' }
function atheriaAjouterRejoindre(event, ecran, x, y) {
  var ImageButton = Java.loadClass('net.minecraft.client.gui.components.ImageButton')
  var WidgetSprites = Java.loadClass('net.minecraft.client.gui.components.WidgetSprites')
  var images = new WidgetSprites('atheria:menu_rejoindre', 'atheria:menu_rejoindre_survol')
  event.addListener(new ImageButton(x, y, 120, 16, images, b => {
    var ConnectScreen = Java.loadClass('net.minecraft.client.gui.screens.ConnectScreen')
    var ServerAddress = Java.loadClass('net.minecraft.client.multiplayer.resolver.ServerAddress')
    var ServerData = Java.loadClass('net.minecraft.client.multiplayer.ServerData')
    var Type = Java.loadClass('net.minecraft.client.multiplayer.ServerData$Type')
    var donnees = new ServerData(ATHERIA_SERVEUR.nom, ATHERIA_SERVEUR.adresse, Type.OTHER)
    ConnectScreen.startConnecting(ecran, Client, ServerAddress.parseString(ATHERIA_SERVEUR.adresse), donnees, false, null)
  }))
}

// APPARENCE : ouvre la garde-robe Essential (skins et cosmétiques), au menu principal comme en pleine partie.
// Mika 6/12 : le clic plantait le jeu (kick puis crash) quand Essential n'avait pas encore démarré : il ne se charge
// qu'au lancement qui suit son installation par atheria-maj. Le mod atheria_accueil (1.0.10+) ouvre la garde-robe ou,
// à défaut, explique qu'elle s'active au prochain lancement. Sans lui, essai prudent : jamais d'erreur non rattrapée.
function atheriaOuvrirApparence(ecran) {
  try {
    if (Platform.isLoaded('atheria_accueil')) {
      Java.loadClass('fr.atheria.accueil.client.MenuAtheria').ouvrirApparence(ecran)
      return
    }
  } catch (e) {
    console.warn('[Atheria menu] apparence via atheria_accueil : ' + e)
  }
  try {
    Client.setScreen(new (Java.loadClass('gg.essential.gui.wardrobe.Wardrobe'))())
  } catch (e) {
    console.warn('[Atheria menu] garde-robe Essential indisponible : ' + e)
    Client.player && Client.player.displayClientMessage(Java.loadClass('net.minecraft.network.chat.Component')
      .literal('La garde-robe s\'active au prochain lancement du jeu.'), true)
  }
}

function atheriaAjouterApparence(event, ecran, x, y) {
  var ImageButton = Java.loadClass('net.minecraft.client.gui.components.ImageButton')
  var WidgetSprites = Java.loadClass('net.minecraft.client.gui.components.WidgetSprites')
  var images = new WidgetSprites('atheria:menu_apparence', 'atheria:menu_apparence_survol')
  event.addListener(new ImageButton(x, y, 120, 16, images, b => atheriaOuvrirApparence(ecran)))
}

// Menu pause épuré (Mika 6/12 : « le plus propre possible et le moins chargé ») : six boutons au style du jeu,
//   Reprendre la partie
//   Guide        | Carnet
//   Apparence    | Options...
//   Sauvegarder et quitter
// Tout le reste est retiré : Progrès, Statistiques, Donner son avis, Signaler un bug (site de Mojang), Ouvrir au LAN,
// Mods, et les boutons ajoutés par Create, Supplementaries et Simple Blood (ce dernier arrive après : masqué au tick).
var ATHERIA_PAUSE_GARDES = /'menu\.returnToGame'|'menu\.options'|'menu\.returnToMenu'|'menu\.disconnect'/
function atheriaMenuPause(event) {
  var ecran = event.getScreen()
  var Button = Java.loadClass('net.minecraft.client.gui.components.Button')
  var Texte = Java.loadClass('net.minecraft.network.chat.Component')
  var garde = {}, retires = []
  event.getListenersList().forEach(w => {
    var t = '' + w
    if (/StringWidget/.test(t)) return
    var m = ''
    try { m = '' + w.getMessage() } catch (e) {}
    var k = m.match(ATHERIA_PAUSE_GARDES)
    if (k && /^net\.minecraft\.client\.gui\.components\.Button@/.test(t)) garde[k[0]] = w
    else retires.push(w)
  })
  var reprendre = garde["'menu.returnToGame'"]
  if (!reprendre) return   // menu pause sans boutons (F3 + Échap) : on n'y touche pas
  retires.forEach(w => event.removeListener(w))
  var x = Math.floor(ecran.width / 2) - 102, y = reprendre.getY(), pas = 24
  function placer(w, col, ligne, large) { w.setX(col == 1 ? x + 106 : x); w.setY(y + ligne * pas); w.setWidth(large ? 204 : 98) }
  placer(reprendre, 0, 0, true)
  var guide = Button.builder(Texte.literal('Guide'), b => atheriaOuvrirGuide(null)).bounds(0, 0, 98, 20).build()
  var carnet = Button.builder(Texte.literal('Carnet'), b => atheriaOuvrirCarnet()).bounds(0, 0, 98, 20).build()
  var apparence = Button.builder(Texte.literal('Apparence'), b => atheriaOuvrirApparence(ecran)).bounds(0, 0, 98, 20).build()
  // Mode paisible (Mika 26/12 : « un bouton dédié dans le menu ») : le serveur répond en ouvrant l'écran
  var paisible = Button.builder(Texte.literal('Mode paisible'), b => { Client.setScreen(null); Client.player.connection.sendCommand('paisible ecran') }).bounds(0, 0, 98, 20).build()
  event.addListener(guide); event.addListener(carnet); event.addListener(apparence); event.addListener(paisible)
  placer(guide, 0, 1); placer(carnet, 1, 1); placer(apparence, 0, 2)
  if (garde["'menu.options'"]) placer(garde["'menu.options'"], 1, 2)
  var quitter = garde["'menu.returnToMenu'"] || garde["'menu.disconnect'"]
  placer(paisible, 0, 3, true)
  if (quitter) placer(quitter, 0, 4, true)
}

// Priorité la plus basse : Create ajoute son bouton pendant ce même événement
// La priorité est passée en objet Java et non en texte 'LOWEST' : convertir un texte ici lance le balayage des
// registres de KubeJS pendant le chargement des mods, et le jeu peut rester bloqué au lancement (vu le 25/12).
NativeEvents.onEvent(Java.loadClass('net.neoforged.bus.api.EventPriority').LOWEST, 'net.neoforged.neoforge.client.event.ScreenEvent$Init$Post', event => {
  try {
    // KubeJS interdit getClass() : le nom de la classe se lit dans le texte de l'objet
    if (ATHERIA_ECRAN_PAUSE.test('' + event.getScreen())) {
      atheriaMenuPause(event)
      return
    }
    if (!ATHERIA_ECRAN_TITRE.test('' + event.getScreen())) return
    // Depuis le menu D (2/12) : le mod atheria_accueil dessine tout le menu principal et ses boutons
    if (Platform.isLoaded('atheria_accueil')) return
    var retires = []
    event.getListenersList().forEach(w => {
      if (ATHERIA_BOUTONS_RETIRES.test('' + w)) retires.push(w)
      else if (w.getMessage && /'menu\.multiplayer'/.test('' + w.getMessage())) retires.push(w)
    })
    retires.forEach(w => event.removeListener(w))
    atheriaAjouterRejoindre(event, event.getScreen(), 44, Math.floor(event.getScreen().height / 2) - 10)
    atheriaAjouterApparence(event, event.getScreen(), 44, Math.floor(event.getScreen().height / 2) + 10)
  } catch (e) {
    console.error('[Atheria menu] ' + e)
  }
})

// Simple Blood ajoute le sien après cet événement (accueil et menu pause) : invisible et inactif une fois l'écran ouvert
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', event => {
  var ecran = Client.screen
  if (!ecran) return
  var pause = ATHERIA_ECRAN_PAUSE.test('' + ecran)
  if (!pause && !ATHERIA_ECRAN_TITRE.test('' + ecran)) return
  if (!pause && Platform.isLoaded('atheria_accueil')) return
  try {
    ecran.children().forEach(w => {
      if (/BloodButton@/.test('' + w) && w.visible) {
        w.visible = false
        w.active = false
      }
    })
  } catch (e) {
    console.error('[Atheria menu] ' + e)
  }
})

// Tous les menus hors partie (options, multijoueur...) reprennent le fond de l'accueil, assombri pour la lecture.
// L'accueil a son propre fond dans FancyMenu, et les menus en partie gardent le jeu visible derrière.
var atheriaFondErreur = false
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ScreenEvent$BackgroundRendered', event => {
  if (atheriaFondErreur || Client.level) return
  var ecran = event.getScreen()
  if (ATHERIA_ECRAN_TITRE.test('' + ecran)) return
  try {
    var g = event.getGuiGraphics()
    var l = ecran.width
    var h = ecran.height
    g['blit(net.minecraft.resources.ResourceLocation,int,int,float,float,int,int,int,int)'](ATHERIA_FOND, 0, 0, 0.0, 0.0, l, h, l, h)
    g.fill(0, 0, l, h, ATHERIA_VOILE)
  } catch (e) {
    atheriaFondErreur = true
    console.error('[Atheria menu] ' + e)
  }
})

// Table d'armurier et cultivateur : leur fenêtre fait plus de 340 de large (aucune autre du pack ne dépasse 280), les
// boutons du livre de quêtes, en haut à gauche, se posaient dessus en 1280x720 et 1366x768. FTB Library a une liste
// d'écrans sans ces boutons.
try {
  Java.loadClass('dev.ftb.mods.ftblibrary.api.client.FTBLibraryClientApi').get().addSidebarScreenBlacklist(
    'com.tacz.guns.client.gui.GunSmithTableScreen', 'net.vit.jurassicreborn.client.screens.CultivatorScreen')
} catch (e) {
  console.warn('[Atheria menu] boutons du livre sur les fenêtres larges : ' + e)
}
