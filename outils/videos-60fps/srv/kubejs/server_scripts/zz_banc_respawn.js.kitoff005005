// banc cloud uniquement : réapparition forcée d'un joueur mort (l'écran de mort est masqué sur le client de test)
ServerEvents.commandRegistry(event => {
  event.register(event.commands.literal('zz_respawn').requires(s => s.hasPermission(2)).then(event.commands.argument('j', event.arguments.PLAYER.create(event)).executes(ctx => {
    var p = event.arguments.PLAYER.getResult(ctx, 'j')
    var RR = Java.loadClass('net.minecraft.world.entity.Entity$RemovalReason')
    ctx.source.server.getPlayerList().respawn(p, false, RR.KILLED)
    return 1
  })))
})
// banc : retire les infectés Spore (et les flèches) autour du péage, sauf la horde de la scène
ServerEvents.commandRegistry(event => {
  event.register(event.commands.literal('zz_nettoie').requires(s => s.hasPermission(2)).executes(ctx => {
    var AABB = Java.loadClass('net.minecraft.world.phys.AABB'), n = 0
    ctx.source.server.overworld().getEntities(null, new AABB(1546, 40, -110, 1686, 100, 30)).forEach(m => {
      var t = '' + m.type
      if (m.tags.contains('atheria_peage_horde')) return
      if (t.indexOf('spore:') == 0 || t == 'minecraft:arrow' || t == 'minecraft:zombie' || t == 'minecraft:husk' || t == 'minecraft:zombie_villager') { m.discard(); n++ }
    })
    ctx.source.server.players.forEach(p => { try { p.setArrowCount(0); p.setStingerCount(0) } catch (x) {} })
    console.info('[BANC] nettoyé ' + n)
    return 1
  }))
})
// banc : le joueur de test marqué banc_invulnerable ne prend aucun dégât (prises vidéo)
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  try { if (event.getEntity().tags.contains('banc_invulnerable')) event.setCanceled(true) } catch (x) {}
})
