// Atheria - Stimpack de Create Fallout (retour des testeurs du 25/11 : « en utilisant le Stimpack, le joueur se fait
// déconnecter »). Cause : StimpackItem.finishUsingItem (ligne 89) appelle hurtAndBreak sans fonction de casse ; quand la
// dernière dose casse l'objet, NullPointerException et le joueur est expulsé.
// Correctif : juste avant la fin de l'utilisation, on l'interrompt et on applique nous-mêmes les mêmes effets
// (piqûre 3 PV « needled », Régénération VI 4 s, bruit), puis on use l'objet d'une dose ou on le retire s'il casse.
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingEntityUseItemEvent$Tick', event => {
  var ent = event.getEntity()
  if (event.getDuration() > 1 || ent.level.isClientSide()) return
  if (('' + event.getItem().id) !== 'create_fallout:stimpack') return
  event.setCanceled(true)
  var stack = ent.getItemInHand(ent.getUsedItemHand())
  ent.stopUsingItem()
  var server = ent.level.server, u = '' + ent.uuid   // ent.uuid : KubeJS renomme getStringUUID() en getStringUuid(), l'ancien nom n'existe plus
  server.runCommandSilent('damage ' + u + ' 3 create_fallout:needled')
  server.runCommandSilent('effect give ' + u + ' minecraft:regeneration 4 5')
  server.runCommandSilent('execute at ' + u + ' run playsound minecraft:entity.item.break player @a ~ ~ ~ 0.6 1')
  if (('' + stack.id) !== 'create_fallout:stimpack') return
  if (ent.isPlayer() && ent.isCreative()) return
  if (stack.isDamageableItem()) {
    stack.setDamageValue(stack.getDamageValue() + 1)
    if (stack.getDamageValue() >= stack.getMaxDamage()) stack.shrink(1)
  } else stack.shrink(1)
})

// Bêta du 05/12 : « les stimpacks ne fonctionnent plus et il y en a trop ».
// Cause : le stimpack militaire (le seul gardé) fait setHealth(vie + 5). First Aid recalcule la vie à partir des
// parties du corps à chaque tick : le soin est effacé aussitôt, l'objet est consommé pour rien. De plus son délai est
// une variable de monde, commune à tous les joueurs. On remplace son effet : soin par la voie normale (heal, que
// First Aid répartit sur les parties blessées), Régénération II 5 s, une dose consommée, délai de 6 s par joueur.
// Mika 6/12 « les stimpacks militaires ne fonctionnent toujours pas » : event.success() SORT du gestionnaire (KubeJS),
// tout ce qui le suivait (soin, régénération, dose consommée) ne se faisait jamais. On le fait maintenant en dernier.
ItemEvents.rightClicked('militaristic_armor:stimpack', event => {
  var p = event.player
  if (!p || p.level.isClientSide()) return
  var stack = event.item
  try {
    if (p.getCooldowns().isOnCooldown(stack.getItem())) {
      // rien
    } else if (p.getHealth() >= p.getMaxHealth() - 0.5) {
      p.setStatusMessage(Text.gray('Tu n\'es pas blessé.'))
    } else {
      // test PC 6/12 : une injection retirait 2 doses (l'effet d'origine du mod retire aussi la sienne). On note le
      // nombre avant, et au tick suivant on rend ce qui a été retiré en trop : une injection = une dose, toujours.
      var avant = p.getInventory().countItem(stack.getItem()), objet = stack.getItem(), creatif = p.isCreative()
      p.server.scheduleInTicks(2, () => {
        try {
          var attendu = creatif ? avant : avant - 1, n = p.getInventory().countItem(objet)
          if (n < attendu) p.give(Item.of('militaristic_armor:stimpack', attendu - n))
        } catch (e) { console.error('[Atheria stimpack] dose : ' + e) }
      })
      p.getCooldowns().addCooldown(stack.getItem(), 120)
      p.heal(6)
      var u = '' + p.uuid
      p.server.runCommandSilent('effect give ' + u + ' minecraft:regeneration 5 1 true')
      p.server.runCommandSilent('execute at ' + u + ' run playsound minecraft:entity.item.break player @a ~ ~ ~ 0.6 1.4')
      if (!p.isCreative()) stack.shrink(1)
      p.setStatusMessage(Text.green('Stimpack injecté.'))
    }
  } catch (e) {
    console.error('[Atheria stimpack] ' + e)
  }
  event.success()   // en dernier : empêche l'effet d'origine de l'objet (effacé par First Aid)
})

// Trop de stimpacks : ceux de Create Fallout tombaient dans beaucoup de coffres et sont changés en stimpacks
// militaires en gardant le nombre. Trois sur quatre sont retirés du butin des coffres et des mobs.
LootJS.modifiers(event => {
  event.addTableModifier(LootType.CHEST).randomChance(0.75).removeLoot('create_fallout:stimpack')
  event.addTableModifier(LootType.ENTITY).randomChance(0.75).removeLoot('create_fallout:stimpack')
})
