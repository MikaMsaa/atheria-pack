import io
p='zz_beta_client.js'; t=io.open(p,encoding='utf8').read()
a="until: () => !ZC.parler || (Client.screen == null && Date.now() - ZC.tParle > 2500), fin: () => {"
assert t.count(a)==1
t=t.replace(a,"""until: () => {
    if (!ZC.parler) return true
    if (ZC.nbDialogues > ZC.nbAvant && !ZC.tOuvert) { ZC.tOuvert = Date.now(); var dl = ZC.tOuvert - ZC.tParle; zLog('dialogue ' + nomCourt + ' ouvert ' + dl + ' ms apres le clic' + (dl > 1500 ? ' LENT' : '')) }
    if (ZC.nbDialogues > ZC.nbAvant) return Client.screen == null
    return Date.now() - ZC.tParle > 9000
  }, fin: () => {""")
a="ZC.tParle = Date.now(); ZC.nbAvant = ZC.nbDialogues"
assert t.count(a)==1; t=t.replace(a,a+"; ZC.tOuvert = 0")
io.open(p,'w',encoding='utf8').write(t)
