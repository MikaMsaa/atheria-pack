import io
p='zz_beta_client.js'; t=io.open(p,encoding='utf8').read()
a="  { ph: 'perf' },\n  // 6. performances aux endroits charges"
assert t.count(a)==1
t=t.replace(a,"""  { ph: 'longoni' },
  S('lg arrivee', () => { zCam(1); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('tp @s 2420 75 -3000 0 0') }, { w: 500, mesure: true }),
  S('lg comptage', () => {
    var c = {}, n = 0; Client.level.entitiesForRendering().forEach(e => { var ty = ('' + e.getType()).replace(/^entity\./, ''); c[ty] = (c[ty] || 0) + 1; n++ })
    var l = Object.keys(c).sort((x, y) => c[y] - c[x]).slice(0, 12).map(k => k + '=' + c[k])
    zLog('LONGONI entites cote client : ' + n + ' (' + l.join(', ') + ')')
    zSp(p => { var s = p.server; zLog('LONGONI serveur : tick moyen ' + (s.getAverageTickTimeNanos() / 1e6).toFixed(1) + ' ms, joueurs ' + s.getPlayerCount()) })
    zLog('PILES longoni 14')
  }, { w: 500, mesure: true }),
  S('lg regard sol', () => zCmd('tp @s ~ ~ ~ 0 90'), { w: 300, mesure: true }),
  S('lg regard ciel', () => zCmd('tp @s ~ ~ ~ 0 -90'), { w: 300, mesure: true }),
  S('lg sans shader', () => { zCmd('tp @s ~ ~ ~ 0 0'); try { Java.loadClass('net.irisshaders.iris.api.v0.IrisApi').getInstance().getConfig().setShadersEnabledAndApply(false) } catch (e) { zLog('ERREUR iris ' + e) } }, { w: 400, mesure: true }),
  S('lg shader remis', () => { try { Java.loadClass('net.irisshaders.iris.api.v0.IrisApi').getInstance().getConfig().setShadersEnabledAndApply(true) } catch (e) { zLog('ERREUR iris ' + e) } }, { w: 300 }),
  S('lg hameau temoin', () => zCmd('tp @s 2411 67 -2752 180 0'), { w: 400, mesure: true }),
  S('lg hameau comptage', () => { var n = 0; Client.level.entitiesForRendering().forEach(e => { n++ }); zLog('HAMEAU entites cote client : ' + n); zSp(p => zLog('HAMEAU serveur : tick moyen ' + (p.server.getAverageTickTimeNanos() / 1e6).toFixed(1) + ' ms')) }, { w: 20 }),
  { ph: 'perf' },
  // 6. performances aux endroits charges""")
io.open(p,'w',encoding='utf8').write(t)
p='pilote.ps1'; t=io.open(p,encoding='utf-8-sig').read()
a="        elseif ($x -eq 'FIN') { $resultat = 'fini' }"
assert t.count(a)==1
t=t.replace(a,"        elseif ($x -match '^PILES (\S+) (\d+)') { $script:nPile = 0; for ($kp = 0; $kp -lt [int]$Matches[2]; $kp++) { Pile $Matches[1]; Start-Sleep -Milliseconds 700 }; $dernBeta = Get-Date }\n"+a)
a="if ($script:nPile -gt 6 -or"
assert t.count(a)==1; t=t.replace(a,"if ($script:nPile -gt 20 -or")
io.open(p,'w',encoding='utf-8-sig').write(t)
