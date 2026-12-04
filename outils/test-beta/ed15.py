import io
p='zz_beta_client.js'; t=io.open(p,encoding='utf8').read()
a="  { ph: 'survie' },"
assert t.count(a)==1
t=t.replace(a,r"""  { ph: 'habitants' },
  // 8. habitants des villes : on se poste et on regarde vivre (deplacements, glissements, teleportations, PNJ dans un mur, doublons)
  S('hb depart', () => { zCam(1); zCmd('effect clear @s'); zCmd('gamemode survival @s'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('weather clear') }, { w: 20 })
].concat(zObserverPNJ('longoni_porte_matin', 2480.5, 67, -2912.5, -90, 0, 1000, 45, true))
 .concat(zObserverPNJ('longoni_porte_journee', 2480.5, 67, -2912.5, -90, 0, 6000, 35, false))
 .concat(zObserverPNJ('longoni_qg_journee', 2360.5, 68, -3046.5, 180, 5, 6000, 35, true))
 .concat(zObserverPNJ('longoni_ateliers_journee', 2367.5, 69, -3080.5, 180, 5, 7000, 35, false))
 .concat(zObserverPNJ('longoni_porte_soir', 2480.5, 67, -2912.5, -90, 0, 11500, 40, true))
 .concat(zObserverPNJ('longoni_porte_nuit', 2480.5, 67, -2912.5, -90, 0, 14500, 40, true))
 .concat(zObserverPNJ('coconi_journee', -978.5, 72, -872.5, 180, 5, 6000, 35, true))
 .concat(zObserverPNJ('majicavo_journee', 2400.5, 80, -2000.5, 0, 10, 6000, 35, false))
 .concat(zObserverPNJ('peage_journee', 1605.5, 70, -50.5, -90, 5, 6000, 35, true))
 .concat([
  { ph: 'survie' },""")
a="// met en main la premiere case de la barre qui contient cet objet"
assert t.count(a)==1
t=t.replace(a,r"""// observation des habitants : releve toutes les 0,5 s la position de chaque PNJ (easy_npc) a 64 blocs
function zObserverPNJ(nom, x, y, z, yaw, pitch, heure, secs, film) {
  return [
    S('hb ' + nom + ' arrivee', () => { zCmd('time set ' + heure); zCmd('tp @s ' + x + ' ' + y + ' ' + z + ' ' + yaw + ' ' + pitch) }, { w: 240 }),
    S('hb ' + nom, () => { if (film) zFilm('hab_' + nom, secs + 5); ZC.hb = { ents: {}, n: 0, tele: [], gliss: 0, mur: {}, doubl: {}, max: 0 } }, { w: secs * 20, mesure: true, shot: 'hab_' + nom, until: () => {
      if (ZC.t % 10) return true
      var H = ZC.hb, p = Client.player, vus = []
      Client.level.entitiesForRendering().forEach(e => {
        if (('' + e.getType()).indexOf('easy_npc') < 0 || e.distanceTo(p) > 64) return
        var id = e.getId(), a = H.ents[id]
        if (!a) a = H.ents[id] = { x: e.x, y: e.y, z: e.z, dist: 0, immobile: 0, nom: '' + e.getName().getString(), n: 0 }
        var dx = e.x - a.x, dz = e.z - a.z, dy = e.y - a.y, d = Math.sqrt(dx * dx + dz * dz)
        if (a.n > 0) {
          if (d > 4 || Math.abs(dy) > 3) H.tele.push(a.nom + ' ' + d.toFixed(1) + ' blocs en 0,5 s vers ' + Math.round(e.x) + ' ' + Math.round(e.y) + ' ' + Math.round(e.z))
          else { a.dist += d; if (d < 0.02) a.immobile++ }
          var marche = 0; try { marche = e.walkAnimation.speed() } catch (x) {}
          if (d > 0.25 && d <= 4 && marche < 0.05) H.gliss++
        }
        try { if (e.isInWall()) H.mur[a.nom] = 1 } catch (x) {}
        a.x = e.x; a.y = e.y; a.z = e.z; a.n++
        vus.push(e)
      })
      for (var i = 0; i < vus.length; i++) for (var j = i + 1; j < vus.length; j++) if (vus[i].distanceTo(vus[j]) < 0.35) H.doubl[vus[i].getName().getString() + ' / ' + vus[j].getName().getString()] = 1
      if (vus.length > H.max) H.max = vus.length
      H.n++
      return true
    }, fin: () => {
      var H = ZC.hb, ids = Object.keys(H.ents), bouge = 0, fige = 0, plus = []
      ids.forEach(k => { var a = H.ents[k]; if (a.dist > 1.5) bouge++; if (a.n > 8 && a.dist < 0.05) fige++; plus.push([a.dist, a.nom]) })
      plus.sort((u, v) => v[0] - u[0])
      zLog('HABITANTS ' + nom + ' : ' + ids.length + ' PNJ vus (jusqu a ' + H.max + ' a la fois), ' + bouge + ' se deplacent, ' + fige + ' restent sur place ; teleportations ' + H.tele.length + (H.tele.length ? ' [' + H.tele.slice(0, 5).join(' ; ') + ']' : '') + ' ; glissements sans marche ' + H.gliss + ' ; dans un mur [' + Object.keys(H.mur).join(', ') + '] ; superposes [' + Object.keys(H.doubl).slice(0, 6).join(' ; ') + '] ; plus grands marcheurs : ' + plus.slice(0, 4).map(u => u[1] + ' ' + u[0].toFixed(0) + ' blocs').join(', '))
      if (film) zFilmFin()
    } })
  ]
}
"""+a)
io.open(p,'w',encoding='utf8').write(t)
