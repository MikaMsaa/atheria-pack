// Atheria - les torches ne brûlent plus sans fin (Mika 27/12 : « elles doivent s'éteindre au bout d'un certain temps et
// pas rester allumées à l'infini », « rallumées avec un briquet quand elles sont posées au sol et quand elles sont tenues en main »).
//  - posée : le mod Simple Burnout Torch l'affaiblit puis l'éteint (environ 20 min près d'un joueur) et la rallume au
//    briquet. Éteinte et ramassée, elle donne une torche éteinte (data/simple_burnout_torch/loot_table), plus une neuve ;
//  - en main : 10 minutes, comptées seulement quand elle est tenue. La torche éteinte se rallume d'un clic droit, avec un
//    briquet dans l'autre main ou dans le sac : 1 point d'usure par torche.
// Les torches du décor de l'île sont de vraies torches de Minecraft, jamais reposées : elles restent allumées.
var TORCHE = { duree: 600, alerte: 60, allumee: 'minecraft:torch', eteinte: 'atheria:flambeau_eteint', briquet: 'minecraft:flint_and_steel' }

function atheriaTorcheMain(p, id) {
  var m = p.getMainHandItem()
  if (String(m.id) == id) return m
  m = p.getOffhandItem()
  return String(m.id) == id ? m : null
}

// remplace n objets de la pile tenue : dans la main si elle se vide, sinon dans le sac (ou au sol s'il est plein)
function atheriaTorcheChanger(p, pile, n, id) {
  var main = pile == p.getMainHandItem()
  if (n < pile.count) { pile.shrink(n); p.give(Item.of(id, n)); return }
  if (main) p.setMainHandItem(Item.of(id, n)); else p.setOffHandItem(Item.of(id, n))
}

// par commande : Level.playSound a plusieurs formes que le moteur de scripts confond
function atheriaTorcheSon(p, son, volume) {
  p.server.runCommandSilent('execute as ' + p.uuid + ' at @s run playsound minecraft:' + son + ' player @a ~ ~ ~ ' + volume)
}

function atheriaTorcheSeconde(p) {
  if (!p.isAlive() || p.isCreative() || p.isSpectator()) return
  var pile = atheriaTorcheMain(p, TORCHE.allumee)
  if (!pile) return
  var pd = p.persistentData, t = pd.getInt('atheria_torche') + 1
  pd.putInt('atheria_torche', t < TORCHE.duree ? t : 0)
  if (t == TORCHE.duree - TORCHE.alerte) atheriaHudAction(p, TORCHE.allumee, 'Ta torche faiblit : encore 1 min.', 'ambre')
  if (t < TORCHE.duree) return
  atheriaTorcheChanger(p, pile, 1, TORCHE.eteinte)
  atheriaTorcheSon(p, 'block.fire.extinguish', 0.4)
  atheriaHudAction(p, TORCHE.eteinte, 'Ta torche est éteinte. Rallume-la avec un briquet : clic droit.', 'ambre')
}

ServerEvents.tick(event => {
  if (event.server.tickCount % 20 != 7) return
  event.server.players.forEach(p => { try { atheriaTorcheSeconde(p) } catch (x) { console.warn('[Atheria torches] ' + x) } })
})

function atheriaTorcheRallumer(p) {
  var pile = atheriaTorcheMain(p, TORCHE.eteinte)
  if (!pile) return false
  var inv = p.getInventory(), b = null
  for (var i = 0; i < inv.getContainerSize() && !b; i++) if (String(inv.getItem(i).id) == TORCHE.briquet) b = inv.getItem(i)
  if (!b) { atheriaHudAction(p, TORCHE.briquet, 'Il te faut un briquet sur toi pour la rallumer.', 'rouge'); return false }
  var n = Math.min(pile.count, b.getMaxDamage() - b.getDamageValue())
  atheriaTorcheChanger(p, pile, n, TORCHE.allumee)
  if (b.getDamageValue() + n >= b.getMaxDamage()) b.shrink(1); else b.setDamageValue(b.getDamageValue() + n)
  atheriaTorcheSon(p, 'item.flintandsteel.use', 1)
  return true
}

// vrai si ce clic au briquet rallume une torche, tenue ou posée. Accroupi ou sur une torche allumée, il mettrait le feu à côté :
// l'anti-griefing (atheria_protection.js, atheria_repit.js) garde alors la main
function atheriaTorcheClic(p, item, bloc) {
  if (String(item.id) != TORCHE.briquet) return false
  if (atheriaTorcheMain(p, TORCHE.eteinte) || atheriaTorcheRecente(p)) return true
  return !!bloc && String(bloc.id).indexOf('simple_burnout_torch:') == 0 && String(bloc.properties.get('litstate')) != '2' && !p.isShiftKeyDown()
}

// un même clic essaie les deux mains : sans ce délai, le briquet de l'autre main mettrait le feu au sol juste après
function atheriaTorcheRecente(p) {
  var d = p.server.tickCount - p.persistentData.getInt('atheria_torche_clic')
  return d >= 0 && d < 5
}

function atheriaTorcheMains(event) {
  var p = event.player, id = String(event.item.id)
  if (id != TORCHE.eteinte && id != TORCHE.briquet) return
  if (atheriaTorcheRallumer(p)) p.persistentData.putInt('atheria_torche_clic', p.server.tickCount)
  else if (id == TORCHE.eteinte || !atheriaTorcheRecente(p)) return
  event.cancel()
}
ItemEvents.rightClicked(event => atheriaTorcheMains(event))
BlockEvents.rightClicked(event => atheriaTorcheMains(event))
