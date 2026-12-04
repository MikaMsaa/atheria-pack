import io
p='zz_beta_client.js'; t=io.open(p,encoding='utf8').read()
a="  { ph: 'commerce' },"
assert t.count(a)==1
t=t.replace(a,r"""  { ph: 'vehicule' },
  // 10. vehicules : station-service, etat des vehicules poses (qui tique, qui dort), monter et descendre
  S('vh depart', () => { zCam(1); zCmd('effect clear @s'); zCmd('gamemode survival @s'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('tp @s 2588 70 -2850 0 10') }, { w: 200, shot: '60_station_longoni' }),
  S('vh pompe', () => zCmd('test pompe'), { w: 100, shot: '61_pompe' }),
  S('vh Longoni', () => zCmd('tp @s 2420 75 -3000 0 0'), { w: 300 }),
  S('vh releve 1', () => zVehicules('releve 1'), { w: 200 }),
  S('vh releve 2 (10 s plus tard)', () => zVehicules('releve 2'), { w: 40 }),
  S('vh approche', () => zSp(p => { var v = zVehiculeProche(p, true); if (!v) { zLog('VEHICULE : aucun avec un siege a 250 blocs'); return } ZC.vh = [v.position.x, v.position.y, v.position.z]; p.server.getCommands().performPrefixedCommand(p.createCommandSourceStack().withPermission(4).withSuppressedOutput(), 'tp @s ' + (v.position.x + 3).toFixed(1) + ' ' + (v.position.y + 1).toFixed(1) + ' ' + v.position.z.toFixed(1)); zLog('VEHICULE choisi : ' + v.definition.systemName + ' a ' + Math.round(v.position.x) + ' ' + Math.round(v.position.y) + ' ' + Math.round(v.position.z) + ', ' + v.allParts.size() + ' pieces, tiques ' + v.ticksExisted) }), { w: 120, shot: '62_vehicule_proche' }),
  S('vh monter', () => { zFilm('50_vehicule', 40); zSp(p => { var v = zVehiculeProche(p, true); if (!v) return; var WP = Java.loadClass('mcinterface1211.WrapperPlayer'), siege = null; v.allParts.forEach(q => { if (!siege && ('' + q).indexOf('PartSeat') >= 0) siege = q }); var r = siege.setRider(WP.getWrapperFor(p), true); zLog('VEHICULE monter -> ' + r + ' ; tiques avant ' + v.ticksExisted); ZC.vhT = Number(v.ticksExisted) }) }, { w: 160, shot: '63_dans_le_vehicule' }),
  S('vh assis', () => zSp(p => { var v = zVehiculeProche(p, true); if (!v) return; var a = false; v.allParts.forEach(q => { if (q.rider != null) a = true }); zLog('VEHICULE apres 8 s assis : passager=' + a + ', tiques ' + v.ticksExisted + ' (+' + (Number(v.ticksExisted) - ZC.vhT) + ' en 8 s, 160 attendus), monture du joueur ' + (p.getVehicle() ? p.getVehicle().getType() : 'aucune')) }), { w: 20 }),
  S('vh descendre', () => zSp(p => { var v = zVehiculeProche(p, true); if (!v) return; v.allParts.forEach(q => { if (q.rider != null) q.removeRider() }); zLog('VEHICULE descente demandee') }), { w: 100, shot: '64_descendu', fin: () => { zFilmFin(); zSp(p => zLog('VEHICULE apres descente : monture ' + (p.getVehicle() ? p.getVehicle().getType() : 'aucune') + ' position ' + Math.round(p.x) + ' ' + Math.round(p.y) + ' ' + Math.round(p.z))) } }),
  S('vh eloignement', () => zCmd('tp @s 2411 67 -2752 180 0'), { w: 400 }),
  S('vh releve 3 (loin, 20 s)', () => zVehicules('releve 3 depuis le hameau'), { w: 200 }),
  S('vh releve 4 (10 s plus tard)', () => zVehicules('releve 4 depuis le hameau'), { w: 40 }),
  { ph: 'commerce' },""")
a="// met en main la premiere case de la barre qui contient cet objet"
assert t.count(a)==1
t=t.replace(a,r"""// vehicules Immersive Vehicles charges cote serveur : nom, distance, nombre de ticks vecus (pour voir lesquels dorment)
function zListeVehicules(p) { var WW = Java.loadClass('mcinterface1211.WrapperWorld'), EV = Java.loadClass('minecrafttransportsimulator.entities.instances.EntityVehicleF_Physics'); var l = []; WW.getWrapperFor(p.level).getEntitiesOfType(EV).forEach(v => l.push(v)); return l }
function zVehiculeProche(p, avecSiege) { var best = null, d = 250; zListeVehicules(p).forEach(v => { var dx = v.position.x - p.x, dz = v.position.z - p.z, dd = Math.sqrt(dx * dx + dz * dz); var ok = !avecSiege; if (avecSiege) v.allParts.forEach(q => { if (('' + q).indexOf('PartSeat') >= 0) ok = true }); if (ok && dd < d) { d = dd; best = v } }); return best }
function zVehicules(nom) { zSp(p => { var l = zListeVehicules(p), s = []; ZC.vhPrec = ZC.vhPrec || {}; var actifs = 0, endormis = 0; l.forEach(v => { var dx = v.position.x - p.x, dz = v.position.z - p.z, dd = Math.round(Math.sqrt(dx * dx + dz * dz)), id = '' + v.uniqueUUID, t = Number(v.ticksExisted), av = ZC.vhPrec[id]; var delta = av == null ? null : t - av; ZC.vhPrec[id] = t; if (delta != null) { if (delta > 100) actifs++; else endormis++ } s.push(v.definition.systemName + ' a ' + dd + ' blocs' + (delta == null ? '' : ' +' + delta)) }); s.sort(); zLog('VEHICULES ' + nom + ' : ' + l.length + ' charges' + (actifs + endormis ? ' ; depuis le releve precedent : ' + actifs + ' ont tique normalement, ' + endormis + ' presque pas' : '') + ' ; ' + s.slice(0, 30).join(', ')) }) }
"""+a)
io.open(p,'w',encoding='utf8').write(t)
