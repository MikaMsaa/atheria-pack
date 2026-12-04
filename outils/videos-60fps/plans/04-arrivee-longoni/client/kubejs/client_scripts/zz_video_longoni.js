// Plan 04 (kit vidéos 60 i/s) : premier lancement réel, réveil dans la case 0, sortie, Bakoutoubo, puis on suit le chien jusqu'à Longoni.
// Serveur dédié : les commandes passent par le joueur Capture (op). Démarre quand kubejs/capt/video.json existe.
// Repères pour plan.json (journal serveur) : tags vid_sortie, vid_bakoutoubo, vid_suivre, vid_fin.
var VID = { etat: -1, t: 0, n: 0, dernier: null, immobile: 0 }
function vidCmd(c) { try { Client.player.connection.sendCommand(c) } catch (e) { console.info('[VID] commande refusée ' + c) } }
function vidRepere(tag) { vidCmd('tag @s add ' + tag); console.info('[VID] ' + tag) }
function vidChien() {
  var best = null, d = 1e9, p = Client.player
  Client.level.entitiesForRendering().forEach(e => {
    if (('' + e.getType()).indexOf('chien_guide') < 0) return
    var dd = e.distanceTo(p); if (dd < d) { d = dd; best = e }
  })
  return best
}
function vidViser(x, y, z, k) {
  var p = Client.player, Mth = Java.loadClass('net.minecraft.util.Mth')
  var dx = x - p.getX(), dy = y - p.getEyeY(), dz = z - p.getZ()
  var yaw = Math.atan2(dz, dx) * 180 / Math.PI - 90, pitch = -Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)) * 180 / Math.PI
  var y2 = Mth.rotLerp(k, p.getViewYRot(1.0), yaw), x2 = Mth.lerp(k, p.getViewXRot(1.0), Math.max(-20, Math.min(30, pitch)))
  var r = Math.PI / 180, cx = -Math.sin(y2 * r) * Math.cos(x2 * r), cy = -Math.sin(x2 * r), cz = Math.cos(y2 * r) * Math.cos(x2 * r)
  var Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3'), Anchor = Java.loadClass('net.minecraft.commands.arguments.EntityAnchorArgument$Anchor')
  p.lookAt(Anchor.EYES, new Vec3(p.getX() + cx * 10, p.getEyeY() + cy * 10, p.getZ() + cz * 10))
}
function vidPorteOuverte() {
  try { var st = Client.level.getBlockState(new (Java.loadClass('net.minecraft.core.BlockPos'))(2410, 66, -2760)); return ('' + st).indexOf('open=true') >= 0 } catch (e) { return false }
}
function vidPorte() {
  if (vidPorteOuverte()) return
  try {
    var BHR = Java.loadClass('net.minecraft.world.phys.BlockHitResult'), BP = Java.loadClass('net.minecraft.core.BlockPos'), Dir = Java.loadClass('net.minecraft.core.Direction')
    var V = Java.loadClass('net.minecraft.world.phys.Vec3'), Hand = Java.loadClass('net.minecraft.world.InteractionHand')
    Client.gameMode.useItemOn(Client.player, Hand.MAIN_HAND, new BHR(new V(2410.2, 66.6, -2759.5), Dir.WEST, new BP(2410, 66, -2760), false))
    Client.player.swing(Hand.MAIN_HAND)
    console.info('[VID] porte ' + (vidPorteOuverte() ? 'ouverte' : 'clic envoyé'))
  } catch (e) { console.info('[VID] porte erreur ' + e) }
}
function vidMarche(on) { Client.options.keyUp.setDown(on) }
// avance vers (x, z) ; saut si bloqué ; secours : tp au point après 4 s sans bouger
function vidAller(x, y, z, rayon) {
  var p = Client.player
  vidViser(x, y + 1.4, z, 0.15)
  var d = Math.hypot(p.getX() - x, p.getZ() - z)
  vidMarche(d > rayon)
  var ici = p.position()
  if (VID.dernier && ici.distanceTo(VID.dernier) < 0.03 && d > rayon) {
    VID.immobile++
    if (VID.immobile % 25 == 0) p.jumpFromGround()
    if (VID.immobile > 80) { vidCmd('tp @s ' + x + ' ' + y + ' ' + z); VID.immobile = 0; console.info('[VID] secours tp') }
  } else VID.immobile = 0
  VID.dernier = ici
  return d <= rayon
}
ClientEvents.tick(event => {
  if (!Client.player || !Client.level) return
  var p = Client.player
  if (VID.etat < 0) {
    if (++VID.n % 20) return
    var c = null
    try { c = JsonIO.read('kubejs/capt/video.json') } catch (e) { c = null }
    if (c == null || c.get('go') == null) return
    // attend le vrai réveil : le chien apparaît devant la porte
    if (!vidChien() || Client.screen != null) return
    Client.options.hideGui = false
    Client.options.autoJump().set(true)
    VID.etat = 1; VID.t = 0; console.info('[VID] chien vu')
    return
  }
  VID.t++
  if (VID.etat == 1) {
    // on laisse jouer le plan POV et l'indice (~8 s)
    if (VID.t > 160) { VID.etat = 2; VID.t = 0; vidRepere('vid_sortie') }
  } else if (VID.etat == 2) {
    // regarde la porte puis l'ouvre (clic droit réel) si elle est fermée
    vidViser(2410.5, 67.2, -2759.5, 0.15)
    if (VID.t == 25) vidPorte()
    if (VID.t == 45) { if (!vidPorteOuverte()) vidPorte(); VID.etat = 20; VID.t = 0 }
  } else if (VID.etat == 20) {
    var dehors = vidAller(2411.5, 66, -2759.5, 0.7)
    if (dehors || p.getX() > 2410.9) { VID.etat = 21; VID.t = 0 }
    else if (VID.t > 120) { vidCmd('tp @s 2411.5 66 -2759.5 -90 0'); console.info('[VID] secours tp porte'); VID.etat = 21; VID.t = 0 }
  } else if (VID.etat == 21) {
    var arrive = vidAller(2412.5, 66.3, -2761.5, 2.2)
    if (!arrive && VID.t > 200) { vidCmd('tp @s 2412.5 66 -2764.2 0 0'); console.info('[VID] secours tp bakoutoubo'); arrive = true }
    if (arrive) {
      vidMarche(false); VID.etat = 3; VID.t = 0
      vidCmd('recit dialogue bakoutoubo @s @e[tag=dialogue.bakoutoubo,limit=1,sort=nearest]')
      vidRepere('vid_bakoutoubo')
    }
  } else if (VID.etat == 3) {
    if (Client.screen == null) vidViser(2412.5, 68.3, -2761.5, 0.2)
    if ((VID.t > 200 && Client.screen == null) || VID.t > 2400) { if (Client.screen) Client.setScreen(null); VID.etat = 4; VID.t = 0; vidRepere('vid_suivre') }
  } else if (VID.etat == 4) {
    var ch = vidChien()
    if (!ch) { vidMarche(false); return }
    vidViser(ch.getX(), ch.getY() + 0.6, ch.getZ(), 0.1)
    var dc = ch.distanceTo(p)
    vidMarche(dc > 4.0)
    var ici = p.position()
    if (VID.dernier && ici.distanceTo(VID.dernier) < 0.08 && dc > 4.0) {
      if (++VID.immobile % 25 == 0) p.jumpFromGround()
      if (VID.immobile > 100) { vidCmd('tp @s ' + Number(ch.getX()).toFixed(1) + ' ' + (Number(ch.getY()) + 0.2).toFixed(1) + ' ' + Number(ch.getZ()).toFixed(1)); console.info('[VID] secours tp chien'); VID.immobile = 0 }
    } else VID.immobile = 0
    VID.dernier = ici
    var dl = Math.hypot(p.getX() - 2487.5, p.getZ() - -2938.5)
    if (dl < 9 || VID.t > 20 * 300) { vidMarche(false); VID.etat = 5; VID.t = 0; vidRepere('vid_fin') }
  } else if (VID.etat == 5) {
    var ch2 = vidChien(); if (ch2) vidViser(ch2.getX(), ch2.getY() + 0.6, ch2.getZ(), 0.06)
  }
})
