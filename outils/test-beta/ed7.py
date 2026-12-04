import io
p='zz_beta_client.js'; t=io.open(p,encoding='utf8').read()
a="]).concat([{ ph: 'pnj' }]).concat("
assert t.count(a)==1
t=t.replace(a,"""]).concat([{ ph: 'verif' }, S('verif jour', () => { zCmd('time set 6000'); zCmd('effect give @s minecraft:resistance infinite 4 true') }, { w: 40 })])
  .concat(zParler('dialogue.zaida', 2, 'zaida', { x: -1025.5, y: 73, z: -829.5, regard: 180 }))
  .concat(zParler('dialogue.bakoutoubo', 4, 'bakoutoubo', PNJ_HAMEAU))
  .concat(zParler('dialogue.iwania', 1, 'iwania', { x: -949.5, y: 68, z: -989.5, regard: 180 }))
  .concat(zParler('dialogue.angellow', 1, 'angellow', { x: -807.5, y: 65, z: -931.5, regard: 0 }))
  .concat([{ ph: 'pnj' }]).concat(""")
io.open(p,'w',encoding='utf8').write(t)
p='zz_beta_serveur.js'; t=io.open(p,encoding='utf8').read()
t+="""
// tout degat recu par le joueur (pour comprendre « Impossible pendant un combat »)
EntityEvents.afterHurt(event => {
  var e = event.entity
  if (!e.isPlayer()) return
  var s = event.source, a = s.actual
  zbLog('DEGAT joueur : type ' + s.getType() + ' par ' + (a ? a.getType() : 'personne') + ' montant ' + event.damage + ' a ' + Math.round(e.x) + ' ' + Math.round(e.y) + ' ' + Math.round(e.z) + ' vie ' + e.health)
})
"""
io.open(p,'w',encoding='utf8').write(t)
p='pilote.ps1'; t=io.open(p,encoding='utf-8-sig').read()
a="scratchpad\main'"
assert t.count(a)==1; t=t.replace(a,"scratchpad\pr'")
io.open(p,'w',encoding='utf-8-sig').write(t)
