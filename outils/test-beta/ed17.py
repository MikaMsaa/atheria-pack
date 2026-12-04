import io
p='zz_beta_client.js'; t=io.open(p,encoding='utf8').read()
a="  { ph: 'habitants' },"
assert t.count(a)==1
t=t.replace(a,r"""  { ph: 'commerce' },
  // 9. Eniy (boutique, vente), contrats, carte, carnet, livre de quetes, inventaire
  S('cm depart', () => { zCam(1); zCmd('effect clear @s'); zCmd('gamemode survival @s'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('clear @s'); zCmd('give @s atheria:bon_caf 60'); zCmd('give @s atheria:echantillon_spore 4'); zCmd('give @s minecraft:rotten_flesh 12'); zFilm('40_eniy', 120) }, { w: 40 })
].concat(zParler('dialogue.eniy', 1, 'eniy', { x: 2525.5, y: 64, z: -3114.5, regard: 0 })).concat([
  S('cm bons avant', () => zInventaire('avant achat'), { w: 20 }),
  S('cm tarifs', () => zCmd('atheria_eniy @s tarifs'), { w: 120, shot: '40_eniy_tarifs' }),
  S('cm boutique', () => zCmd('atheria_eniy @s boutique'), { w: 160, shot: '41_eniy_boutique' }),
  S('cm acheter ration', () => zCmd('eniy acheter ration'), { w: 60, fin: () => zInventaire('apres achat d une ration') }),
  S('cm acheter fusil (stade trop bas ?)', () => zCmd('eniy acheter 556'), { w: 60, shot: '42_eniy_refus', fin: () => zInventaire('apres demande de 5,56 mm') }),
  S('cm vendre', () => zCmd('eniy vendre'), { w: 80, shot: '43_eniy_vente', fin: () => { zInventaire('apres vente du butin'); zFilmFin() } }),
  S('cm contrats', () => zCmd('contrats'), { w: 120, shot: '44_contrats' }),
  S('cm carte', () => zCmd('carte'), { w: 160, shot: '45_carte' }),
  S('cm carnet', () => zCmd('carnet'), { w: 160, shot: '46_carnet' }),
  S('cm quetes', () => { try { Java.loadClass('dev.ftb.mods.ftbquests.client.ClientQuestFile').openGui() } catch (x) { zLog('ERREUR livre de quetes ' + x) } }, { w: 160, shot: '47_livre_quetes' }),
  S('cm inventaire', () => { try { var IS = Java.loadClass('net.minecraft.client.gui.screens.inventory.InventoryScreen'); Client.setScreen(new IS(Client.player)) } catch (x) { zLog('ERREUR inventaire ' + x) } }, { w: 160, shot: '48_inventaire' }),
  S('cm bug', () => zCmd('bug'), { w: 80, shot: '49_bug' }),
  S('cm test', () => zCmd('test'), { w: 80, shot: '50_test' }),
  { ph: 'habitants' },""")
a="// met en main la premiere case de la barre qui contient cet objet"
assert t.count(a)==1
t=t.replace(a,"""function zInventaire(nom) { zSp(p => { var inv = [], I = p.getInventory(); for (var s = 0; s < 36; s++) { var it = I.getItem(s); if (!it.isEmpty()) inv.push(it.getCount() + 'x' + it.getItem()) } zLog('INVENTAIRE ' + nom + ' : ' + inv.join(', ')) }) }
"""+a)
# les ecrans ouverts expres par une etape restent ouverts le temps de l'etape (capture a la fin), puis sont fermes
a="  if (age > 6) { zLog('ecran inconnu ferme ' + nom);"
assert t.count(a)==1
t=t.replace(a,"  if (age > 9) { zLog('ecran inconnu ferme ' + nom);")
io.open(p,'w',encoding='utf8').write(t)
