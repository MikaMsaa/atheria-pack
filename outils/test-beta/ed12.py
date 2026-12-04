import io
p='zz_beta_client.js'; t=io.open(p,encoding='utf8').read()
a="  { ph: 'longoni' },"
assert t.count(a)==1
t=t.replace(a,"""  { ph: 'be' },
  S('be Longoni', () => { zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('time set 6000'); zCmd('tp @s 2420 75 -3000 0 0') }, { w: 400 }),
  S('be compte Longoni', () => zCompterBE('Longoni'), { w: 60 }),
  S('be Mamoudzou', () => zCmd('tp @s 2920 80 -890 90 0'), { w: 400 }),
  S('be compte Mamoudzou', () => zCompterBE('Mamoudzou'), { w: 60 }),
  S('be hameau', () => zCmd('tp @s 2411 67 -2752 180 0'), { w: 400 }),
  S('be compte hameau', () => zCompterBE('hameau'), { w: 60 }),
  { ph: 'longoni' },""")
a="function S(n, a, o) {"
assert t.count(a)==1
t=t.replace(a,"""// blocs-entites charges autour du joueur (cote serveur), par type, et combien « tiquent »
function zCompterBE(nom) {
  zSp(p => {
    var lv = p.level, cx = p.getBlockX() >> 4, cz = p.getBlockZ() >> 4, c = {}, n = 0, ch = 0
    var BR = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
    for (var dx = -10; dx <= 10; dx++) for (var dz = -10; dz <= 10; dz++) {
      var k = lv.getChunkSource().getChunkNow(cx + dx, cz + dz)
      if (!k) continue
      ch++
      k.getBlockEntities().values().forEach(be => { var id = '' + BR.BLOCK_ENTITY_TYPE.getKey(be.getType()); c[id] = (c[id] || 0) + 1; n++ })
    }
    var l = Object.keys(c).sort((x, y) => c[y] - c[x]).slice(0, 25).map(x => x + '=' + c[x])
    zLog('BLOCS-ENTITES ' + nom + ' : ' + n + ' dans ' + ch + ' troncons charges (21x21) : ' + l.join(', '))
  })
}
"""+a)
io.open(p,'w',encoding='utf8').write(t)
