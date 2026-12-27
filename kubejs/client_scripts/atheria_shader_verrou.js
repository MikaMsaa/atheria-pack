// Atheria - shader verrouillé (Mika 8/12) : « les joueurs ne peuvent pas changer les paramètres de shader, ni en rajouter,
// ni en changer, ils peuvent seulement le désactiver » ; « les minerais sont lumineux avec Complementary, ça casse le jeu ».
//  - Le bouton des réglages vidéo dit leur état avant le clic : « Shaders : activés » ou « Shaders : coupés » (Mika 27/12).
//  - L'écran des shaders d'Iris ne s'ouvre jamais : une question dit d'abord ce qui va
//    changer et que le jeu se fige quelques secondes (Mika 27/12 : les joueurs croyaient à un plantage). Aucun autre pack, aucun réglage du pack.
//  - Le pack choisi reste Complementary Unbound, et ses réglages restent ceux d'Atheria (VERROU ci-dessous, dont
//    GLOWING_ORE_MASTER=0 : minerais éteints). Toute autre valeur est remise au plus tard 10 s après.
//  - Seules les clés de qualité que le mod atheria_reglages règle selon la machine (LIBRES) restent modifiables.
// Le fichier livré shaderpacks/ComplementaryUnbound_r5.9.3.zip.txt contient les mêmes valeurs que VERROU.
var SHADER_VERROU = {
  pack: 'ComplementaryUnbound_r5.9.3.zip',
  VERROU: {
    ATM_COLOR_MULTS: 'true', ATM_FOG_DISTANCE: '70', ATM_NIGHT_I: '0.05', AURORA_STYLE_DEFINE: '0', CAVE_FOG: 'false',
    CAVE_LIGHTING: '0', CLOUD_UNBOUND_AMOUNT: '1.20', CLOUD_UNBOUND_RAIN_ADD: '0.60', COLORGRADING: 'true', GR_BB: '92',
    GR_RR: '96', GLOWING_ORE_MASTER: '0', LIGHTSHAFT_SMOKE: 'true', LIGHT_COLOR_MULTS: 'true', LIGHT_NIGHT_I: '0.20',
    MOON_PHASE_DARK: '0.30', MOON_PHASE_INF_LIGHT: 'true', NIGHT_STAR_AMOUNT: '1', RAINBOWS: '0', RAIN_PUDDLES: '1',
    TM_CONTRAST: '1.10', TM_DARK_DESATURATION: '0.50', TM_EXPOSURE: '0.95', T_SATURATION: '0.75', T_VIBRANCE: '0.80'
  },
  // clés de qualité posées par atheria_reglages (Leviers.CLES_SHADER, profils de Complementary)
  LIBRES: ['SHADOW_QUALITY', 'shadowDistance', 'WATER_REFLECT_QUALITY', 'BLOCK_REFLECT_QUALITY', 'LIGHTSHAFT_QUALI_DEFINE',
    'SSAO_QUALI_DEFINE', 'FXAA_DEFINE', 'DETAIL_QUALITY', 'CLOUD_QUALITY', 'ANISOTROPIC_FILTER', 'COLORED_LIGHTING',
    'WORLD_SPACE_REFLECTIONS', 'ENTITY_SHADOW'],
  periode: 200,
  compteur: 0
}
var SHADER_FU = Java.loadClass('org.apache.commons.io.FileUtils')
var SHADER_ECRAN = null   // chargé au premier écran ouvert, jamais pendant le lancement (blocage du 25/12)
var SHADER_NOM = null     // la fin du texte du bouton, que Sodium relit à chaque image

function atheriaShaderMeme(a, b) {
  var x = parseFloat(a), y = parseFloat(b)
  if (!isNaN(x) && !isNaN(y)) return x == y
  return String(a) == String(b)
}

// Remet le pack et ses réglages ; vrai si quelque chose a changé
function atheriaShaderRemettre() {
  var change = false
  var Iris = Java.loadClass('net.irisshaders.iris.Iris')
  var cfg = Iris.getIrisConfig()
  var nom = cfg.getShaderPackName()
  if (!nom.isPresent() || String(nom.get()) != SHADER_VERROU.pack) {
    cfg.setShaderPackName(SHADER_VERROU.pack)
    cfg.save()
    change = true
  }
  var f = SHADER_FU['getFile(java.lang.String[])'](['shaderpacks', SHADER_VERROU.pack + '.txt'])
  var lu = {}, brut = f.exists() ? String(SHADER_FU['readFileToString(java.io.File,java.lang.String)'](f, 'ISO-8859-1')) : ''
  brut.split(/\r?\n/).forEach(l => {
    l = l.trim()
    if (!l || l.charAt(0) == '#' || l.charAt(0) == '!') return
    var i = l.indexOf('=')
    if (i > 0) lu[l.substring(0, i).trim()] = l.substring(i + 1).trim()
  })
  var juste = {}, ecrire = false
  Object.keys(SHADER_VERROU.VERROU).forEach(k => {
    juste[k] = SHADER_VERROU.VERROU[k]
    if (lu[k] === undefined || !atheriaShaderMeme(lu[k], juste[k])) ecrire = true
  })
  Object.keys(lu).forEach(k => {
    if (SHADER_VERROU.VERROU[k] !== undefined) return
    if (SHADER_VERROU.LIBRES.indexOf(k) >= 0) juste[k] = lu[k]
    else ecrire = true
  })
  if (ecrire) {
    var lignes = ['#Atheria : reglages verrouilles (atheria_shader_verrou.js)']
    Object.keys(juste).sort().forEach(k => lignes.push(k + '=' + juste[k]))
    SHADER_FU['writeStringToFile(java.io.File,java.lang.String,java.lang.String,boolean)'](f, lignes.join('\n') + '\n', 'ISO-8859-1', false)
    change = true
  }
  return change
}

function atheriaShaderActifs() {
  return Java.loadClass('net.irisshaders.iris.api.v0.IrisApi').getInstance().getConfig().areShadersEnabled()
}

// « Shaders » vient de la traduction d'Iris ; l'état est ajouté derrière, à chaque écran ouvert
function atheriaShaderEtat() {
  try {
    var config = Java.loadClass('net.caffeinemc.mods.sodium.client.config.ConfigManager').CONFIG
    if (!SHADER_NOM && config) config.getModOptions().forEach(m => {
      if (String(m.configId()) == 'iris') m.pages().forEach(p => { if (p.currentScreenConsumer) SHADER_NOM = p.name().getSiblings() })
    })
    if (!SHADER_NOM) return
    SHADER_NOM.clear()
    SHADER_NOM.add(Text.of(atheriaShaderActifs() ? ' : §aactivés' : ' : §7coupés'))
  } catch (e) {
    console.warn('[Atheria shader] bouton : ' + e)
  }
}

function atheriaShaderBulle(mc, oui) {
  try {
    var T = Java.loadClass('net.minecraft.client.gui.components.toasts.SystemToast')
    var Id = Java.loadClass('net.minecraft.client.gui.components.toasts.SystemToast$SystemToastId')
    T.addOrUpdate(mc.getToasts(), Id.PERIODIC_NOTIFICATION, Text.of(oui ? '☀ Shaders : activés' : '☀ Shaders : coupés').gold(),
      Text.of(oui ? 'Lumières et ombres' : 'Image simple, plus rapide').gray())
  } catch (e) {
    console.warn('[Atheria shader] bulle : ' + e)
    if (mc.player) mc.player.displayClientMessage(Text.of(oui ? '☀ Shaders : activés' : '☀ Shaders : coupés'), true)
  }
}

// Question posée à la place de l'écran d'Iris ; le changement n'a lieu qu'après un clic sur « Activer » ou « Couper »
function atheriaShaderQuestion(mc) {
  var avant = mc.screen, oui = !atheriaShaderActifs()
  var Question = Java.loadClass('net.minecraft.client.gui.screens.ConfirmScreen')
  return new Question(ok => { if (ok) atheriaShaderBasculer(mc, oui, avant); else mc.setScreen(avant) },
    Text.of(oui ? 'Activer les shaders ?' : 'Couper les shaders ?').gold(),
    Text.of(oui ? 'Ils sont coupés en ce moment. Avec eux : lumières, ombres et reflets d\'Atheria, mais plus de travail pour ta carte graphique.'
      : 'Ils sont activés en ce moment. Sans eux : une image plus simple et un jeu plus rapide.')
      .append(Text.of('\n\nLe jeu va se figer quelques secondes pendant le changement. C\'est normal, il ne plante pas : ne ferme rien.').yellow()),
    Text.of(oui ? 'Activer les shaders' : 'Couper les shaders'), Text.of('Annuler'))
}

function atheriaShaderBasculer(mc, oui, avant) {
  try {
    // dessine une image avec ce message avant de figer le jeu
    var Attente = Java.loadClass('net.minecraft.client.gui.screens.GenericMessageScreen')
    mc.forceSetScreen(new Attente(Text.of(oui ? 'Activation des shaders…' : 'Arrêt des shaders…').gold()
      .append(Text.of('\n\nLe jeu se fige quelques secondes, c\'est normal. Ne ferme rien.').white())))
    if (oui) atheriaShaderRemettre()
    Java.loadClass('net.irisshaders.iris.api.v0.IrisApi').getInstance().getConfig().setShadersEnabledAndApply(oui)
    atheriaShaderBulle(mc, oui)
  } catch (e) {
    console.error('[Atheria shader] bascule : ' + e)
  }
  // en jeu, le menu se ferme : on voit tout de suite le monde changer
  mc.setScreen(mc.level ? null : avant)
}

NativeEvents.onEvent('net.neoforged.neoforge.client.event.ScreenEvent$Opening', event => {
  if (!SHADER_ECRAN) SHADER_ECRAN = Java.loadClass('net.irisshaders.iris.gui.screen.ShaderPackScreen')
  // instanceof et non getClass, que KubeJS interdit
  if (event.getNewScreen() instanceof SHADER_ECRAN) event.setNewScreen(atheriaShaderQuestion(Client))
  else atheriaShaderEtat()
})

NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', event => {
  if (++SHADER_VERROU.compteur < SHADER_VERROU.periode && SHADER_VERROU.compteur != 1) return
  if (SHADER_VERROU.compteur >= SHADER_VERROU.periode) SHADER_VERROU.compteur = 1
  try {
    if (atheriaShaderRemettre() && atheriaShaderActifs()) Java.loadClass('net.irisshaders.iris.Iris').reload()
  } catch (e) {
    console.error('[Atheria shader] verrou : ' + e)
    SHADER_VERROU.periode = 1200
  }
})
