// Atheria - Guide du survivant : ouvert avec F4, depuis le menu pause et l'inventaire, à tout moment.
// Le carnet du survivant a aussi son bouton à côté (menu pause et inventaire).
// Les livrets de MTS mènent ici, et un rappel apparaît la première fois qu'on touche à une mécanique.
var ATHERIA_GUIDE_TOUCHE = 293 // F4, libre dans le jeu de base et dans le pack
var ATHERIA_LIVRETS = { 'mts:mts.handbook_car': 'vehicules', 'mts:mts.handbook_plane': 'aeronefs' }
var ATHERIA_AIDES_FICHIER = 'kubejs/config/atheria_aides.json'
var ATHERIA_AIDES = [
  // arme et parkour : leçons en bannière avec les vraies touches du joueur (server_scripts/atheria_didacticiel_bases.js)
  { id: 'soin', objet: /^firstaid:/, texte: 'Soins : clic droit avec l\'objet, puis choisis la partie du corps. J montre tes blessures.' },
  { id: 'create', objet: /^create:/, texte: 'Create : survole un objet dans l\'inventaire et maintiens Z pour voir comment il marche.' }
]
var atheriaGuideAppuye = false
var atheriaAides = null
var atheriaAidesTemps = 0

function atheriaOuvrirGuide(chapitre) {
  Java.loadClass('fr.atheria.monde.guide.GuideEcran').ouvrir(chapitre || null, null)
}

// Carnet du survivant : le serveur renvoie ce qui est découvert, le carnet animé s'ouvre à la place du menu
function atheriaOuvrirCarnet() {
  var mc = Client
  if (mc.player == null) return
  mc.setScreen(null)
  mc.player.connection.sendCommand('carnet')
}

function atheriaAider(joueur, id, texte) {
  if (atheriaAides == null) atheriaAides = JsonIO.read(ATHERIA_AIDES_FICHIER) || {}
  if (atheriaAides[id]) return
  atheriaAides[id] = true
  JsonIO.write(ATHERIA_AIDES_FICHIER, atheriaAides)
  joueur.displayClientMessage(Component.string(texte + ' Plus de détails : F4.').gray(), false)
}

ClientEvents.tick(event => {
  var mc = Client
  try {
    var bas = Java.loadClass('com.mojang.blaze3d.platform.InputConstants').isKeyDown(mc.getWindow().getWindow(), ATHERIA_GUIDE_TOUCHE)
    if (bas && !atheriaGuideAppuye && mc.screen == null && mc.player != null) atheriaOuvrirGuide(null)
    atheriaGuideAppuye = bas
    var joueur = mc.player
    if (joueur == null) return
    atheriaAidesTemps++
    if (atheriaAidesTemps % 20 != 0 || ('' + joueur.level.dimension).indexOf('atheria_arene:') >= 0) return
    var objet = '' + joueur.getMainHandItem().getId()
    ATHERIA_AIDES.forEach(a => { if (a.objet.test(objet)) atheriaAider(joueur, a.id, a.texte) })
    if (joueur.getY() < 20 && !joueur.level.canSeeSky(joueur.blockPosition())) atheriaAider(joueur, 'mine', 'Mine : un plafond trop large s\'écroule, et sous le niveau 0, une flamme peut faire exploser une poche de gaz.')
  } catch (e) {
    console.error('[Atheria guide] ' + e)
  }
})

// Clic droit sur un livret MTS : le guide s'ouvre au bon chapitre
Object.keys(ATHERIA_LIVRETS).forEach(id => {
  ItemEvents.rightClicked(id, event => {
    atheriaOuvrirGuide(ATHERIA_LIVRETS[id])
    event.cancel()
  })
})

// Boutons : menu pause et inventaire. Priorité la plus basse, sinon FancyMenu les retire.
// La priorité est passée en objet Java et non en texte 'LOWEST' : convertir un texte ici lance le balayage des
// registres de KubeJS pendant le chargement des mods, et le jeu peut rester bloqué au lancement (vu le 25/12).
NativeEvents.onEvent(Java.loadClass('net.neoforged.bus.api.EventPriority').LOWEST, 'net.neoforged.neoforge.client.event.ScreenEvent$Init$Post', event => {
  try {
    var ecran = event.getScreen()
    var nom = '' + ecran
    var Button = Java.loadClass('net.minecraft.client.gui.components.Button')
    var Texte = Java.loadClass('net.minecraft.network.chat.Component')
    // Menu pause : Guide et Carnet sont posés par atheria_menu.js, avec le reste du menu (Mika 6/12)
    if (/\.InventoryScreen@/.test(nom)) {
      event.addListener(Button.builder(Texte.literal('?'), b => atheriaOuvrirGuide(null)).bounds(ecran.getGuiLeft() + 156, ecran.getGuiTop() - 16, 16, 14).build())
      event.addListener(Button.builder(Texte.literal('✎'), b => atheriaOuvrirCarnet()).tooltip(Java.loadClass('net.minecraft.client.gui.components.Tooltip').create(Texte.literal('Carnet du survivant'))).bounds(ecran.getGuiLeft() + 138, ecran.getGuiTop() - 16, 16, 14).build())
    }
  } catch (e) {
    console.error('[Atheria guide] ' + e)
  }
})
