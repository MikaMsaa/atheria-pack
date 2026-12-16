// Atheria : garder la vue des joueurs (Mika 16/12, retours bêta : « on devient limite aveugle en prenant quelques dégâts »)
//
// Ce qui aveuglait :
//  - les infectés évolués de Spore : Hurleur (cri, 5 s), Gonflé (10 s), Gorgone (4 s), Spectre (5 s), Umarmer (10 s),
//    Illusion (nausée 10 s) ; plusieurs à la suite = écran noir presque continu ;
//  - First Aid : les coups à la tête (data kubejs/data/firstaid/firstaid/debuffs, réglés à part) ;
//  - le flou de douleur de First Aid (corrigé côté joueur par atheria_correctifs 1.0.8, 12/12).
//
// Règle : sur un joueur, aveuglement, obscurité et nausée sont raccourcis (VUE.max) et ne peuvent pas s'enchaîner :
// après un effet, il faut VUE.repit ticks avant qu'un nouvel effet du même genre prenne. L'effet reste un signal
// (on sent le coup), il ne retire plus la vue pendant le combat.
// Les effets voulus par nos scripts passent sans limite quand ils posent `VUE_LIBRE = true` autour de leur appel
// (rallye : fumigène, huile, sirène). Les mines et le gaz passent par la limite : 2 s de noir après une explosion suffisent.

var VUE = {
  max: { 'minecraft:blindness': 50, 'minecraft:darkness': 40, 'minecraft:nausea': 80 },
  repit: 140,
  dernier: {}, salve: {}
}
var VUE_LIBRE = false
var VUE_REPOSE = false

var VUE_INSTANCE = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
var VUE_RESULTAT = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Applicable$Result')

NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Applicable', e => {
  try {
    if (VUE_LIBRE || VUE_REPOSE) return
    var p = e.getEntity()
    if (p == null || !p.isPlayer() || p.level.isClientSide()) return
    var inst = e.getEffectInstance()
    var holder = inst.getEffect()
    var id = '' + holder.getRegisteredName()
    var max = VUE.max[id]
    if (!max) return
    var cle = ('' + p.uuid) + '|' + id
    var maintenant = p.server.tickCount
    var avant = VUE.dernier[cle]
    // pendant le répit : rien de neuf (l'effet en cours continue)
    if (avant != null && maintenant - avant < VUE.repit) {
      e.setResult(VUE_RESULTAT.DO_NOT_APPLY)
      return
    }
    // 16/12 (revue) : le répit vaut aussi d'un effet à l'autre. Sans cela un aveuglement, puis une obscurité, puis une
    // nausée venus de sources différentes s'enchaînaient sans trou. Les effets posés ensemble (mine : obscurité et
    // nausée dans le même tick) passent : ils font partie de la même salve (5 ticks).
    var cleJ = '' + p.uuid, salve = VUE.salve[cleJ]
    if (salve != null && maintenant - salve > 5 && maintenant - salve < VUE.repit) {
      e.setResult(VUE_RESULTAT.DO_NOT_APPLY)
      return
    }
    if (salve == null || maintenant - salve > 5 || maintenant < salve) VUE.salve[cleJ] = maintenant
    VUE.dernier[cle] = maintenant
    if (inst.getDuration() <= max && inst.getAmplifier() == 0) return
    e.setResult(VUE_RESULTAT.DO_NOT_APPLY)
    VUE_REPOSE = true
    try {
      p.addEffect(new VUE_INSTANCE(holder, max, 0, inst.isAmbient(), inst.isVisible()))
    } finally {
      VUE_REPOSE = false
    }
  } catch (err) {
    VUE_REPOSE = false
    console.error('[Atheria vue] ' + err)
  }
})

PlayerEvents.loggedOut(event => {
  var u = '' + event.player.uuid
  Object.keys(VUE.max).forEach(id => { delete VUE.dernier[u + '|' + id] })
  delete VUE.salve[u]
})
