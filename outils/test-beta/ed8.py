import io
p='zz_beta_client.js'; t=io.open(p,encoding='utf8').read()
def rep(a,b):
    global t
    assert t.count(a)==1,(a,t.count(a)); t=t.replace(a,b)
rep("function S(n, a, o) { o = o || {}; return { n: n, a: a, w: o.w || 20, max: o.max || 0,","function S(n, a, o) { o = o || {}; return { n: n, a: a, w: o.w || 20, max: o.max || ((o.w || 20) + 1200),")
rep("zCmd('give @s minecraft:iron_sword'); zCmd('kill @e[type=!player,distance=..40,tag=!atheria_pnj]')","zCmd('tp @s 2484 68 -2862'); zCmd('give @s minecraft:iron_sword')")
rep("zCmd('execute at @s run summon spore:inf_human ~4 ~ ~'); zCmd('execute at @s run summon minecraft:zombie ~-4 ~ ~2')\n    Client.player.getInventory().selected = 0\n  }, { w: 20 }),",
"Client.player.getInventory().selected = 0\n  }, { w: 80 }),\n  S('combat ennemis', () => { zCmd('execute at @s run summon spore:inf_human ~4 ~ ~ {Tags:[\"zzbeta_combat\"]}'); zCmd('execute at @s run summon minecraft:zombie ~-4 ~ ~2 {Tags:[\"zzbeta_combat\"]}'); zSp(p => { var I = p.getInventory(); for (var s = 0; s < 9; s++) if (('' + I.getItem(s).getItem()).indexOf('iron_sword') >= 0) { p.getInventory().selected = s; zLog('epee en main, case ' + s) } }) }, { w: 20 }),")
rep("S('combat coups', () => { ZC.coups = 0 }, { w: 400, mesure: true, until: () => {","S('combat coups', () => { ZC.coups = 0; ZC.tCombat = Date.now() }, { w: 100, max: 900, mesure: true, until: () => {")
rep("    if (!cible) return ZC.coups > 0","    if (!cible) return ZC.coups > 0 || Date.now() - ZC.tCombat > 12000")
io.open(p,'w',encoding='utf8').write(t)
p='zz_beta_serveur.js'; t=io.open(p,encoding='utf8').read()
i=t.index("// tout degat recu par le joueur")
t=t[:i]+"""// tout degat recu par le joueur (pour comprendre « Impossible pendant un combat »)
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingDamageEvent$Post', ev => {
  try {
    var e = ev.getEntity()
    if (!e.isPlayer()) return
    var s = ev.getSource(), a = s.getEntity()
    zbLog('DEGAT joueur : ' + s.getMsgId() + ' par ' + (a ? a.getType() : 'personne') + ' montant ' + ev.getNewDamage() + ' a ' + Math.round(e.getX()) + ' ' + Math.round(e.getY()) + ' ' + Math.round(e.getZ()))
  } catch (x) { zbLog('ERREUR degat ' + x) }
})
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', ev => {
  try {
    var e = ev.getEntity()
    if (!e.isPlayer()) return
    var s = ev.getSource(), a = s.getEntity()
    zbLog('DEGAT ENTRANT joueur : ' + s.getMsgId() + ' par ' + (a ? a.getType() : 'personne') + ' montant ' + ev.getAmount())
  } catch (x) { zbLog('ERREUR degat entrant ' + x) }
})
"""
io.open(p,'w',encoding='utf8').write(t)
