import io
p='zz_beta_client.js'; t=io.open(p,encoding='utf8').read()
a="    var r = ZC.parler; if (!r) return\n"
assert t.count(a)==1; t=t.replace(a,a+"    if (/bakoutoubo|rayek|kayssi|hajar|eniy/.test(nomCourt)) zFilm('dlg_' + nomCourt, 100)\n")
a="    if (ZC.parler && ZC.nbDialogues == ZC.nbAvant) {"
assert t.count(a)==1; t=t.replace(a,"    if (/bakoutoubo|rayek|kayssi|hajar|eniy/.test(nomCourt)) zFilmFin()\n"+a)
io.open(p,'w',encoding='utf8').write(t)
