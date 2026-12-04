import io
p='zz_beta_client.js'; t=io.open(p,encoding='utf8').read()
a="  { ph: 'be' },"
assert t.count(a)==1
t=t.replace(a,"""  { ph: 'conteneur' },
  // essai fonctionnel des conteneurs Create Deco avec le correctif (pose, fusion, voisin pose apres l'endormissement, casse, inventaire)
  S('ct depart', () => { zCmd('gamemode creative @s'); zCmd('tp @s 2411 120 -2752 0 60'); zCmd('fill 2408 110 -2748 2416 110 -2740 minecraft:stone'); zCmd('fill 2408 111 -2748 2416 116 -2740 minecraft:air') }, { w: 60 }),
  S('ct pose 2', () => { zCmd('setblock 2410 111 -2745 createdeco:blue_shipping_container[axis=x]'); zCmd('setblock 2411 111 -2745 createdeco:blue_shipping_container[axis=x]') }, { w: 30 }),
  S('ct etat A (2 poses, 1,5 s)', () => zEtatConteneur('A', [[2410, 111, -2745], [2411, 111, -2745]]), { w: 100 }),
  S('ct etat B (endormis, 6,5 s)', () => zEtatConteneur('B', [[2410, 111, -2745], [2411, 111, -2745]]), { w: 20 }),
  S('ct pose voisin', () => zCmd('setblock 2412 111 -2745 createdeco:blue_shipping_container[axis=x]'), { w: 60 }),
  S('ct etat C (3e pose apres endormissement)', () => zEtatConteneur('C', [[2410, 111, -2745], [2411, 111, -2745], [2412, 111, -2745]]), { w: 20 }),
  S('ct objet', () => { zCmd('item replace block 2410 111 -2745 container.0 with minecraft:diamond 5') }, { w: 20 }),
  S('ct etat D (objet range)', () => zEtatConteneur('D', [[2410, 111, -2745], [2412, 111, -2745]]), { w: 120 }),
  S('ct casse milieu', () => zCmd('setblock 2411 111 -2745 minecraft:air'), { w: 60 }),
  S('ct etat E (milieu casse)', () => zEtatConteneur('E', [[2410, 111, -2745], [2412, 111, -2745]]), { w: 20 }),
  S('ct nettoyage', () => { zCmd('fill 2408 110 -2748 2416 116 -2740 minecraft:air'); zCmd('kill @e[type=item,distance=..30]'); zCmd('gamemode survival @s'); zCmd('tp @s 2411 67 -2752') }, { w: 40 }),
  { ph: 'be' },""")
a="function S(n, a, o) {"
assert t.count(a)==1
t=t.replace(a,"""function zEtatConteneur(nom, positions) {
  zSp(p => {
    var BP = Java.loadClass('net.minecraft.core.BlockPos'), lv = p.level, l = []
    positions.forEach(q => {
      var pos = new BP(q[0], q[1], q[2]), be = lv.getBlockEntity(pos)
      if (!be) { l.push(q.join(',') + ' : PAS de bloc-entite (' + lv.getBlockState(pos).getBlock() + ')'); return }
      var n = be.saveWithoutMetadata(lv.registryAccess())
      var inv = n.contains('Inventory') ? ('' + n.getCompound('Inventory')).substring(0, 90) : ''
      l.push(q.join(',') + ' : controleur=' + (n.contains('Controller') ? ('' + n.get('Controller')) : 'lui-meme') + ' taille=' + n.getInt('Size') + ' longueur=' + n.getInt('Length') + (n.contains('Uninitialized') ? ' NON INITIALISE' : '') + ' etat=' + lv.getBlockState(pos) + (inv ? ' inv=' + inv : ''))
    })
    var tiq = 0; try { tiq = lv.getChunkAt(new BP(positions[0][0], positions[0][1], positions[0][2])).getBlockEntities().size() } catch (e) {}
    zLog('CONTENEUR ' + nom + ' : ' + l.join(' | '))
  })
}
"""+a)
io.open(p,'w',encoding='utf8').write(t)
