import io
p='zz_beta_client.js'; t=io.open(p,encoding='utf8').read()
def rep(a,b):
    global t
    assert t.count(a)==1,(a,t.count(a)); t=t.replace(a,b)
rep("    ZC.tParle = Date.now()\n  }, {","    ZC.tParle = Date.now(); ZC.nbAvant = ZC.nbDialogues\n  }, {")
rep("    if (ZC.parler && Date.now() - ZC.tParle < 3500) zLog('AUCUN DIALOGUE ouvert par le clic droit sur ' + nomCourt)",
"""    if (ZC.parler && ZC.nbDialogues == ZC.nbAvant) {
      var pl = Client.player, hostiles = []
      Client.level.entitiesForRendering().forEach(e => { var ty = '' + e.getType(); if (e != pl && e.distanceTo(pl) < 24 && /spore:|hordes:|zombie|skeleton|creeper|spider/.test(ty) && e.isAlive()) hostiles.push(ty.replace(/^entity\./, '') + ' a ' + Math.round(e.distanceTo(pl))) })
      zLog('AUCUN DIALOGUE ouvert par le clic droit sur ' + nomCourt + ' ; hostiles a 24 blocs : ' + (hostiles.length ? hostiles.join(', ') : 'aucun'))
      zShot('sans_dialogue_' + nomCourt)
    }""")
rep("(r.nombre > 1 ? ' DOUBLON' : '') + (r.ecart > 2.5 ? ' ECARTE' : ''))","(r.nombre > 1 ? ' DOUBLON' : '') + (r.ecart > 2.5 ? ' ECARTE' : ''))\n    zShot('pnj_' + nomCourt)")
io.open(p,'w',encoding='utf8').write(t)
