// Atheria - consigne en grand au centre bas de l'écran, à l'identique de l'indice du chien (« Un chien t'attend devant
// la porte. Suis-le. », mod atheria_accueil, ClientAccueil.indice) : même police (atheria_accueil:menu), même taille
// (x1,6, x1,25 sur petit écran), même place (64 % de la hauteur), même bandeau noir à 55 % aux bords en dégradé, même
// blanc cassé chaud, mêmes fondus. Mika 6/12 : les zooms du fil rouge doivent avoir les mêmes caractéristiques que le chien.
// Le serveur envoie 'atheria_indice' { texte, delai (s), duree (s) } (atheria_fil_rouge.js).
// Et : maintenir Tab (objectif du HUD) demande au serveur la piste lumineuse au sol vers l'étape en cours.
// Aucune exception ne doit sortir des gestionnaires (dessin, tick) : elle fermerait le jeu.
var INDICE = {
  texte: null, debut: 0, duree: 6.5, erreur: false,
  tabAvant: false, tabDepuis: 0, tabEnvoi: 0,
  piste: null,   // { pts: [[x,y,z]...], i, tour, pause } : la vague de lumière qui court au sol (3 passages)
  Component: Java.loadClass('net.minecraft.network.chat.Component'),
  Style: Java.loadClass('net.minecraft.network.chat.Style'),
  POLICE: Java.loadClass('net.minecraft.resources.ResourceLocation').fromNamespaceAndPath('atheria_accueil', 'menu')
}

function atheriaIndiceLisse(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x) }

// Revue du prologue (11/12) : les aides des premiers pas (atheria_premiers_pas.js) nomment les touches. [[key.xxx]] est
// remplacé par la touche réelle du joueur, comme dans les bannières du HUD : « clic droit », « Espace », « Z »…
function atheriaIndiceTouches(texte) {
  var souris = { 'key.mouse.left': 'clic gauche', 'key.mouse.right': 'clic droit', 'key.mouse.middle': 'clic molette' }
  var s = String(texte).replace(/\[\[([A-Za-z0-9_.]+)\]\]/g, function (tout, nom) {
    try {
      var ks = Client.options.keyMappings
      for (var i = 0; i < ks.length; i++) {
        if (String(ks[i].getName()) != nom) continue
        if (ks[i].isUnbound()) return '(touche non attribuée)'
        var code = String(ks[i].saveString())
        if (souris[code]) return souris[code]
        var t = String(ks[i].getTranslatedKeyMessage().getString())
        return t.length == 1 ? t.toUpperCase() : t
      }
    } catch (e) { }
    return tout
  })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

NetworkEvents.dataReceived('atheria_indice', event => {
  try {
    var d = event.data
    INDICE.texte = INDICE.Component.literal(atheriaIndiceTouches(d.getString('texte')))['withStyle(net.minecraft.network.chat.Style)'](INDICE.Style.EMPTY.withFont(INDICE.POLICE))
    INDICE.duree = d.contains('duree') ? d.getFloat('duree') : 6.5
    INDICE.debut = Date.now() + (d.contains('delai') ? d.getFloat('delai') : 0) * 1000
  } catch (e) { console.error('[Atheria indice] ' + e) }
})

NativeEvents.onEvent('net.neoforged.neoforge.client.event.RenderGuiEvent$Post', event => {
  if (!INDICE.texte || INDICE.erreur) return
  try {
    var t = (Date.now() - INDICE.debut) / 1000
    if (t < 0) return
    if (t > INDICE.duree) { INDICE.texte = null; return }
    var mc = Client
    if (mc.options.hideGui || mc.screen != null) return
    var a = Math.min(atheriaIndiceLisse(t / 0.6), 1 - atheriaIndiceLisse((t - (INDICE.duree - 0.9)) / 0.9))
    if (a <= 0.01) return
    var g = event.getGuiGraphics(), f = mc.font
    var w = g.guiWidth(), h = g.guiHeight()
    var echelle = w >= 400 ? 1.6 : 1.25
    // 7/12 (contrôle des zooms sur le PC de Mika) : une consigne longue débordait des deux côtés de l'écran ; elle passe
    // sur deux lignes (ou plus), coupées aux mots, jamais plus large que 80 % de l'écran
    var lignes = f.split(INDICE.texte, Math.floor(w * 0.8 / echelle))
    var tw = 0
    for (var i = 0; i < lignes.size(); i++) tw = Math.max(tw, f['width(net.minecraft.util.FormattedCharSequence)'](lignes.get(i)) * echelle)
    var lh = f.lineHeight * echelle, th = lh + (lignes.size() - 1) * (lh + 2 * echelle)
    var y = h * 0.64
    var bx = Math.floor(w / 2 - tw / 2 - 28), bw = Math.floor(tw + 56), by = Math.floor(y - lh * 0.55), bh = Math.floor(th + lh * 1.1)
    var fondA = Math.floor(a * 0.55 * 255), bord = 40
    g.fill(bx, by, bx + bw, by + bh, fondA << 24)
    for (var k = 0; k < bord; k += 2) {
      var ak = Math.floor(fondA * (1 - (k + 1) / bord))
      g.fill(bx - k - 2, by, bx - k, by + bh, ak << 24)
      g.fill(bx + bw + k, by, bx + bw + k + 2, by + bh, ak << 24)
    }
    var alpha = Math.max(4, Math.floor(a * 255))
    var pose = g.pose()
    var ds = 'drawString(net.minecraft.client.gui.Font,net.minecraft.util.FormattedCharSequence,int,int,int,boolean)'
    for (var j = 0; j < lignes.size(); j++) {
      var l = lignes.get(j), lw = f['width(net.minecraft.util.FormattedCharSequence)'](l) * echelle
      pose.pushPose()
      pose['translate(float,float,float)'](w / 2 - lw / 2, y + j * (lh + 2 * echelle), 0)
      pose.scale(echelle, echelle, 1)
      g[ds](f, l, 1, 1, (alpha << 24) | 0, false)
      g[ds](f, l, 0, 0, (alpha << 24) | 0xF2E6CF, false)
      pose.popPose()
    }
  } catch (e) {
    INDICE.erreur = true
    console.error('[Atheria indice] dessin : ' + e)
  }
})

// piste lumineuse : le serveur envoie les points au sol (atheria_fil_rouge.js) ; on fait courir une vague de lumière
// ambre du joueur vers le lieu, 3 fois. Dessinée ici avec le moteur de particules directement : elle reste visible même
// quand le joueur a réglé les particules au minimum (le réglage ne filtre que les particules envoyées par le monde).
NetworkEvents.dataReceived('atheria_piste_points', event => {
  try {
    var pts = String(event.data.getString('p')).split(';').filter(x => x).map(x => x.split(',').map(Number))
    INDICE.piste = pts.length ? { pts: pts, i: 0, tour: 0, pause: 0 } : null
  } catch (e) { console.error('[Atheria piste] ' + e) }
})
function atheriaPisteTick(mc) {
  var P = INDICE.piste
  if (!P) return
  if (P.pause > 0) { P.pause--; return }
  if (!INDICE.dust) {
    INDICE.dust = new (Java.loadClass('net.minecraft.core.particles.DustParticleOptions'))(new (Java.loadClass('org.joml.Vector3f'))(1.0, 0.72, 0.25), 2.0)
    INDICE.lueur = Java.loadClass('net.minecraft.core.particles.ParticleTypes').END_ROD
  }
  var pe = mc.particleEngine
  for (var k = 0; k < 1 && P.i < P.pts.length; k++, P.i++) {
    var c = P.pts[P.i]
    for (var n = 0; n < 3; n++) pe.createParticle(INDICE.dust, c[0] + (Math.random() - 0.5) * 0.3, c[1] + Math.random() * 0.1, c[2] + (Math.random() - 0.5) * 0.3, 0, 0.01, 0)
    pe.createParticle(INDICE.lueur, c[0], c[1] + 0.1, c[2], 0, 0.015, 0)
  }
  if (P.i >= P.pts.length) {
    P.tour++
    if (P.tour >= 3) INDICE.piste = null
    else { P.i = 0; P.pause = 12 }
  }
}

// Tab maintenu 0,3 s (pas un simple coup d'œil à la liste des joueurs) : la piste, puis toutes les 4 s tant qu'il est tenu
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', event => {
  try {
    var mc = Client
    if (!mc.player || !mc.level) { INDICE.piste = null; INDICE.tabAvant = false; return }
    atheriaPisteTick(mc)
    if (mc.screen != null) { INDICE.tabAvant = false; return }
    var bas = mc.options.keyPlayerList.isDown(), now = Date.now()
    if (bas && !INDICE.tabAvant) INDICE.tabDepuis = now
    INDICE.tabAvant = bas
    if (!bas || now - INDICE.tabDepuis < 300 || now - INDICE.tabEnvoi < 4000) return
    INDICE.tabEnvoi = now
    mc.player.sendData('atheria_piste', {})
  } catch (e) {
    INDICE.piste = null
    if (!INDICE.errTick) { INDICE.errTick = true; console.error('[Atheria piste] tick : ' + e) }
  }
})
