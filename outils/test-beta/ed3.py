import io
p='zz_beta_client.js'; t=io.open(p,encoding='utf8').read()
i=t.index("    if (ZC.dlg.tours % 50 == 0) {"); j=t.index("    if (age > 150)",i)
t=t[:i]+"""    if (ZC.dlg.tours % 50 == 0) {
      ZC.dlg.n++
      // a chaque pas : si des choix sont affiches, la touche est acceptee (keyPressed renvoie vrai) ; sinon Espace (ligne suivante)
      var ordre = [ZC.dlg.choix, 2, 3, 4, 5, 9], voulu = ordre[Math.min(ZC.dlg.nc, ordre.length - 1)], pris = 0
      if (sc.keyPressed(48 + voulu, 0, 0)) pris = voulu
      else for (var kk = 5; kk >= 1 && !pris; kk--) if (sc.keyPressed(48 + kk, 0, 0)) pris = kk
      if (pris) { ZC.dlg.nc++; zLog('dialogue : choix ' + pris + ' (' + ZC.dlg.nc + 'e choix)') } else sc.keyPressed(32, 0, 0)
      if (ZC.dlg.n < 14) zShot('dlg_' + (ZC.dlgNom || 'pnj') + '_' + ZC.dlg.n)
      if (ZC.dlg.nc >= 7) { zLog('dialogue : 7 choix faits, Echap'); sc.keyPressed(256, 0, 0) }
    }
"""+t[j:]
a="}, { w: 20, max: 1800, until: () => !ZC.parler || (Client.screen == null"
assert t.count(a)==1; t=t.replace(a,"}, { w: 20, max: 3400, until: () => !ZC.parler || (Client.screen == null")
io.open(p,'w',encoding='utf8').write(t)
