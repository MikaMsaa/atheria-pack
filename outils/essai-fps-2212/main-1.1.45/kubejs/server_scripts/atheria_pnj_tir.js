// Atheria : les PNJ armés d'une arme TaCZ tirent de vraies balles (Mika 04/12 : « les armes tenues par les PNJ tirent des
// flèches et non des balles »). Easy NPC (objectif GUN_ATTACK) lance une flèche vanilla avec un bruit de boule de feu.
// Ici la flèche est annulée à sa naissance et le PNJ tire avec son arme TaCZ : vraie balle, vrai son, vraie traînée.
// Si TaCZ refuse le tir (arme inconnue, erreur), la flèche part comme avant : un PNJ n'est jamais désarmé par ce script.
//  - L'arme est rechargée avant chaque tir : un PNJ ne tombe jamais à court.
//  - Visée : vers la poitrine de la cible, avec une erreur de quelques degrés (PNJ_TIR.erreur) pour que tout ne touche pas.
//  - Dégâts des balles d'un PNJ ramenés à PNJ_TIR.degats (une balle TaCZ tue un joueur sans armure en trois coups).
//  - Deux PNJ du même camp ne se blessent pas (une balle perdue ne déclenche pas de bagarre entre Coupeurs ou entre gardes).
var PNJ_TIR = {
  erreur: 3.5,   // degrés d'écart au hasard, en lacet et en tangage
  degats: 4,     // dégâts d'une balle de PNJ sur un joueur ou un monstre (la flèche d'Easy NPC en faisait 2 à 5)
  degatsSiege: 6, // garde de la PAF sur un infecté de « L'attaque de Longoni » (bêta 20/12 : « la PAF ne nous aidait pas énormément ») : 3 balles pour un infecté de base (9 = vagues vidées en 15 s sans les joueurs, banc 20/12)
  pret: {},      // id d'entité -> tick où l'arme est dégainée
  touche: {},    // id de la victime -> tick de la dernière balle de PNJ qui l'a blessée
  panne: 0
}
try {
  PNJ_TIR.Op = Java.loadClass('com.tacz.guns.api.entity.IGunOperator')
  PNJ_TIR.IGun = Java.loadClass('com.tacz.guns.api.item.IGun')
  PNJ_TIR.Suppliers = Java.loadClass('com.google.common.base.Suppliers')
  PNJ_TIR.Floats = Java.loadClass('com.google.common.primitives.Floats')
} catch (e) {
  PNJ_TIR.Op = null
  console.warn('[Atheria tir PNJ] TaCZ absent : ' + e)
}

// TaCZ attend un Supplier<Float> : un nombre JavaScript arriverait en Double. Guava fabrique le Float côté Java.
function pnjTirFloat(v) { return PNJ_TIR.Suppliers.compose(PNJ_TIR.Floats.stringConverter(), PNJ_TIR.Suppliers.ofInstance('' + (Math.round(v * 100) / 100))) }

function pnjTirCamp(e) {
  if (!e || !e.tags) return null
  if (e.tags.contains('atheria_coupeur')) return 'coupeur'
  if (e.tags.contains('ahab')) return 'ahab'
  // la nuit du CHM (atheria_live_chm.js) : Pax et son escorte d'un côté, Kayssi de l'autre
  if (e.tags.contains('chm_pax') || e.tags.contains('chm_paf')) return 'chm_paf'
  if (e.tags.contains('chm_kayssi')) return 'chm_kayssi'
  return null
}

// angles vers la cible (ou le regard du PNJ s'il n'en a plus), avec l'erreur de visée
function pnjTirAngles(o) {
  var c = null
  try { c = o.getTarget() } catch (e) {}
  var lacet, tangage
  if (c && c.isAlive()) {
    var dx = c.getX() - o.getX(), dz = c.getZ() - o.getZ()
    var dy = (c.getY() + c.getBbHeight() * 0.6) - o.getEyeY()
    var h = Math.sqrt(dx * dx + dz * dz) || 0.01
    lacet = Math.atan2(-dx, dz) * 180 / Math.PI
    tangage = -Math.atan2(dy, h) * 180 / Math.PI
  } else {
    lacet = o.getYHeadRot(); tangage = 0
  }
  return [lacet + (Math.random() * 2 - 1) * PNJ_TIR.erreur, tangage + (Math.random() * 2 - 1) * PNJ_TIR.erreur * 0.6]
}

// un tir TaCZ ; renvoie le nom du résultat (SUCCESS si la balle est partie)
function pnjTirTaCZ(o) {
  var pile = o.getMainHandItem()
  var gun = PNJ_TIR.IGun.getIGunOrNull(pile)
  if (gun == null) return 'NOT_GUN'
  var op = PNJ_TIR.Op.fromLivingEntity(o)
  gun.setCurrentAmmoCount(pile, 17)
  gun.setBulletInBarrel(pile, true)
  var a = pnjTirAngles(o)
  return '' + op.shoot(pnjTirFloat(a[1]), pnjTirFloat(a[0]))
}

function pnjTirDegainer(o) {
  var op = PNJ_TIR.Op.fromLivingEntity(o)
  op.initialData()
  op.draw(PNJ_TIR.Suppliers.ofInstance(o.getMainHandItem()))
}

NativeEvents.onEvent('net.neoforged.neoforge.event.entity.EntityJoinLevelEvent', event => {
  if (PNJ_TIR.Op == null || PNJ_TIR.panne > 20) return
  try {
    if (event.getLevel().isClientSide()) return
    var f = event.getEntity()
    if (('' + f.type) != 'minecraft:arrow') return
    // flèche qu'on ne pourra pas sauvegarder (objet de ramassage ou arme vide, comme celles d'Easy NPC) : plantée dans un
    // mur, elle lâchait une erreur à chaque déchargement du chunk (event du 20/12). Elle disparaît 6 s après son départ.
    var arme = f.getWeaponItem()
    if (f.getPickupItemStackOrigin().isEmpty() || (arme != null && arme.isEmpty()))
      event.getLevel().getServer().scheduleInTicks(120, () => { try { if (f.isAlive()) f.discard() } catch (e) {} })
    var o = f.getOwner()
    // tout PNJ d'Easy NPC armé tire de vraies balles, même sans camp (garde posé à la main : /bug du 6/12 « arc bruit
    // flèche auto » à la porte du district) ; le camp ne sert qu'à éviter les tirs entre alliés
    if (o == null || o.isPlayer() || !o.isLiving() || (pnjTirCamp(o) == null && ('' + o.type).indexOf('easy_npc:') != 0)) return
    if (('' + o.getMainHandItem().id) != 'tacz:modern_kinetic_gun') return
    var r = pnjTirTaCZ(o)
    if (r == 'NOT_DRAW' || r == 'IS_DRAWING') {
      // première balle : le PNJ dégaine, le coup part une demi-seconde plus tard
      if (r == 'NOT_DRAW') pnjTirDegainer(o)
      event.setCanceled(true)
      o.server.scheduleInTicks(12, () => { try { if (o.isAlive()) pnjTirTaCZ(o) } catch (e) {} })
      return
    }
    if (r == 'SUCCESS' || r == 'COOL_DOWN') { event.setCanceled(true); return }
    // autre refus : la flèche part comme avant, et on le note une fois
    if (!PNJ_TIR.vu) PNJ_TIR.vu = {}
    if (!PNJ_TIR.vu[r]) { PNJ_TIR.vu[r] = 1; console.warn('[Atheria tir PNJ] tir TaCZ refusé (' + r + '), flèche gardée') }
  } catch (e) {
    PNJ_TIR.panne++
    if (PNJ_TIR.panne < 4) console.error('[Atheria tir PNJ] ' + e)
  }
})

// dégâts des balles de PNJ, et pas de tir ami dans un même camp
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  try {
    var a = event.getSource().actual
    var camp = pnjTirCamp(a)
    if (camp == null) return
    if (!/tacz|bullet/.test('' + event.getSource().type().msgId())) return
    if (pnjTirCamp(event.getEntity()) == camp) { event.setCanceled(true); return }
    // une seule balle de PNJ compte par demi-seconde et par victime, comme les flèches d'avant (qui passaient par le
    // délai d'invulnérabilité). Sans ça un fusil à pompe (10 plombs) ou une bande de six tuait un joueur en 3 secondes.
    var v = event.getEntity(), cle = '' + v.getId(), t = v.level.getServer().getTickCount()
    if (PNJ_TIR.touche[cle] && t - PNJ_TIR.touche[cle] < 10 && t >= PNJ_TIR.touche[cle]) { event.setCanceled(true); return }
    PNJ_TIR.touche[cle] = t
    event.setAmount(a.tags.contains('atheria_siege_garde') && v.tags.contains('atheria_siege_mob') ? PNJ_TIR.degatsSiege : PNJ_TIR.degats)
  } catch (e) {}
})
