// Atheria - shader verrouillé (Mika 8/12) : « les joueurs ne peuvent pas changer les paramètres de shader, ni en rajouter,
// ni en changer, ils peuvent seulement le désactiver » ; « les minerais sont lumineux avec Complementary, ça casse le jeu ».
//  - L'écran des shaders d'Iris (« Packs de shaders » des réglages vidéo, touche F9) ne s'ouvre plus : il allume ou
//    éteint le shader ; en jeu le menu se ferme pour voir le monde changer, avec une bulle en haut à droite. Aucun autre pack, aucun réglage du pack.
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
  compteur: 0,
  basculer: false
}
var SHADER_FU = Java.loadClass('org.apache.commons.io.FileUtils')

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

function atheriaShaderBulle(mc, oui) {
  try {
    var T = Java.loadClass('net.minecraft.client.gui.components.toasts.SystemToast')
    var Id = Java.loadClass('net.minecraft.client.gui.components.toasts.SystemToast$SystemToastId')
    T.addOrUpdate(mc.getToasts(), Id.PERIODIC_NOTIFICATION, Text.of(oui ? '☀ Shader : oui' : '☀ Shader : non').gold(),
      Text.of(oui ? 'Lumières et ombres d\'Atheria' : 'Image simple, plus rapide').gray())
  } catch (e) {
    console.warn('[Atheria shader] bulle : ' + e)
    if (mc.player) mc.player.displayClientMessage(Text.of(oui ? '☀ Shader : oui' : '☀ Shader : non'), true)
  }
}

// l'écran d'Iris (choix du pack, réglages du pack) ne s'ouvre jamais : il bascule le shader
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ScreenEvent$Opening', event => {
  try {
    var s = event.getNewScreen()
    if (s == null) return
    var nom = String(s.getClass().getName())
    if (nom.indexOf('net.irisshaders.iris.gui.screen') != 0) return
    event.setCanceled(true)
    SHADER_VERROU.basculer = true
  } catch (e) {
    // getClass refusé par KubeJS : repli sur le titre de l'écran
    try {
      var s2 = event.getNewScreen()
      if (s2 != null && /shader/i.test(String(s2.getTitle().getString()))) { event.setCanceled(true); SHADER_VERROU.basculer = true }
    } catch (e2) {}
  }
})

NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', event => {
  var mc = Client
  if (SHADER_VERROU.basculer) {
    SHADER_VERROU.basculer = false
    try {
      var oui = !atheriaShaderActifs()
      if (oui) atheriaShaderRemettre()
      // en jeu, le menu se ferme : on voit tout de suite le monde changer
      if (mc.level) mc.setScreen(null)
      Java.loadClass('net.irisshaders.iris.api.v0.IrisApi').getInstance().getConfig().setShadersEnabledAndApply(oui)
      atheriaShaderBulle(mc, oui)
    } catch (e) {
      console.error('[Atheria shader] bascule : ' + e)
    }
    return
  }
  if (++SHADER_VERROU.compteur < SHADER_VERROU.periode && SHADER_VERROU.compteur != 1) return
  if (SHADER_VERROU.compteur >= SHADER_VERROU.periode) SHADER_VERROU.compteur = 1
  try {
    if (atheriaShaderRemettre() && atheriaShaderActifs()) Java.loadClass('net.irisshaders.iris.Iris').reload()
  } catch (e) {
    console.error('[Atheria shader] verrou : ' + e)
    SHADER_VERROU.periode = 1200
  }
})
