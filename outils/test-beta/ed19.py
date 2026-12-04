import io,re
p='zz_beta_client.js'; t=io.open(p,encoding='utf8').read()
i=t.index("  S('sv lit', () => {"); j=t.index("  S('sv reveil'",i)
t=t[:i]+r"""  S('sv lit', () => { zFilm('33_dormir', 40); zCmd('setblock 2407 66 -2759 minecraft:red_bed[facing=south,part=foot]'); zCmd('setblock 2407 66 -2758 minecraft:red_bed[facing=south,part=head]') }, { w: 40, shot: '37_lit_pose' }),
  S('sv dormir', () => { try { var BH = Java.loadClass('net.minecraft.world.phys.BlockHitResult'), V3 = Java.loadClass('net.minecraft.world.phys.Vec3'), BP = Java.loadClass('net.minecraft.core.BlockPos'), DI = Java.loadClass('net.minecraft.core.Direction'); var r = Client.gameMode.useItemOn(Client.player, ZH.MAIN_HAND, new BH(new V3(2407.5, 66.56, -2757.5), DI.UP, new BP(2407, 66, -2758), false)); zLog('clic sur le lit -> ' + r) } catch (x) { zLog('ERREUR dormir ' + x) } }, { w: 200, shot: '38_dormir', fin: () => { zSp(q => zLog('dormir : endormi=' + q.isSleeping() + ' heure=' + (q.level.getDayTime() % 24000))); zFilmFin() } }),
"""+t[j:]
a="  S('sv reveil', () => {}, { w: 200, fin: () => zSp(q => zLog('apres 10 s : endormi=' + q.isSleeping() + ' heure=' + (q.level.getDayTime() % 24000))) }),"
assert t.count(a)==1
t=t.replace(a,a+"\n  S('sv lit retire', () => { zCmd('setblock 2407 66 -2758 minecraft:air'); zCmd('setblock 2407 66 -2759 minecraft:air'); zCmd('kill @e[type=item,distance=..6]') }, { w: 20 }),")
io.open(p,'w',encoding='utf8').write(t)
